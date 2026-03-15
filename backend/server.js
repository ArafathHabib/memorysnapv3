require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const express   = require('express');
const cors      = require('cors');
const path      = require('path');
const fs        = require('fs');
const rateLimit = require('express-rate-limit');

const app = express();

app.use(cors({ origin: '*', credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Rate limiters
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 20,
  message: { error: 'Too many attempts. Please try again in 15 minutes.' },
  standardHeaders: true, legacyHeaders: false
});
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, max: 120,
  message: { error: 'Rate limit exceeded. Slow down.' },
  standardHeaders: true, legacyHeaders: false
});

app.use('/api/auth', authLimiter);
app.use('/api',      apiLimiter);

// Static files
const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOAD_DIR));
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Routes
app.use('/api/auth',     require('./routes/auth'));
app.use('/api/snaps',    require('./routes/snaps'));
app.use('/api/users',    require('./routes/users'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/buddies',  require('./routes/buddies'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

// SPA fallback
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api') && !req.path.startsWith('/uploads'))
    res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n  🔥 MemorySnap running at http://localhost:${PORT}`);
  console.log(`  🔑 Auth (rate-limited): POST /api/auth/register | /login`);
  console.log(`  📸 Snaps: POST /api/snaps`);
  console.log(`  💬 Messages: GET/POST /api/messages/:userId`);
  console.log(`  👥 Buddies: GET /api/buddies\n`);
  // Preload NSFW model in background so first upload is instant
  const { loadModel } = require('./moderation');
  loadModel().catch(() => {});
});
