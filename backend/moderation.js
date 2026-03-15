/**
 * moderation.js — NSFW content detection
 * Uses NSFWJS + TensorFlow.js (pure JS) + Jimp for image decoding.
 * Runs 100% locally — no API keys, no rate limits, completely free.
 *
 * NSFW Categories (scored 0–1):
 *   Drawing   safe illustrations/drawings
 *   Hentai    animated/drawn explicit        ← BLOCK
 *   Neutral   safe real-world photos
 *   Porn      explicit sexual content        ← BLOCK
 *   Sexy      suggestive but not explicit    ← BLOCK above threshold
 */

const fs   = require('fs');
const path = require('path');

// ── Thresholds — lower = stricter ──
const THRESHOLDS = {
  Porn:   0.40,
  Hentai: 0.40,
  Sexy:   0.75,
};

let _model       = null;
let _tf          = null;
let _nsfwjs      = null;
let _ready       = false;
let _loadPromise = null;

async function loadModel() {
  if (_ready) return true;
  if (_loadPromise) return _loadPromise;

  _loadPromise = (async () => {
    try {
      _tf     = require('@tensorflow/tfjs');
      _nsfwjs = require('nsfwjs');
      console.log('  🛡️  Loading NSFW detection model...');
      _model  = await _nsfwjs.load();
      _ready  = true;
      console.log('  ✅  NSFW model ready — content moderation active');
      return true;
    } catch (err) {
      console.warn('  ⚠️  NSFW model failed to load:', err.message);
      _ready = false;
      return false;
    }
  })();

  return _loadPromise;
}

/**
 * Decode an image file into a tfjs tensor using Jimp (pure-JS, no native deps).
 * Returns a 3D uint8 tensor [height, width, 3].
 */
async function decodeImageWithJimp(filePath) {
  const { Jimp } = require('jimp');
  const image = await Jimp.read(filePath);

  // Resize to 224×224 — the size NSFWJS MobileNetV2 expects
  image.resize({ w: 224, h: 224 });

  const { width: w, height: h, data } = image.bitmap;

  // Extract RGB pixels from RGBA buffer (drop alpha channel)
  const pixels = new Uint8Array(w * h * 3);
  for (let i = 0, j = 0; i < data.length; i += 4, j += 3) {
    pixels[j]     = data[i];     // R
    pixels[j + 1] = data[i + 1]; // G
    pixels[j + 2] = data[i + 2]; // B
  }

  return _tf.tensor3d(pixels, [h, w, 3], 'int32');
}

/**
 * Check a single image file for adult content.
 * @param {string} filePath  Absolute path to image on disk
 * @returns {{ safe: boolean, reason: string|null, scores: object }}
 */
async function checkImage(filePath) {
  const loaded = await loadModel();
  if (!loaded || !_model) {
    // Fail open — don't block uploads when model is unavailable
    return { safe: true, reason: null, scores: {} };
  }

  try {
    const tensor = await decodeImageWithJimp(filePath);
    const predictions = await _model.classify(tensor);
    tensor.dispose();

    // Build scores map  { Porn: 0.92, Neutral: 0.04, ... }
    const scores = {};
    predictions.forEach(p => { scores[p.className] = p.probability; });

    // Check each blocked category
    for (const [category, threshold] of Object.entries(THRESHOLDS)) {
      if ((scores[category] || 0) >= threshold) {
        return {
          safe:             false,
          reason:           `Image flagged as ${category.toLowerCase()} content (${(scores[category] * 100).toFixed(0)}% confidence)`,
          blocked_category: category,
          scores,
        };
      }
    }

    return { safe: true, reason: null, scores };

  } catch (err) {
    console.error('NSFW check error:', err.message);
    // Fail open on errors (corrupt image, unexpected format, etc.)
    return { safe: true, reason: null, scores: {} };
  }
}

/**
 * Express middleware — plug in after multer.
 * Checks every uploaded file; rejects and deletes if any fail.
 */
async function moderateUploads(req, res, next) {
  const files = req.files || (req.file ? [req.file] : []);
  if (!files.length) return next();

  for (const file of files) {
    const result = await checkImage(file.path);
    if (!result.safe) {
      // Delete all files uploaded in this request
      for (const f of files) {
        try { fs.unlinkSync(f.path); } catch {}
      }
      return res.status(400).json({
        error:      `Upload rejected: ${result.reason}. Please only upload appropriate content.`,
        moderation: { blocked: true, category: result.blocked_category },
      });
    }
  }

  next();
}

module.exports = { checkImage, moderateUploads, loadModel };
