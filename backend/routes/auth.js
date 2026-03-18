const express = require('express');
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const crypto  = require('crypto');
const { getDb, dbRun, dbGet } = require('../db');
const { sendPasswordReset, sendOTP } = require('../email');
const router  = express.Router();

const MAX_USERNAME = 30, MAX_EMAIL = 100, MAX_PASSWORD = 128;

function signToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );
}

// Ensure OTP table exists
async function ensureOtpTable() {
  await getDb();
  dbRun(`CREATE TABLE IF NOT EXISTS login_otps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL,
    otp TEXT NOT NULL,
    expires INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  await getDb();
  let { username = '', email = '', password = '', full_name = '' } = req.body;
  username  = String(username).trim().toLowerCase().slice(0, MAX_USERNAME);
  email     = String(email).trim().toLowerCase().slice(0, MAX_EMAIL);
  password  = String(password).slice(0, MAX_PASSWORD);
  full_name = String(full_name).trim().slice(0, 60);
  if (!username || !email || !password)
    return res.status(400).json({ error: 'username, email and password required' });
  if (username.length < 3)
    return res.status(400).json({ error: 'Username must be at least 3 characters' });
  if (!/^[a-z0-9._]+$/.test(username))
    return res.status(400).json({ error: 'Username: letters, numbers, dots, underscores only' });
  if (password.length < 6)
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  try {
    const hash = bcrypt.hashSync(password, 10);
    const info = dbRun(
      'INSERT INTO users (username,email,password,full_name) VALUES (?,?,?,?)',
      [username, email, hash, full_name]
    );
    dbRun('INSERT INTO streaks (user_id) VALUES (?)', [info.lastInsertRowid]);
    const user = dbGet('SELECT id,username,email,full_name FROM users WHERE id=?', [info.lastInsertRowid]);
    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    if (err.message?.includes('UNIQUE'))
      return res.status(409).json({ error: 'Username or email already taken' });
    res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/send-otp — step 1 of login: verify credentials, send OTP
router.post('/send-otp', async (req, res) => {
  await ensureOtpTable();
  const { email = '', password = '' } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  const user = dbGet('SELECT * FROM users WHERE email=?', [String(email).trim().toLowerCase()]);
  if (!user || !user.password || !bcrypt.compareSync(String(password).slice(0,MAX_PASSWORD), user.password))
    return res.status(401).json({ error: 'Invalid email or password' });

  // Generate 6-digit OTP
  const otp     = String(Math.floor(100000 + Math.random() * 900000));
  const expires = Date.now() + 10 * 60 * 1000; // 10 minutes

  // Clear old OTPs for this email
  dbRun('DELETE FROM login_otps WHERE email=?', [user.email]);
  dbRun('INSERT INTO login_otps (email,otp,expires) VALUES (?,?,?)', [user.email, otp, expires]);

  // Send OTP email
  const result = await sendOTP(user.email, otp, user.username || user.full_name || user.email.split('@')[0]);

  if (process.env.NODE_ENV === 'development') console.log(`\n  🔑 OTP for ${user.email}: ${otp}\n`);

  if (!result.sent) {
    return res.status(503).json({
      error: 'Could not send verification code email. Please try again shortly.',
      email_sent: false,
      ...(process.env.NODE_ENV === 'development' ? { _dev_otp: otp } : {})
    });
  }

  res.json({
    message: `Verification code sent to ${user.email}`,
    email_sent: true,
    ...(process.env.NODE_ENV === 'development' ? { _dev_otp: otp } : {})
  });
});

// POST /api/auth/verify-otp — step 2: verify OTP and return token
router.post('/verify-otp', async (req, res) => {
  await ensureOtpTable();
  const { email = '', otp = '' } = req.body;
  if (!email || !otp) return res.status(400).json({ error: 'email and otp required' });

  const record = dbGet('SELECT * FROM login_otps WHERE email=?', [String(email).trim().toLowerCase()]);
  if (!record)                        return res.status(400).json({ error: 'No OTP found. Please request a new one.' });
  if (Date.now() > record.expires)    return res.status(400).json({ error: 'OTP expired. Please request a new one.' });
  if (record.otp !== String(otp).trim()) return res.status(400).json({ error: 'Incorrect code. Try again.' });

  // OTP valid — delete it and return token
  dbRun('DELETE FROM login_otps WHERE email=?', [record.email]);
  const user = dbGet('SELECT * FROM users WHERE email=?', [record.email]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { password: _, reset_token: __, reset_token_expires: ___, ...safeUser } = user;
  res.json({ token: signToken(user), user: safeUser });
});

// POST /api/auth/login — kept for Google users / backward compat (no OTP needed for Google)
router.post('/login', async (req, res) => {
  await getDb();
  const { email = '', password = '' } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  const user = dbGet('SELECT * FROM users WHERE email=?', [String(email).trim().toLowerCase()]);
  if (!user || !bcrypt.compareSync(String(password).slice(0,MAX_PASSWORD), user.password))
    return res.status(401).json({ error: 'Invalid email or password' });
  const { password: _, ...safeUser } = user;
  res.json({ token: signToken(user), user: safeUser });
});

// GET /api/auth/me
router.get('/me', async (req, res) => {
  await getDb();
  const header = req.headers['authorization'];
  if (!header) return res.status(401).json({ error: 'Not authenticated' });
  const token = header.startsWith('Bearer ') ? header.slice(7) : header;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user    = dbGet('SELECT id,username,email,bio,avatar_url,profile_lock,profile_note,full_name,location,website,created_at FROM users WHERE id=?', [decoded.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const streak  = dbGet('SELECT * FROM streaks WHERE user_id=?', [user.id]);
    res.json({ user, streak });
  } catch { res.status(401).json({ error: 'Invalid token' }); }
});

// PATCH /api/auth/me/identity — change username and/or full_name
router.patch('/me/identity', async (req, res) => {
  await getDb();
  const header = req.headers['authorization'];
  if (!header) return res.status(401).json({ error: 'Not authenticated' });
  const token = header.startsWith('Bearer ') ? header.slice(7) : header;
  let userId;
  try { userId = jwt.verify(token, process.env.JWT_SECRET).id; }
  catch { return res.status(401).json({ error: 'Invalid token' }); }

  let { username, full_name } = req.body;
  const updates = [], params = [];

  if (full_name !== undefined) {
    updates.push('full_name=?');
    params.push(String(full_name).trim().slice(0, 60));
  }
  if (username !== undefined) {
    username = String(username).trim().toLowerCase().slice(0, 30);
    if (username.length < 3) return res.status(400).json({ error: 'Username must be at least 3 characters' });
    if (!/^[a-z0-9._]+$/.test(username)) return res.status(400).json({ error: 'Username: letters, numbers, dots, underscores only' });
    // Check uniqueness
    const existing = dbGet('SELECT id FROM users WHERE username=? AND id!=?', [username, userId]);
    if (existing) return res.status(409).json({ error: 'Username already taken' });
    updates.push('username=?');
    params.push(username);
  }
  if (!updates.length) return res.status(400).json({ error: 'Nothing to update' });
  params.push(userId);
  dbRun(`UPDATE users SET ${updates.join(',')} WHERE id=?`, params);
  const user = dbGet('SELECT id,username,email,bio,avatar_url,profile_lock,profile_note,full_name,location,website,created_at FROM users WHERE id=?', [userId]);
  res.json({ user });
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  await getDb();
  const { email = '' } = req.body;
  if (!email) return res.status(400).json({ error: 'Email required' });
  const user = dbGet('SELECT id,email,username FROM users WHERE email=?', [String(email).trim().toLowerCase()]);
  if (!user) return res.json({ message: 'If that email exists, a reset link has been sent.' });
  const token   = crypto.randomBytes(32).toString('hex');
  const expires = Date.now() + 60 * 60 * 1000;
  dbRun('UPDATE users SET reset_token=?,reset_token_expires=? WHERE id=?', [token, expires, user.id]);
  const originFromRequest = `${req.protocol}://${req.get('host')}`;
  const resetLink = `${originFromRequest}/reset-password.html?token=${token}`;
  const result = await sendPasswordReset(user.email, resetLink, user.username);
  if (!result.sent) {
    return res.status(503).json({
      error: 'Could not send reset email right now. Please try again shortly.',
      email_sent: false,
      ...(process.env.NODE_ENV === 'development' ? { _dev_link: resetLink } : {})
    });
  }
  res.json({
    message: 'If that email exists, a reset link has been sent.',
    email_sent: true,
    ...(process.env.NODE_ENV === 'development' ? { _dev_link: resetLink } : {})
  });
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  await getDb();
  const { token = '', password = '' } = req.body;
  if (!token || !password) return res.status(400).json({ error: 'Token and password required' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
  const user = dbGet('SELECT * FROM users WHERE reset_token=?', [token]);
  if (!user || !user.reset_token_expires || Date.now() > user.reset_token_expires)
    return res.status(400).json({ error: 'Reset link is invalid or has expired' });
  dbRun('UPDATE users SET password=?,reset_token=NULL,reset_token_expires=NULL WHERE id=?',
    [bcrypt.hashSync(password, 10), user.id]);
  res.json({ message: 'Password updated successfully. You can now sign in.' });
});

// POST /api/auth/google
router.post('/google', async (req, res) => {
  await getDb();
  const { id_token } = req.body;
  if (!id_token) return res.status(400).json({ error: 'id_token required' });
  try {
    const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${id_token}`);
    if (!verifyRes.ok) throw new Error('Google rejected the token');
    const payload = await verifyRes.json();
    if (payload.error) throw new Error(payload.error_description || 'Invalid Google token');
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (clientId && !clientId.includes('your_google') && payload.aud !== clientId)
      throw new Error('Token audience mismatch — check GOOGLE_CLIENT_ID in .env');
    const { sub: googleId, email, name, picture } = payload;
    if (!googleId || !email) return res.status(400).json({ error: 'Invalid Google token payload' });
    let user = dbGet('SELECT * FROM users WHERE google_id=? OR email=?', [googleId, email.toLowerCase()]);
    if (!user) {
      const base = (name || email.split('@')[0]).replace(/[^a-z0-9._]/gi,'').toLowerCase().slice(0,16);
      const username = base + '_' + Math.random().toString(36).slice(2,6);
      const info = dbRun(
        'INSERT INTO users (username,email,password,google_id,avatar_url,full_name) VALUES (?,?,?,?,?,?)',
        [username, email.toLowerCase(), '', googleId, picture || '', name || '']
      );
      dbRun('INSERT INTO streaks (user_id) VALUES (?)', [info.lastInsertRowid]);
      user = dbGet('SELECT * FROM users WHERE id=?', [info.lastInsertRowid]);
    } else if (!user.google_id) {
      dbRun('UPDATE users SET google_id=?,avatar_url=? WHERE id=?', [googleId, picture||user.avatar_url, user.id]);
    }
    const { password: _, reset_token: __, reset_token_expires: ___, ...safeUser } = user;
    res.json({ token: signToken(user), user: safeUser });
  } catch (err) {
    console.error('Google auth error:', err.message);
    res.status(401).json({ error: err.message });
  }
});


// POST /api/auth/send-reg-otp — send OTP to verify email before registration
router.post('/send-reg-otp', async (req, res) => {
  await ensureOtpTable();
  const { email = '', username = '' } = req.body;
  if (!email) return res.status(400).json({ error: 'Email required' });
  // Check if email or username already taken
  if (username) {
    const taken = dbGet('SELECT id FROM users WHERE username=? OR email=?', [username.toLowerCase(), email.toLowerCase()]);
    if (taken) return res.status(409).json({ error: 'Username or email already taken' });
  }
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const expires = Date.now() + 10 * 60 * 1000;
  dbRun('DELETE FROM login_otps WHERE email=?', [email.toLowerCase()]);
  dbRun('INSERT INTO login_otps (email,otp,expires) VALUES (?,?,?)', [email.toLowerCase(), otp, expires]);
  const name = username || email.split('@')[0];
  const result = await sendOTP(email.toLowerCase(), otp, name);
  if (process.env.NODE_ENV === 'development') console.log('\n  🔑 Reg OTP for ' + email + ': ' + otp + '\n');

  if (!result.sent) {
    return res.status(503).json({
      error: 'Could not send verification code email. Please try again shortly.',
      email_sent: false,
      ...(process.env.NODE_ENV === 'development' ? { _dev_otp: otp } : {})
    });
  }

  res.json({
    message: 'Verification code sent to ' + email,
    email_sent: true,
    ...(process.env.NODE_ENV === 'development' ? { _dev_otp: otp } : {})
  });
});

// POST /api/auth/verify-reg-otp — verify OTP for registration (does NOT create account)
router.post('/verify-reg-otp', async (req, res) => {
  await ensureOtpTable();
  const { email = '', otp = '' } = req.body;
  if (!email || !otp) return res.status(400).json({ error: 'email and otp required' });
  const record = dbGet('SELECT * FROM login_otps WHERE email=?', [email.toLowerCase()]);
  if (!record) return res.status(400).json({ error: 'No code found. Please request a new one.' });
  if (Date.now() > record.expires) return res.status(400).json({ error: 'Code expired. Please request a new one.' });
  if (record.otp !== String(otp).trim()) return res.status(400).json({ error: 'Incorrect code. Try again.' });
  // Delete OTP — frontend will now call /register
  dbRun('DELETE FROM login_otps WHERE email=?', [record.email]);
  res.json({ verified: true });
});

module.exports = router;
