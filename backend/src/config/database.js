const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../data/project_manager.db');

// 确保目录存在
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(DB_PATH);

// 启用 WAL 模式提升并发性能
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// 转换 PostgreSQL 风格参数 ($1, $2) 为 SQLite 风格 (?)
// PostgreSQL: $1, $2 引用按位置的参数，$1可多次出现，值相同
// SQLite: 每个 ? 都是独立参数
function convertParams(sql, params) {
  if (!params || params.length === 0) {
    return { sql: sql.replace(/\$\d+/g, ''), params: [] };
  }
  const expandedParams = [];
  const converted = sql.replace(/\$(\d+)/g, (match, idx) => {
    const n = parseInt(idx, 10);
    expandedParams.push(params[n - 1]); // $1 → params[0]
    return '?';
  });
  return { sql: converted, params: expandedParams };
}

// 兼容原有 query 接口
async function query(text, params) {
  let convertedSql = '';
  let args = [];
  try {
    const result = convertParams(text, params);
    convertedSql = result.sql;
    args = result.params;
    const stmt = db.prepare(convertedSql);

    if (convertedSql.trim().toUpperCase().startsWith('SELECT') ||
        convertedSql.trim().toUpperCase().startsWith('WITH') ||
        convertedSql.trim().toUpperCase().startsWith('RETURNING') ||
        convertedSql.toUpperCase().includes('RETURNING')) {
      const rows = stmt.all(...args);
      return { rows };
    } else if (convertedSql.trim().toUpperCase().startsWith('INSERT')) {
      const info = stmt.run(...args);
      return { rows: [{ id: info.lastInsertRowid.toString() }] };
    } else {
      const info = stmt.run(...args);
      return { rows: [{ id: info.lastInsertRowid?.toString() }] };
    }
  } catch (err) {
    console.error('SQL Error:', err.message, '\n  SQL:', convertedSql, '\n  Params:', args);
    throw err;
  }
}

// 同步执行（用于迁移）
function exec(sql) {
  db.exec(sql);
}

// 初始化数据库表
function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      avatar_url TEXT,
      role TEXT DEFAULT 'member',
      status TEXT DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'planning',
      priority TEXT DEFAULT 'medium',
      start_date TEXT,
      end_date TEXT,
      progress REAL DEFAULT 0,
      created_by TEXT REFERENCES users(id),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS project_members (
      id TEXT PRIMARY KEY,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
      role TEXT DEFAULT 'member',
      joined_at TEXT DEFAULT (datetime('now')),
      UNIQUE(project_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      parent_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'todo',
      priority TEXT DEFAULT 'medium',
      assignee_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      creator_id TEXT REFERENCES users(id),
      start_date TEXT,
      due_date TEXT,
      estimated_hours REAL,
      actual_hours REAL,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS daily_reports (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
      report_date TEXT NOT NULL,
      content TEXT NOT NULL,
      completed_tasks TEXT,
      pending_tasks TEXT,
      issues TEXT,
      plan_for_tomorrow TEXT,
      mood TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(user_id, report_date)
    );

    CREATE TABLE IF NOT EXISTS weekly_reports (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      week_start TEXT NOT NULL,
      week_end TEXT NOT NULL,
      summary TEXT NOT NULL,
      achievements TEXT,
      challenges TEXT,
      next_week_plan TEXT,
      metrics TEXT DEFAULT '{}',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS meetings (
      id TEXT PRIMARY KEY,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      date TEXT NOT NULL,
      duration INTEGER DEFAULT 60,
      location TEXT,
      agenda TEXT,
      notes TEXT,
      summary TEXT,
      status TEXT DEFAULT 'scheduled',
      recording_url TEXT,
      created_by TEXT REFERENCES users(id),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS meeting_attendees (
      id TEXT PRIMARY KEY,
      meeting_id TEXT REFERENCES meetings(id) ON DELETE CASCADE,
      user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
      attended INTEGER DEFAULT 0,
      UNIQUE(meeting_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
      uploader_id TEXT REFERENCES users(id),
      original_name TEXT NOT NULL,
      stored_name TEXT NOT NULL,
      mime_type TEXT,
      size_bytes INTEGER,
      file_type TEXT DEFAULT 'other',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT,
      related_id TEXT,
      related_type TEXT,
      is_read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks(assignee_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    CREATE INDEX IF NOT EXISTS idx_daily_reports_user ON daily_reports(user_id, report_date);
    CREATE INDEX IF NOT EXISTS idx_weekly_reports_user ON weekly_reports(user_id, week_start);
    CREATE INDEX IF NOT EXISTS idx_meetings_project ON meetings(project_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
    CREATE INDEX IF NOT EXISTS idx_project_members_user ON project_members(user_id);
    CREATE INDEX IF NOT EXISTS idx_files_project ON files(project_id);
  `);
}

// 初始化
initDatabase();

module.exports = { query, exec, db };
