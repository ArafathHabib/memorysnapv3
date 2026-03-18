const express = require('express');
const jwt = require('jsonwebtoken');
const { getDb, dbRun, dbGet, dbAll } = require('../db');
const { authMiddleware } = require('../middleware/auth');
const router = express.Router();
const MAX_MSG = 1000;

// In-memory SSE subscribers per user id.
const streamClients = new Map();

function addClient(userId, res) {
  if (!streamClients.has(userId)) streamClients.set(userId, new Set());
  streamClients.get(userId).add(res);
}

function removeClient(userId, res) {
  const set = streamClients.get(userId);
  if (!set) return;
  set.delete(res);
  if (!set.size) streamClients.delete(userId);
}

function pushToUser(userId, event, payload) {
  const set = streamClients.get(userId);
  if (!set || !set.size) return;
  const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of set) {
    try { res.write(data); } catch {}
  }
}

function readTokenFromRequest(req) {
  const header = req.headers['authorization'];
  if (header) return header.startsWith('Bearer ') ? header.slice(7) : header;
  return String(req.query.token || '').trim();
}

function getUnreadTotal(userId) {
  return (dbGet(
    `SELECT COUNT(*) AS n
     FROM messages
     WHERE receiver_id=? AND read=0 AND (is_request=0 OR request_accepted=1)`,
    [userId]
  ) || { n: 0 }).n;
}

function emitConversationUpdate(userId, partnerId, lastMessage) {
  const partner = dbGet('SELECT id,username,avatar_url FROM users WHERE id=?', [partnerId]) || {};
  pushToUser(userId, 'conversation_update', {
    partner_id: partnerId,
    partner_name: partner.username || '',
    partner_avatar_url: partner.avatar_url || '',
    last_message: lastMessage || '',
    unread_total: getUnreadTotal(userId),
    ts: Date.now()
  });
}

// GET /api/messages/stream?token=... — realtime stream for conversation + typing events
router.get('/stream', async (req, res) => {
  await getDb();
  const token = readTokenFromRequest(req);
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  let userId;
  try { userId = jwt.verify(token, process.env.JWT_SECRET).id; }
  catch { return res.status(401).json({ error: 'Invalid token' }); }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') res.flushHeaders();

  addClient(userId, res);
  res.write(`event: ready\ndata: ${JSON.stringify({ ok: true })}\n\n`);

  const keepAlive = setInterval(() => {
    try { res.write(': ping\n\n'); } catch {}
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    removeClient(userId, res);
  });
});

// Helper: check if two users are mutual friends
function areFriends(userA, userB) {
  const a = dbGet("SELECT id FROM follows WHERE follower_id=? AND following_id=? AND status='accepted'", [userA, userB]);
  const b = dbGet("SELECT id FROM follows WHERE follower_id=? AND following_id=? AND status='accepted'", [userB, userA]);
  return !!(a && b);
}

// GET /api/messages/conversations
router.get('/conversations', authMiddleware, async (req, res) => {
  await getDb();
  // Latest message per partner, deterministic by created_at then id.
  const convos = dbAll(`
    SELECT
      p.partner_id,
      u.username AS partner_name,
      u.avatar_url AS partner_avatar_url,
      lm.text AS last_message,
      lm.created_at AS last_at,
      (
        SELECT COUNT(*) FROM messages m2
        WHERE m2.sender_id = p.partner_id
          AND m2.receiver_id = ?
          AND m2.read = 0
          AND (m2.is_request = 0 OR m2.request_accepted = 1)
      ) AS unread
    FROM (
      SELECT DISTINCT CASE WHEN m.sender_id=? THEN m.receiver_id ELSE m.sender_id END AS partner_id
      FROM messages m
      WHERE (m.sender_id=? OR m.receiver_id=?)
        AND (m.sender_id=? OR m.is_request=0 OR m.request_accepted=1)
    ) p
    JOIN users u ON u.id = p.partner_id
    JOIN messages lm ON lm.id = (
      SELECT m3.id
      FROM messages m3
      WHERE ((m3.sender_id=? AND m3.receiver_id=p.partner_id) OR (m3.sender_id=p.partner_id AND m3.receiver_id=?))
        AND (m3.sender_id=? OR m3.is_request=0 OR m3.request_accepted=1)
      ORDER BY m3.created_at DESC, m3.id DESC
      LIMIT 1
    )
    ORDER BY lm.created_at DESC, lm.id DESC`,
    [
      req.user.id,
      req.user.id, req.user.id, req.user.id, req.user.id,
      req.user.id, req.user.id, req.user.id
    ]
  );
  res.json({ conversations: convos });
});

// GET /api/messages/requests — message requests (non-friend messages)
router.get('/requests', authMiddleware, async (req, res) => {
  await getDb();
  const requests = dbAll(`
    SELECT
      m.sender_id AS partner_id,
      u.username AS partner_name,
      m.text AS last_message, m.created_at AS last_at,
      COUNT(*) AS msg_count
    FROM messages m
    JOIN users u ON u.id=m.sender_id
    WHERE m.receiver_id=? AND m.is_request=1 AND m.request_accepted=0
    GROUP BY m.sender_id ORDER BY last_at DESC`,
    [req.user.id]
  );
  res.json({ requests });
});

