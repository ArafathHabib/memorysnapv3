const express = require('express');
const { getDb, dbRun, dbGet, dbAll } = require('../db');
const { authMiddleware } = require('../middleware/auth');
const router = express.Router();

const multer = require('multer');
const { moderateUploads } = require('../moderation');
const path   = require('path');
const fs     = require('fs');
const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `avatar_${req.user.id}_${Date.now()}${ext}`);
  }
});
const avatarUpload = multer({ storage: avatarStorage, limits: { fileSize: 5*1024*1024 }, fileFilter: (req,file,cb) => { const ok=/image\/(jpeg|jpg|png|webp)/.test(file.mimetype); cb(ok?null:new Error('Images only'),ok); } });


const SAFE_COLS = 'id,username,email,bio,full_name,profile_note,location,website,avatar_url,profile_lock,theme,created_at';

// -- /me routes MUST come before /:username --

router.get('/me/notifications', authMiddleware, async (req, res) => {
  await getDb();
  const notes = dbAll(`SELECT n.*,u.username AS actor_name FROM notifications n
    LEFT JOIN users u ON u.id=n.actor_id WHERE n.user_id=?
    ORDER BY n.created_at DESC LIMIT 40`, [req.user.id]);
  res.json({ notifications: notes });
});

router.post('/me/notifications/read', authMiddleware, async (req, res) => {
  await getDb();
  dbRun('UPDATE notifications SET read=1 WHERE user_id=?', [req.user.id]);
  res.json({ success: true });
});

router.patch('/me/profile', authMiddleware, async (req, res) => {
  await getDb();
  const bio          = String(req.body.bio          ?? '').slice(0, 300);
  const full_name    = String(req.body.full_name    ?? '').slice(0, 60);
  const profile_note = String(req.body.profile_note ?? '').slice(0, 120);
  const location     = String(req.body.location     ?? '').slice(0, 80);
  const website      = String(req.body.website      ?? '').slice(0, 120);
  const lock = ['public','friends','private'].includes(req.body.profile_lock) ? req.body.profile_lock : null;
  const params = [bio, full_name, profile_note, location, website];
  let sql = 'UPDATE users SET bio=?,full_name=?,profile_note=?,location=?,website=?';
  if (lock) { sql += ',profile_lock=?'; params.push(lock); }
  sql += ' WHERE id=?'; params.push(req.user.id);
  dbRun(sql, params);
  const user = dbGet(`SELECT ${SAFE_COLS} FROM users WHERE id=?`, [req.user.id]);
  res.json({ user });
});

router.patch('/me/password', authMiddleware, async (req, res) => {
  await getDb();
  const bcrypt = require('bcryptjs');
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password) return res.status(400).json({ error: 'Both passwords required' });
  if (new_password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
  const user = dbGet('SELECT * FROM users WHERE id=?', [req.user.id]);
  if (!user.password || !bcrypt.compareSync(current_password, user.password))
    return res.status(401).json({ error: 'Current password is incorrect' });
  dbRun('UPDATE users SET password=? WHERE id=?', [bcrypt.hashSync(new_password, 10), req.user.id]);
  res.json({ message: 'Password updated' });
});

// POST /api/users/me/avatar
router.post('/me/avatar', authMiddleware, avatarUpload.single('avatar'), moderateUploads, async (req, res) => {
  await getDb();
  if (!req.file) return res.status(400).json({ error: 'Image required' });
  const avatar_url = `/uploads/${req.file.filename}`;
  // Delete old avatar file if it exists
  const old = dbGet('SELECT avatar_url FROM users WHERE id=?', [req.user.id]);
  if (old?.avatar_url && old.avatar_url.startsWith('/uploads/avatar_')) {
    const oldPath = path.join(UPLOAD_DIR, path.basename(old.avatar_url));
    if (fs.existsSync(oldPath)) { try { fs.unlinkSync(oldPath); } catch{} }
  }
  dbRun('UPDATE users SET avatar_url=? WHERE id=?', [avatar_url, req.user.id]);
  const user = dbGet(`SELECT ${SAFE_COLS} FROM users WHERE id=?`, [req.user.id]);
  res.json({ avatar_url, user });
});

router.get('/friends', authMiddleware, async (req, res) => {
  await getDb();
  // Update activity on any request
  dbRun('INSERT OR REPLACE INTO user_activity (user_id, last_seen) VALUES (?,CURRENT_TIMESTAMP)', [req.user.id]);
  const friends = dbAll(`
    SELECT u.id, u.username, u.bio, u.avatar_url, u.profile_note,
      (SELECT current FROM streaks WHERE user_id=u.id) AS streak,
      (SELECT last_seen FROM user_activity WHERE user_id=u.id) AS last_seen,
      CASE WHEN (SELECT last_seen FROM user_activity WHERE user_id=u.id) >= datetime('now','-5 minutes') THEN 1 ELSE 0 END AS is_online
    FROM users u
    WHERE u.id IN (SELECT following_id FROM follows WHERE follower_id=? AND status='accepted')
    ORDER BY is_online DESC, u.username ASC`, [req.user.id]);
  res.json({ friends });
});

