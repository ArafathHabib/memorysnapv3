const express = require('express');
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const { getDb, dbRun, dbGet, dbAll } = require('../db');
const { authMiddleware, optionalAuth } = require('../middleware/auth');
const { moderateUploads } = require('../moderation');
const router  = express.Router();

const MAX_CAPTION = 500, MAX_COMMENT = 300;
const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `snap_${req.user.id}_${Date.now()}_${Math.random().toString(36).slice(2,6)}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 12 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => {
    const ok = /image\/(jpeg|jpg|png|webp|gif)/.test(file.mimetype);
    cb(ok ? null : new Error('Only image files allowed'), ok);
  }
});

function calcStreak(userId, today) {
  const streak = dbGet('SELECT * FROM streaks WHERE user_id=?', [userId]);
  if (!streak) { dbRun('INSERT INTO streaks (user_id,current,longest,last_snap_date) VALUES (?,1,1,?)', [userId, today]); return; }
  if (streak.last_snap_date === today) return;
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  const yStr = yesterday.toISOString().slice(0, 10);
  const newCurrent = streak.last_snap_date === yStr ? (streak.current || 0) + 1 : 1;
  const newLongest = Math.max(newCurrent, streak.longest || 0);
  dbRun('UPDATE streaks SET current=?,longest=?,last_snap_date=? WHERE user_id=?', [newCurrent, newLongest, today, userId]);
}

// POST /api/snaps — supports multiple photos, direct snaps
router.post('/', authMiddleware, upload.array('photo', 5), moderateUploads, async (req, res) => {
  await getDb();
  const files = req.files;
  if (!files || !files.length) return res.status(400).json({ error: 'At least one photo required' });
  const caption   = String(req.body.caption || '').trim().slice(0, MAX_CAPTION);
  const privacy   = ['public','friends','private'].includes(req.body.privacy) ? req.body.privacy : 'friends';
  const expiry    = req.body.expiry || 'never';
  const today     = new Date().toISOString().slice(0, 10);
  const directTo  = req.body.direct_to ? parseInt(req.body.direct_to) : null;
  const isDirect  = directTo ? 1 : 0;

  // For profile snaps (not direct), enforce one per day
  if (!isDirect && dbGet('SELECT id FROM snaps WHERE user_id=? AND snap_date=? AND is_direct=0', [req.user.id, today])) {
    files.forEach(f => { try { fs.unlinkSync(f.path); } catch{} });
    return res.status(409).json({ error: 'You already posted a snap today! Use "Send to friend" for additional snaps.' });
  }

  const insertedIds = [];
  for (const file of files) {
    const image_url = `/uploads/${file.filename}`;
    const info = dbRun(
      'INSERT INTO snaps (user_id,image_url,caption,privacy,snap_date,is_direct,recipient_id) VALUES (?,?,?,?,?,?,?)',
      [req.user.id, image_url, caption, privacy, today, isDirect, directTo]
    );
    insertedIds.push(info.lastInsertRowid);
  }

  // Update streak only for profile snaps
  if (!isDirect) {
    calcStreak(req.user.id, today);
    // Update snap buddy records
    const buddies = dbAll('SELECT * FROM snap_buddies WHERE user_a=? OR user_b=?', [req.user.id, req.user.id]);
    for (const b of buddies) {
      const field = req.user.id === b.user_a ? 'snap_a_date' : 'snap_b_date';
      dbRun(`UPDATE snap_buddies SET ${field}=? WHERE id=?`, [today, b.id]);
    }
    // Notify friends
    const friends = dbAll("SELECT following_id FROM follows WHERE follower_id=? AND status='accepted'", [req.user.id]);
    for (const f of friends) {
      dbRun('INSERT INTO notifications (user_id,type,actor_id,snap_id) VALUES (?,?,?,?)', [f.following_id, 'buddy_snap', req.user.id, insertedIds[0]]);
    }
  } else {
    // Notify the recipient
    dbRun('INSERT INTO notifications (user_id,type,actor_id,snap_id,text) VALUES (?,?,?,?,?)',
      [directTo, 'direct_snap', req.user.id, insertedIds[0], 'sent you a snap']);
  }

  const snap   = dbGet(`SELECT s.*,u.username,u.avatar_url,0 AS like_count,0 AS liked_by_me FROM snaps s JOIN users u ON u.id=s.user_id WHERE s.id=?`, [insertedIds[0]]);
  const streak = dbGet('SELECT current,longest FROM streaks WHERE user_id=?', [req.user.id]);
  res.status(201).json({ snap, streak, count: insertedIds.length });
});

// POST /api/snaps/:id/add-to-profile — convert direct snap to profile snap
router.post('/:id/add-to-profile', authMiddleware, async (req, res) => {
  await getDb();
  const snap = dbGet('SELECT * FROM snaps WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  if (!snap) return res.status(404).json({ error: 'Snap not found' });
  if (!snap.is_direct) return res.status(400).json({ error: 'Already on profile' });
  const today = new Date().toISOString().slice(0, 10);
  if (dbGet('SELECT id FROM snaps WHERE user_id=? AND snap_date=? AND is_direct=0', [req.user.id, snap.snap_date]))
    return res.status(409).json({ error: `You already have a profile snap for ${snap.snap_date}` });
  dbRun('UPDATE snaps SET is_direct=0, recipient_id=NULL WHERE id=?', [snap.id]);
  if (snap.snap_date === today) calcStreak(req.user.id, today);
  res.json({ success: true });
});

// GET /api/snaps/feed
router.get('/feed', authMiddleware, async (req, res) => {
  await getDb();
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 20, offset = (page - 1) * limit;
  const snaps = dbAll(`
    SELECT s.*,u.username,u.avatar_url,
      (SELECT COUNT(*) FROM likes    WHERE snap_id=s.id) AS like_count,
      (SELECT COUNT(*) FROM likes    WHERE snap_id=s.id AND user_id=?) AS liked_by_me,
      (SELECT COUNT(*) FROM comments WHERE snap_id=s.id) AS comment_count,
      (SELECT current FROM streaks WHERE user_id=s.user_id) AS streak
    FROM snaps s JOIN users u ON u.id=s.user_id
    WHERE s.is_direct=0 AND (
      s.user_id=?
      OR (s.privacy='public')
      OR (s.privacy='friends' AND s.user_id IN (SELECT following_id FROM follows WHERE follower_id=? AND status='accepted'))
    )
    ORDER BY s.created_at DESC LIMIT ? OFFSET ?`,
    [req.user.id, req.user.id, req.user.id, limit, offset]);
  res.json({ snaps, page, hasMore: snaps.length === limit });
});

// GET /api/snaps/discover
router.get('/discover', optionalAuth, async (req, res) => {
  await getDb();
  const userId = req.user?.id || 0;
  const snaps = dbAll(`
    SELECT s.*,u.username,u.bio,u.avatar_url,
      (SELECT COUNT(*) FROM likes    WHERE snap_id=s.id) AS like_count,
      (SELECT COUNT(*) FROM comments WHERE snap_id=s.id) AS comment_count,
      (SELECT current FROM streaks WHERE user_id=s.user_id) AS streak
    FROM snaps s JOIN users u ON u.id=s.user_id
    WHERE s.privacy='public' AND s.is_direct=0
    ORDER BY like_count DESC, s.created_at DESC LIMIT 40`);
  // Also return suggested accounts (users not yet followed)
  const accounts = dbAll(`
    SELECT u.id,u.username,u.bio,u.avatar_url,
      (SELECT current FROM streaks WHERE user_id=u.id) AS streak,
      (SELECT COUNT(*) FROM snaps WHERE user_id=u.id AND is_direct=0) AS snap_count,
      (SELECT COUNT(*) FROM follows WHERE following_id=u.id AND status='accepted') AS followers
    FROM users u
    WHERE u.id!=? AND u.id NOT IN (SELECT following_id FROM follows WHERE follower_id=? AND status='accepted')
    ORDER BY followers DESC, streak DESC LIMIT 20`, [userId, userId]);
  res.json({ snaps, accounts });
});

// GET /api/snaps/my-calendar
router.get('/my-calendar', authMiddleware, async (req, res) => {
  await getDb();
  const { year, month } = req.query;
  const prefix = `${year}-${String(month).padStart(2,'0')}`;
  const snaps = dbAll(
    'SELECT id,image_url,caption,snap_date,mood FROM snaps WHERE user_id=? AND snap_date LIKE ? AND is_direct=0 ORDER BY snap_date',
    [req.user.id, `${prefix}%`]
  );
  res.json({ snaps });
});

// GET /api/snaps/direct-thread/:userId — only direct snaps between me and userId
router.get('/direct-thread/:userId', authMiddleware, async (req, res) => {
  await getDb();
  const otherId = parseInt(req.params.userId);
  const snaps = dbAll(`
    SELECT s.*, u.username, u.avatar_url,
      (SELECT COUNT(*) FROM likes WHERE snap_id=s.id) AS like_count,
      (SELECT COUNT(*) FROM likes WHERE snap_id=s.id AND user_id=?) AS liked_by_me
    FROM snaps s JOIN users u ON u.id=s.user_id
    WHERE s.is_direct=1 AND (
      (s.user_id=? AND s.recipient_id=?) OR
      (s.user_id=? AND s.recipient_id=?)
    )
    ORDER BY s.snap_date ASC, s.created_at ASC`,
    [req.user.id, req.user.id, otherId, otherId, req.user.id]
  );
  res.json({ snaps });
});

// GET /api/snaps/user-recent/:userId
router.get('/user-recent/:userId', authMiddleware, async (req, res) => {
  await getDb();
  const targetId = parseInt(req.params.userId);
  const isFriend = !!dbGet("SELECT id FROM follows WHERE follower_id=? AND following_id=? AND status='accepted'", [req.user.id, targetId]);
  const snaps = dbAll(`
    SELECT s.*, u.username, u.avatar_url,
      (SELECT current FROM streaks WHERE user_id=s.user_id) AS streak
    FROM snaps s JOIN users u ON u.id=s.user_id
    WHERE s.user_id=? AND s.is_direct=0
      AND (s.privacy='public' OR (s.privacy='friends' AND ?=1))
    ORDER BY s.snap_date DESC LIMIT 30`,
    [targetId, isFriend ? 1 : 0]
  );
  // Also include direct snaps between the two users
  const direct = dbAll(`
    SELECT s.*, u.username, u.avatar_url
    FROM snaps s JOIN users u ON u.id=s.user_id
    WHERE s.is_direct=1 AND (
      (s.user_id=? AND s.recipient_id=?) OR
      (s.user_id=? AND s.recipient_id=?)
    )
    ORDER BY s.snap_date DESC LIMIT 30`,
    [targetId, req.user.id, req.user.id, targetId]
  );
  res.json({ snaps: [...snaps, ...direct] });
});

// POST /api/snaps/:id/like
router.post('/:id/like', authMiddleware, async (req, res) => {
  await getDb();
  const snapId = parseInt(req.params.id);
  const snap   = dbGet('SELECT * FROM snaps WHERE id=?', [snapId]);
  if (!snap) return res.status(404).json({ error: 'Snap not found' });
  const existing = dbGet('SELECT id FROM likes WHERE snap_id=? AND user_id=?', [snapId, req.user.id]);
  if (existing) {
    dbRun('DELETE FROM likes WHERE snap_id=? AND user_id=?', [snapId, req.user.id]);
  } else {
    dbRun('INSERT INTO likes (snap_id,user_id) VALUES (?,?)', [snapId, req.user.id]);
    if (snap.user_id !== req.user.id)
      dbRun('INSERT INTO notifications (user_id,type,actor_id,snap_id) VALUES (?,?,?,?)', [snap.user_id, 'like', req.user.id, snapId]);
  }
  const count = (dbGet('SELECT COUNT(*) AS n FROM likes WHERE snap_id=?', [snapId]) || {n:0}).n;
  res.json({ liked: !existing, like_count: count });
});

// GET /api/snaps/:id/comments
router.get('/:id/comments', authMiddleware, async (req, res) => {
  await getDb();
  const userId = req.user.id;
  const comments = dbAll(`
    SELECT c.*, u.username,
      (SELECT COUNT(*) FROM comment_likes WHERE comment_id=c.id) AS like_count,
      (SELECT COUNT(*) FROM comment_likes WHERE comment_id=c.id AND user_id=?) AS liked_by_me
    FROM comments c JOIN users u ON u.id=c.user_id
    WHERE c.snap_id=? ORDER BY c.created_at ASC LIMIT 100`,
    [userId, req.params.id]);
  res.json({ comments });
});

// POST /api/snaps/:id/comments
router.post('/:id/comments', authMiddleware, async (req, res) => {
  await getDb();
  const snapId   = parseInt(req.params.id);
  const text     = String(req.body.text || '').trim().slice(0, MAX_COMMENT);
  const parentId = req.body.parent_id ? parseInt(req.body.parent_id) : null;
  if (!text) return res.status(400).json({ error: 'Comment text required' });
  const snap = dbGet('SELECT * FROM snaps WHERE id=?', [snapId]);
  if (!snap) return res.status(404).json({ error: 'Snap not found' });
  const info = dbRun('INSERT INTO comments (snap_id,user_id,text,parent_id) VALUES (?,?,?,?)',
    [snapId, req.user.id, text, parentId]);
  if (snap.user_id !== req.user.id)
    dbRun('INSERT INTO notifications (user_id,type,actor_id,snap_id,text) VALUES (?,?,?,?,?)',
      [snap.user_id, 'comment', req.user.id, snapId, text.slice(0,60)]);
  const comment = dbGet(`
    SELECT c.*, u.username, 0 AS like_count, 0 AS liked_by_me
    FROM comments c JOIN users u ON u.id=c.user_id WHERE c.id=?`, [info.lastInsertRowid]);
  res.status(201).json({ comment });
});

// POST /api/snaps/:id/comments/:cid/like — toggle comment like
router.post('/:id/comments/:cid/like', authMiddleware, async (req, res) => {
  await getDb();
  const cid = parseInt(req.params.cid);
  const existing = dbGet('SELECT id FROM comment_likes WHERE comment_id=? AND user_id=?', [cid, req.user.id]);
  if (existing) {
    dbRun('DELETE FROM comment_likes WHERE comment_id=? AND user_id=?', [cid, req.user.id]);
  } else {
    dbRun('INSERT INTO comment_likes (comment_id,user_id) VALUES (?,?)', [cid, req.user.id]);
  }
  const count = (dbGet('SELECT COUNT(*) AS n FROM comment_likes WHERE comment_id=?', [cid]) || {n:0}).n;
  res.json({ liked: !existing, like_count: count });
});

// GET /api/snaps/:id
router.get('/:id', optionalAuth, async (req, res) => {
  await getDb();
  const userId = req.user?.id || 0;
  const snap = dbGet(`
    SELECT s.*,u.username,u.avatar_url,
      (SELECT COUNT(*) FROM likes WHERE snap_id=s.id) AS like_count,
      (SELECT COUNT(*) FROM likes WHERE snap_id=s.id AND user_id=?) AS liked_by_me,
      (SELECT COUNT(*) FROM comments WHERE snap_id=s.id) AS comment_count,
      (SELECT current FROM streaks WHERE user_id=s.user_id) AS streak
    FROM snaps s JOIN users u ON u.id=s.user_id
    WHERE s.id=? AND (s.privacy='public' OR s.user_id=? OR (s.is_direct=1 AND s.recipient_id=?))`,
    [userId, parseInt(req.params.id), userId, userId]
  );
  if (!snap) return res.status(404).json({ error: 'Snap not found' });
  res.json({ snap });
});

// DELETE /api/snaps/:id
router.delete('/:id', authMiddleware, async (req, res) => {
  await getDb();
  const snap = dbGet('SELECT * FROM snaps WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  if (!snap) return res.status(404).json({ error: 'Snap not found or not yours' });
  if (snap.image_url) {
    const filePath = path.join(UPLOAD_DIR, path.basename(snap.image_url));
    if (fs.existsSync(filePath)) { try { fs.unlinkSync(filePath); } catch{} }
  }
  dbRun('DELETE FROM snaps WHERE id=?', [snap.id]);
  res.json({ success: true });
});

module.exports = router;