// POST /api/messages/requests/:senderId/accept
router.post('/requests/:senderId/accept', authMiddleware, async (req, res) => {
  await getDb();
  const senderId = parseInt(req.params.senderId);
  dbRun('UPDATE messages SET request_accepted=1 WHERE sender_id=? AND receiver_id=? AND is_request=1', [senderId, req.user.id]);
  res.json({ success: true });
});

// POST /api/messages/requests/:senderId/decline
router.post('/requests/:senderId/decline', authMiddleware, async (req, res) => {
  await getDb();
  const senderId = parseInt(req.params.senderId);
  dbRun('DELETE FROM messages WHERE sender_id=? AND receiver_id=? AND is_request=1 AND request_accepted=0', [senderId, req.user.id]);
  res.json({ success: true });
});

// GET /api/messages/:userId — full thread
router.get('/:userId', authMiddleware, async (req, res) => {
  await getDb();
  const otherId = parseInt(req.params.userId);
  const msgs = dbAll(`
    SELECT m.*, u.username AS sender_name
    FROM messages m JOIN users u ON u.id=m.sender_id
    WHERE (m.sender_id=? AND m.receiver_id=?) OR (m.sender_id=? AND m.receiver_id=?)
    ORDER BY m.created_at ASC LIMIT 100`,
    [req.user.id, otherId, otherId, req.user.id]
  );
  dbRun('UPDATE messages SET read=1 WHERE receiver_id=? AND sender_id=?', [req.user.id, otherId]);
  res.json({ messages: msgs });
});

// POST /api/messages/:userId — send message
router.post('/:userId', authMiddleware, async (req, res) => {
  await getDb();
  const receiverId = parseInt(req.params.userId);
  if (isNaN(receiverId)) return res.status(400).json({ error: 'Invalid user' });
  const text = String(req.body.text || '').trim().slice(0, MAX_MSG);
  const type = ['text','note'].includes(req.body.type) ? req.body.type : 'text';
  if (!text) return res.status(400).json({ error: 'Message text required' });
  // Check friendship
  const friends = areFriends(req.user.id, receiverId);
  const isRequest = friends ? 0 : 1;
  // If already accepted request, not a request anymore
  const existingAccepted = dbGet('SELECT id FROM messages WHERE sender_id=? AND receiver_id=? AND is_request=1 AND request_accepted=1', [req.user.id, receiverId]);
  const finalIsRequest = (isRequest && !existingAccepted) ? 1 : 0;
  const info = dbRun('INSERT INTO messages (sender_id,receiver_id,text,type,is_request,read) VALUES (?,?,?,?,?,0)',
    [req.user.id, receiverId, text, type, finalIsRequest]);
  // Update activity
  dbRun('INSERT OR REPLACE INTO user_activity (user_id, last_seen) VALUES (?,CURRENT_TIMESTAMP)', [req.user.id]);
  if (!finalIsRequest) {
    dbRun('INSERT INTO notifications (user_id,type,actor_id,text) VALUES (?,?,?,?)',
      [receiverId, 'message', req.user.id, text.slice(0,60)]);
  } else {
    dbRun('INSERT INTO notifications (user_id,type,actor_id,text) VALUES (?,?,?,?)',
      [receiverId, 'msg_request', req.user.id, text.slice(0,60)]);
  }
  const msg = dbGet('SELECT * FROM messages WHERE id=?', [info.lastInsertRowid]);

  // Realtime events for both participants
  const sender = dbGet('SELECT id,username,avatar_url FROM users WHERE id=?', [req.user.id]) || {};
  pushToUser(receiverId, 'new_message', {
    sender_id: req.user.id,
    receiver_id: receiverId,
    text,
    created_at: msg?.created_at || new Date().toISOString(),
    sender_name: sender.username || '',
    sender_avatar_url: sender.avatar_url || ''
  });
  emitConversationUpdate(receiverId, req.user.id, text);
  emitConversationUpdate(req.user.id, receiverId, text);

  res.status(201).json({ message: msg, is_request: finalIsRequest });
});

// POST /api/messages/:userId/typing — typing indicator relay
router.post('/:userId/typing', authMiddleware, async (req, res) => {
  await getDb();
  const receiverId = parseInt(req.params.userId);
  if (isNaN(receiverId)) return res.status(400).json({ error: 'Invalid user' });
  const isTyping = !!req.body?.is_typing;
  const sender = dbGet('SELECT id,username,avatar_url FROM users WHERE id=?', [req.user.id]) || {};
  pushToUser(receiverId, 'typing', {
    from_user_id: req.user.id,
    from_username: sender.username || '',
    from_avatar_url: sender.avatar_url || '',
    is_typing: isTyping,
    ts: Date.now()
  });
  res.json({ ok: true });
});

module.exports = router;