// GET /api/users/friend-requests — incoming pending requests for current user
router.get('/friend-requests', authMiddleware, async (req, res) => {
  await getDb();
  const requests = dbAll(`
    SELECT f.id AS follow_id, f.follower_id, f.created_at,
      u.username, u.avatar_url, u.bio,
      (SELECT current FROM streaks WHERE user_id=u.id) AS streak
    FROM follows f JOIN users u ON u.id=f.follower_id
    WHERE f.following_id=? AND f.status='pending'
    ORDER BY f.created_at DESC`, [req.user.id]);
  res.json({ requests });
});

// POST /api/users/friend-requests/:followerId/accept
router.post('/friend-requests/:followerId/accept', authMiddleware, async (req, res) => {
  await getDb();
  const followerId = parseInt(req.params.followerId);
  const row = dbGet('SELECT * FROM follows WHERE follower_id=? AND following_id=? AND status=?', [followerId, req.user.id, 'pending']);
  if (!row) return res.status(404).json({ error: 'Request not found' });
  dbRun("UPDATE follows SET status='accepted' WHERE follower_id=? AND following_id=?", [followerId, req.user.id]);
  // Mutual follow: also add req.user -> followerId as accepted
  const existing = dbGet('SELECT id FROM follows WHERE follower_id=? AND following_id=?', [req.user.id, followerId]);
  if (!existing) dbRun("INSERT INTO follows (follower_id,following_id,status) VALUES (?,?,'accepted')", [req.user.id, followerId]);
  else dbRun("UPDATE follows SET status='accepted' WHERE follower_id=? AND following_id=?", [req.user.id, followerId]);
  // Notify requester
  dbRun('INSERT INTO notifications (user_id,type,actor_id) VALUES (?,?,?)', [followerId, 'friend_accepted', req.user.id]);
  // Create snap buddy entry
  const minId = Math.min(req.user.id, followerId), maxId = Math.max(req.user.id, followerId);
  try { dbRun('INSERT OR IGNORE INTO snap_buddies (user_a,user_b) VALUES (?,?)', [minId, maxId]); } catch{}
  res.json({ success: true });
});

// POST /api/users/friend-requests/:followerId/decline
router.post('/friend-requests/:followerId/decline', authMiddleware, async (req, res) => {
  await getDb();
  const followerId = parseInt(req.params.followerId);
  dbRun('DELETE FROM follows WHERE follower_id=? AND following_id=? AND status=?', [followerId, req.user.id, 'pending']);
  res.json({ success: true });
});

// GET /api/users/discover — mutual-first suggestions
router.get('/discover', authMiddleware, async (req, res) => {
  await getDb();
  const limit = parseInt(req.query.limit) || 12;
  // People not yet followed, ordered by mutual friend count
  const users = dbAll(`
    SELECT u.id, u.username, u.bio, u.avatar_url,
      (SELECT current FROM streaks WHERE user_id=u.id) AS streak,
      (SELECT COUNT(*) FROM follows WHERE following_id=u.id AND status='accepted') AS followers,
      (SELECT COUNT(*) FROM follows f2
        WHERE f2.follower_id IN (SELECT following_id FROM follows WHERE follower_id=? AND status='accepted')
        AND f2.following_id=u.id AND f2.status='accepted') AS mutuals
    FROM users u
    WHERE u.id != ?
      AND u.id NOT IN (SELECT following_id FROM follows WHERE follower_id=? )
    ORDER BY mutuals DESC, followers DESC, streak DESC
    LIMIT ?`, [req.user.id, req.user.id, req.user.id, limit]);
  res.json({ accounts: users, users });
});

// GET /api/users/search
router.get('/search', authMiddleware, async (req, res) => {
  await getDb();
  const q = (req.query.q || '').trim().toLowerCase();
  if (!q) return res.json({ users: [] });
  const users = dbAll(`SELECT u.id,u.username,u.bio,u.avatar_url,u.profile_lock,
    (SELECT current FROM streaks WHERE user_id=u.id) AS streak,
    (SELECT COUNT(*) FROM follows WHERE following_id=u.id AND status='accepted') AS followers,
    (SELECT status FROM follows WHERE follower_id=? AND following_id=u.id) AS follow_status,
    (SELECT COUNT(*) FROM follows f2
      WHERE f2.follower_id IN (SELECT following_id FROM follows WHERE follower_id=? AND status='accepted')
      AND f2.following_id=u.id AND f2.status='accepted') AS mutuals
    FROM users u WHERE u.username LIKE ? AND u.id!=? LIMIT 20`,
    [req.user.id, req.user.id, `%${q}%`, req.user.id]);
  res.json({ users });
});

