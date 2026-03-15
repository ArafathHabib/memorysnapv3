const express = require('express');
const { getDb, dbRun, dbGet, dbAll } = require('../db');
const { authMiddleware } = require('../middleware/auth');
const router = express.Router();
const MAX_MSG = 1000;

// Helper: check if two users are mutual friends
function areFriends(userA, userB) {
  const a = dbGet("SELECT id FROM follows WHERE follower_id=? AND following_id=? AND status='accepted'", [userA, userB]);
  const b = dbGet("SELECT id FROM follows WHERE follower_id=? AND following_id=? AND status='accepted'", [userB, userA]);
  return !!(a && b);
}

// GET /api/messages/conversations
router.get('/conversations', authMiddleware, async (req, res) => {
  await getDb();
  // Normal conversations (accepted messages)
  const convos = dbAll(`
    SELECT
      CASE WHEN m.sender_id=? THEN m.receiver_id ELSE m.sender_id END AS partner_id,
      u.username AS partner_name,
      m.text AS last_message, m.created_at AS last_at,
      SUM(CASE WHEN m.receiver_id=? AND m.read=0 AND (m.is_request=0 OR m.request_accepted=1) THEN 1 ELSE 0 END) AS unread
    FROM messages m
    JOIN users u ON u.id = CASE WHEN m.sender_id=? THEN m.receiver_id ELSE m.sender_id END
    WHERE (m.sender_id=? OR m.receiver_id=?) AND (m.sender_id=? OR m.is_request=0 OR m.request_accepted=1)
    GROUP BY partner_id ORDER BY last_at DESC`,
    [req.user.id, req.user.id, req.user.id, req.user.id, req.user.id, req.user.id]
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
  res.status(201).json({ message: msg, is_request: finalIsRequest });
});

module.exports = router;
