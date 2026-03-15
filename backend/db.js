const initSqlJs = require('sql.js');
const path = require('path');
const fs   = require('fs');

const DB_PATH = process.env.DATABASE_PATH
  ? path.resolve(process.env.DATABASE_PATH)
  : path.join(__dirname, '..', 'database', 'memorysnap.db');
const DB_DIR  = path.dirname(DB_PATH);
if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

let _db = null;
let _saveTimer = null;

async function getDb() {
  if (_db) return _db;
  const SQL = await initSqlJs();
  _db = fs.existsSync(DB_PATH)
    ? new SQL.Database(fs.readFileSync(DB_PATH))
    : new SQL.Database();
  _db.run('PRAGMA foreign_keys = ON;');
  _createTables();
  _migrateAllColumns();
  _save();
  return _db;
}

function _createTables() {
  _db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      full_name TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      profile_note TEXT DEFAULT '',
      location TEXT DEFAULT '',
      website TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      profile_lock TEXT DEFAULT 'public',
      theme TEXT DEFAULT 'dark',
      google_id TEXT DEFAULT NULL,
      reset_token TEXT DEFAULT NULL,
      reset_token_expires INTEGER DEFAULT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS snaps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      image_url TEXT NOT NULL,
      caption TEXT DEFAULT '',
      mood TEXT DEFAULT '',
      privacy TEXT DEFAULT 'friends',
      expiry TEXT DEFAULT 'never',
      snap_date TEXT NOT NULL,
      is_direct INTEGER DEFAULT 0,
      recipient_id INTEGER DEFAULT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      snap_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      UNIQUE(snap_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      snap_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      text TEXT NOT NULL,
      parent_id INTEGER DEFAULT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS comment_likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      comment_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      UNIQUE(comment_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS follows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      follower_id INTEGER NOT NULL,
      following_id INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(follower_id, following_id)
    );
    CREATE TABLE IF NOT EXISTS streaks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      current INTEGER DEFAULT 0,
      longest INTEGER DEFAULT 0,
      last_snap_date TEXT DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender_id INTEGER NOT NULL,
      receiver_id INTEGER NOT NULL,
      text TEXT NOT NULL,
      type TEXT DEFAULT 'text',
      is_request INTEGER DEFAULT 0,
      request_accepted INTEGER DEFAULT 0,
      read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS snap_buddies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_a INTEGER NOT NULL,
      user_b INTEGER NOT NULL,
      snap_a_date TEXT DEFAULT '',
      snap_b_date TEXT DEFAULT '',
      streak INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_a, user_b)
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      actor_id INTEGER,
      snap_id INTEGER,
      text TEXT DEFAULT '',
      read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS profile_loves (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      UNIQUE(profile_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS profile_views (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL,
      viewer_id INTEGER NOT NULL,
      viewed_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS blocked_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      blocker_id INTEGER NOT NULL,
      blocked_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(blocker_id, blocked_id)
    );
    CREATE TABLE IF NOT EXISTS user_activity (
      user_id INTEGER PRIMARY KEY,
      last_seen DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

function _getColumns(table) {
  try {
    const res = _db.exec(`PRAGMA table_info(${table})`);
    return res[0]?.values.map(r => r[1]) || [];
  } catch { return []; }
}
function _addCol(table, col, def) {
  if (!_getColumns(table).includes(col)) {
    try { _db.run(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`); } catch(e) {}
  }
}
function _migrateAllColumns() {
  _addCol('users', 'profile_lock',        "TEXT DEFAULT 'public'");
  _addCol('users', 'google_id',           'TEXT DEFAULT NULL');
  _addCol('users', 'reset_token',         'TEXT DEFAULT NULL');
  _addCol('users', 'reset_token_expires', 'INTEGER DEFAULT NULL');
  _addCol('users', 'full_name',           "TEXT DEFAULT ''");
  _addCol('users', 'profile_note',        "TEXT DEFAULT ''");
  _addCol('users', 'location',            "TEXT DEFAULT ''");
  _addCol('users', 'website',             "TEXT DEFAULT ''");
  _addCol('users', 'theme',               "TEXT DEFAULT 'dark'");
  _addCol('follows', 'status',     "TEXT DEFAULT 'pending'");
  _addCol('follows', 'created_at', 'DATETIME DEFAULT CURRENT_TIMESTAMP');
  _addCol('snaps', 'expiry',       "TEXT DEFAULT 'never'");
  _addCol('snaps', 'is_direct',    'INTEGER DEFAULT 0');
  _addCol('snaps', 'recipient_id', 'INTEGER DEFAULT NULL');
  _addCol('messages', 'type',             "TEXT DEFAULT 'text'");
  _addCol('messages', 'is_request',       'INTEGER DEFAULT 0');
  _addCol('messages', 'request_accepted', 'INTEGER DEFAULT 0');
  // ensure new tables exist even on old DBs
  try { _db.run('CREATE TABLE IF NOT EXISTS blocked_users (id INTEGER PRIMARY KEY AUTOINCREMENT, blocker_id INTEGER NOT NULL, blocked_id INTEGER NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, UNIQUE(blocker_id,blocked_id))'); } catch{}
  try { _db.run('CREATE TABLE IF NOT EXISTS user_activity (user_id INTEGER PRIMARY KEY, last_seen DATETIME DEFAULT CURRENT_TIMESTAMP)'); } catch{}
  try { _db.run('CREATE TABLE IF NOT EXISTS comment_likes (id INTEGER PRIMARY KEY AUTOINCREMENT, comment_id INTEGER NOT NULL, user_id INTEGER NOT NULL, UNIQUE(comment_id,user_id))'); } catch{}
  _addCol('comments', 'parent_id', 'INTEGER DEFAULT NULL');
}

function _save() {
  if (!_db) return;
  if (_saveTimer) clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => {
    try { fs.writeFileSync(DB_PATH, Buffer.from(_db.export())); }
    catch (e) { console.error('DB save error:', e.message); }
    _saveTimer = null;
  }, 500);
}

function _saveNow() {
  if (!_db) return;
  if (_saveTimer) { clearTimeout(_saveTimer); _saveTimer = null; }
  try { fs.writeFileSync(DB_PATH, Buffer.from(_db.export())); }
  catch (e) { console.error('DB save error:', e.message); }
}

process.on('exit',    () => _saveNow());
process.on('SIGINT',  () => { _saveNow(); process.exit(0); });
process.on('SIGTERM', () => { _saveNow(); process.exit(0); });

function dbRun(sql, params = []) {
  if (!_db) throw new Error('DB not initialized');
  _db.run(sql, params);
  _save();
  const res = _db.exec('SELECT last_insert_rowid() as id');
  return { lastInsertRowid: res[0]?.values[0][0] ?? 0 };
}
function dbGet(sql, params = []) {
  if (!_db) throw new Error('DB not initialized');
  const res = _db.exec(sql, params);
  if (!res.length || !res[0].values.length) return undefined;
  const cols = res[0].columns;
  return _normalizeRow(Object.fromEntries(cols.map((c, i) => [c, res[0].values[0][i]])));
}
function dbAll(sql, params = []) {
  if (!_db) throw new Error('DB not initialized');
  const res = _db.exec(sql, params);
  if (!res.length) return [];
  const cols = res[0].columns;
  return res[0].values.map(row => _normalizeRow(Object.fromEntries(cols.map((c, i) => [c, row[i]]))));
}



// ── UTC TIMESTAMP NORMALIZER ──
// SQLite CURRENT_TIMESTAMP = "YYYY-MM-DD HH:MM:SS" (no TZ) = UTC value.
// We must append 'Z' before sending to client so JS parses correctly.
const _DATETIME_KEYS = new Set(['created_at','updated_at','last_seen','viewed_at','reset_token_expires','last_at']);
function _normalizeRow(row) {
  if (!row || typeof row !== 'object') return row;
  for (const key of Object.keys(row)) {
    const val = row[key];
    if (typeof val === 'string' && _DATETIME_KEYS.has(key)) {
      // "2026-03-16 12:30:00" → "2026-03-16T12:30:00Z"
      if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(val)) {
        row[key] = val.replace(' ', 'T') + 'Z';
      }
    }
  }
  return row;
}

module.exports = { getDb, dbRun, dbGet, dbAll, save: _save, saveNow: _saveNow };
