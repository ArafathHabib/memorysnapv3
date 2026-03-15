const express = require('express');
const { getDb, dbRun, dbGet, dbAll } = require('../db');
const { authMiddleware } = require('../middleware/auth');
const router = express.Router();

// GET /api/buddies  — list my snap buddies + their today snap
router.get('/', authMiddleware, async (req, res) => {
  await getDb();
  const today = new Date().toISOString().slice(0, 10);
  const buddies = dbAll(`
    SELECT
      sb.*,
      CASE WHEN sb.user_a=? THEN sb.user_b ELSE sb.user_a END AS partner_id,
      u.username AS partner_name, u.avatar_url AS partner_avatar,
      (SELECT current FROM streaks WHERE user_id=u.id) AS partner_streak,
      (SELECT image_url FROM snaps WHERE user_id=u.id AND snap_date=? ORDER BY id DESC LIMIT 1) AS partner_today_snap,
      (SELECT image_url FROM snaps WHERE user_id=? AND snap_date=? ORDER BY id DESC LIMIT 1) AS my_today_snap,
      CASE WHEN sb.user_a=? THEN sb.snap_a_date ELSE sb.snap_b_date END AS my_snap_date,
      CASE WHEN sb.user_a=? THEN sb.snap_b_date ELSE sb.snap_a_date END AS their_snap_date
    FROM snap_buddies sb
    JOIN users u ON u.id = CASE WHEN sb.user_a=? THEN sb.user_b ELSE sb.user_a END
    WHERE sb.user_a=? OR sb.user_b=?`,
    [req.user.id, today, req.user.id, today, req.user.id, req.user.id, req.user.id, req.user.id, req.user.id]
  );
  res.json({ buddies });
});

// POST /api/buddies/:userId  — add snap buddy
router.post('/:userId', authMiddleware, async (req, res) => {
  await getDb();
  const otherId = parseInt(req.params.userId);
  if (otherId === req.user.id) return res.status(400).json({ error: "Can't buddy yourself" });
  const [a, b] = [Math.min(req.user.id, otherId), Math.max(req.user.id, otherId)];
  const existing = dbGet('SELECT * FROM snap_buddies WHERE user_a=? AND user_b=?', [a, b]);
  if (existing) return res.status(409).json({ error: 'Already snap buddies' });
  dbRun('INSERT INTO snap_buddies (user_a, user_b) VALUES (?,?)', [a, b]);
  dbRun('INSERT INTO notifications (user_id, type, actor_id) VALUES (?,?,?)', [otherId, 'buddy_request', req.user.id]);
  res.status(201).json({ success: true });
});

// DELETE /api/buddies/:userId  — remove snap buddy
router.delete('/:userId', authMiddleware, async (req, res) => {
  await getDb();
  const otherId = parseInt(req.params.userId);
  const [a, b] = [Math.min(req.user.id, otherId), Math.max(req.user.id, otherId)];
  dbRun('DELETE FROM snap_buddies WHERE user_a=? AND user_b=?', [a, b]);
  res.json({ success: true });
});

// POST /api/buddies/:userId/update-snap — mark today snap shared with buddy
router.post('/:userId/update-snap', authMiddleware, async (req, res) => {
  await getDb();
  const otherId = parseInt(req.params.userId);
  const today   = new Date().toISOString().slice(0, 10);
  const [a, b]  = [Math.min(req.user.id, otherId), Math.max(req.user.id, otherId)];
  const buddy   = dbGet('SELECT * FROM snap_buddies WHERE user_a=? AND user_b=?', [a, b]);
  if (!buddy) return res.status(404).json({ error: 'Buddy relationship not found' });

  const isA     = req.user.id === a;
  const myField = isA ? 'snap_a_date' : 'snap_b_date';
  dbRun(`UPDATE snap_buddies SET ${myField}=? WHERE user_a=? AND user_b=?`, [today, a, b]);

  // Update buddy streak if both snapped today
  const updated   = dbGet('SELECT * FROM snap_buddies WHERE user_a=? AND user_b=?', [a, b]);
  const bothSnapped = updated.snap_a_date === today && updated.snap_b_date === today;
  if (bothSnapped) {
    dbRun('UPDATE snap_buddies SET streak=streak+1 WHERE user_a=? AND user_b=?', [a, b]);
    dbRun('INSERT INTO notifications (user_id, type, actor_id, text) VALUES (?,?,?,?)',
      [otherId, 'buddy_snap', req.user.id, 'Both snapped today! Streak continues!']);
  }
  res.json({ success: true, bothSnapped });
});

module.exports = router;