// GET /api/users/leaderboard
router.get('/leaderboard', authMiddleware, async (req, res) => {
  await getDb();
  const type  = req.query.type  || 'streak';
  const scope = req.query.scope || 'world';
  const includeSelf = req.query.include_self === '1';
  const since = new Date(Date.now() - 7*24*60*60*1000).toISOString().slice(0,10);
  const selfClause = includeSelf ? `OR u.id=${req.user.id}` : '';
  const friendFilter = scope === 'friends'
    ? `AND (u.id IN (SELECT following_id FROM follows WHERE follower_id=${req.user.id} AND status='accepted') ${selfClause})`
    : '';
  let rows;
  if (type === 'streak') {
    rows = dbAll(`SELECT u.id,u.username,u.avatar_url,st.current AS score,'day streak' AS unit
      FROM users u LEFT JOIN streaks st ON st.user_id=u.id WHERE st.current>0 ${friendFilter}
      ORDER BY st.current DESC LIMIT 10`);
  } else if (type === 'likes') {
    rows = dbAll(`SELECT u.id,u.username,u.avatar_url,COUNT(l.id) AS score,'likes this week' AS unit
      FROM users u JOIN snaps s ON s.user_id=u.id AND s.snap_date>=? AND s.is_direct=0
      JOIN likes l ON l.snap_id=s.id WHERE 1=1 ${friendFilter}
      GROUP BY u.id ORDER BY score DESC LIMIT 10`, [since]);
  } else if (type === 'snaps') {
    rows = dbAll(`SELECT u.id,u.username,u.avatar_url,COUNT(s.id) AS score,'snaps this week' AS unit
      FROM users u JOIN snaps s ON s.user_id=u.id AND s.snap_date>=? AND s.is_direct=0 WHERE 1=1 ${friendFilter}
      GROUP BY u.id ORDER BY score DESC LIMIT 10`, [since]);
  } else {
    rows = dbAll(`SELECT u.id,u.username,u.avatar_url,COUNT(c.id) AS score,'comments this week' AS unit
      FROM users u JOIN snaps s ON s.user_id=u.id AND s.snap_date>=? AND s.is_direct=0
      JOIN comments c ON c.snap_id=s.id WHERE 1=1 ${friendFilter}
      GROUP BY u.id ORDER BY score DESC LIMIT 10`, [since]);
  }
  res.json({ type, scope, rows: rows || [] });
});

// POST /api/users/:id/block
router.post('/:id/block', authMiddleware, async (req, res) => {
  await getDb();
  const blockedId = parseInt(req.params.id);
  if (isNaN(blockedId) || blockedId === req.user.id) return res.status(400).json({ error: 'Invalid' });
  const existing = dbGet('SELECT id FROM blocked_users WHERE blocker_id=? AND blocked_id=?', [req.user.id, blockedId]);
  if (existing) {
    dbRun('DELETE FROM blocked_users WHERE blocker_id=? AND blocked_id=?', [req.user.id, blockedId]);
    return res.json({ blocked: false });
  }
  dbRun('INSERT OR IGNORE INTO blocked_users (blocker_id,blocked_id) VALUES (?,?)', [req.user.id, blockedId]);
  // Remove follows in both directions
  dbRun('DELETE FROM follows WHERE (follower_id=? AND following_id=?) OR (follower_id=? AND following_id=?)', [req.user.id, blockedId, blockedId, req.user.id]);
  // Delete messages
  dbRun('DELETE FROM messages WHERE (sender_id=? AND receiver_id=?) OR (sender_id=? AND receiver_id=?)', [req.user.id, blockedId, blockedId, req.user.id]);
  res.json({ blocked: true });
});

// POST /api/users/me/activity — update last_seen timestamp
router.post('/me/activity', authMiddleware, async (req, res) => {
  await getDb();
  dbRun('INSERT OR REPLACE INTO user_activity (user_id, last_seen) VALUES (?,CURRENT_TIMESTAMP)', [req.user.id]);
  res.json({ ok: true });
});

// POST /api/users/:id/love
router.post('/:id/love', authMiddleware, async (req, res) => {
  await getDb();
  const profileId = parseInt(req.params.id);
  if (profileId === req.user.id) return res.status(400).json({ error: "Can't love your own profile" });
  const existing = dbGet('SELECT id FROM profile_loves WHERE profile_id=? AND user_id=?', [profileId, req.user.id]);
  if (existing) {
    dbRun('DELETE FROM profile_loves WHERE profile_id=? AND user_id=?', [profileId, req.user.id]);
  } else {
    dbRun('INSERT INTO profile_loves (profile_id,user_id) VALUES (?,?)', [profileId, req.user.id]);
    dbRun('INSERT INTO notifications (user_id,type,actor_id) VALUES (?,?,?)', [profileId, 'profile_love', req.user.id]);
  }
  const count = (dbGet('SELECT COUNT(*) AS n FROM profile_loves WHERE profile_id=?', [profileId]) || {n:0}).n;
  res.json({ loved: !existing, love_count: count });
});

