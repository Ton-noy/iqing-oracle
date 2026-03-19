const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'oracle.db');
const db = new sqlite3.Database(dbPath);

// 初始化数据库表
function initDatabase() {
  db.serialize(() => {
    // 用户表
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      daily_readings INTEGER DEFAULT 0,
      last_reading_date DATE,
      is_premium BOOLEAN DEFAULT 0
    )`);

    // 占卜历史记录表
    db.run(`CREATE TABLE IF NOT EXISTS readings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      question TEXT NOT NULL,
      hexagram_index INTEGER NOT NULL,
      hexagram_name TEXT NOT NULL,
      hexagram_title TEXT NOT NULL,
      interpretation TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )`);

    // 会话表（可选，用于会话管理）
    db.run(`CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER,
      data TEXT,
      expires_at DATETIME,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )`);

    console.log('Database initialized successfully');
  });
}

initDatabase();

module.exports = db;