// POST /api/users/:id/view — track profile view
router.post('/:id/view', authMiddleware, async (req, res) => {
  await getDb();
  const profileId = parseInt(req.params.id);
  if (profileId !== req.user.id) {
    try {
      dbRun('INSERT INTO profile_views (profile_id,viewer_id) VALUES (?,?)', [profileId, req.user.id]);
    } catch{}
  }
  res.json({ success: true });
});

// POST /api/users/:id/follow — always send pending request
router.post('/:id/follow', authMiddleware, async (req, res) => {
  await getDb();
  const targetId = parseInt(req.params.id);
  if (isNaN(targetId) || targetId === req.user.id) return res.status(400).json({ error: 'Invalid' });
  const target = dbGet('SELECT id,username FROM users WHERE id=?', [targetId]);
  if (!target) return res.status(404).json({ error: 'User not found' });
  const existing = dbGet('SELECT * FROM follows WHERE follower_id=? AND following_id=?', [req.user.id, targetId]);
  if (existing) {
    dbRun('DELETE FROM follows WHERE follower_id=? AND following_id=?', [req.user.id, targetId]);
    return res.json({ following: false, status: null });
  }
  // Always create as pending (requires acceptance)
  dbRun('INSERT INTO follows (follower_id,following_id,status) VALUES (?,?,?)', [req.user.id, targetId, 'pending']);
  dbRun('INSERT INTO notifications (user_id,type,actor_id) VALUES (?,?,?)', [targetId, 'friend_request', req.user.id]);
  res.json({ following: false, status: 'pending' });
});

// GET /api/users/:username — must be LAST
router.get('/:username', authMiddleware, async (req, res) => {
  await getDb();
  const user = dbGet(`SELECT ${SAFE_COLS} FROM users WHERE username=?`, [req.params.username]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const isOwnProfile = user.id === req.user.id;
  const isFollowing  = !!dbGet("SELECT id FROM follows WHERE follower_id=? AND following_id=? AND status='accepted'", [req.user.id, user.id]);
  const mutualFriend = isOwnProfile || (isFollowing && !!dbGet("SELECT id FROM follows WHERE follower_id=? AND following_id=? AND status='accepted'", [user.id, req.user.id]));
  const canView = isOwnProfile
    || user.profile_lock === 'public'
    || (user.profile_lock === 'friends' && mutualFriend);
  const streak    = dbGet('SELECT * FROM streaks WHERE user_id=?', [user.id]);
  const snapCount = (dbGet('SELECT COUNT(*) AS n FROM snaps WHERE user_id=? AND is_direct=0', [user.id]) || {n:0}).n;
  const followers = (dbGet("SELECT COUNT(*) AS n FROM follows WHERE following_id=? AND status='accepted'", [user.id]) || {n:0}).n;
  const loveCount = (dbGet('SELECT COUNT(*) AS n FROM profile_loves WHERE profile_id=?', [user.id]) || {n:0}).n;
  const viewCount = (dbGet('SELECT COUNT(*) AS n FROM profile_views WHERE profile_id=?', [user.id]) || {n:0}).n;
  const iLoved    = !!dbGet('SELECT id FROM profile_loves WHERE profile_id=? AND user_id=?', [user.id, req.user.id]);
  const followStatus = dbGet('SELECT status FROM follows WHERE follower_id=? AND following_id=?', [req.user.id, user.id]);
  const lastSeen = dbGet('SELECT last_seen FROM user_activity WHERE user_id=?', [user.id]);
  const isOnline = lastSeen && (new Date() - new Date(lastSeen.last_seen)) < 5 * 60 * 1000;
  let snaps = [];
  if (canView) {
    snaps = dbAll(`SELECT s.*,
      (SELECT COUNT(*) FROM likes WHERE snap_id=s.id) AS like_count,
      (SELECT COUNT(*) FROM likes WHERE snap_id=s.id AND user_id=?) AS liked_by_me
      FROM snaps s WHERE s.user_id=? AND s.is_direct=0 ORDER BY s.snap_date DESC LIMIT 50`,
      [req.user.id, user.id]);
  }
  res.json({ user: {...user, last_seen: lastSeen?.last_seen, is_online: !!isOnline}, streak, snapCount, followers, isFollowing, mutualFriend, canView, loveCount, viewCount, iLoved, followStatus: followStatus?.status || null, snaps });
});

module.exports = router;
