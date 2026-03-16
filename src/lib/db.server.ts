import { Database } from 'bun:sqlite'

const db = new Database('nottulner.db')

db.exec('PRAGMA journal_mode = WAL')
db.exec('PRAGMA foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    summary TEXT,
    category TEXT NOT NULL,
    status TEXT DEFAULT 'draft',
    sources TEXT,
    ai_model TEXT,
    ai_prompt TEXT,
    published_at TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS source_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source TEXT NOT NULL,
    external_id TEXT,
    raw_data TEXT NOT NULL,
    processed INTEGER DEFAULT 0,
    article_id INTEGER REFERENCES articles(id),
    fetched_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS subscribers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    confirmed INTEGER DEFAULT 0,
    confirm_token TEXT,
    unsubscribe_token TEXT UNIQUE,
    subscribed_at TEXT DEFAULT (datetime('now')),
    unsubscribed_at TEXT
  );

  CREATE TABLE IF NOT EXISTS newsletters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject TEXT NOT NULL,
    content TEXT NOT NULL,
    article_ids TEXT,
    sent_at TEXT,
    recipient_count INTEGER
  );

  CREATE TABLE IF NOT EXISTS cron_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job TEXT NOT NULL,
    status TEXT,
    details TEXT,
    ran_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    url TEXT NOT NULL,
    check_interval INTEGER,
    last_hash TEXT,
    config TEXT,
    active INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS verified_facts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    topic TEXT NOT NULL,
    keywords TEXT NOT NULL,
    fact TEXT NOT NULL,
    source TEXT NOT NULL,
    verified_date TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    active INTEGER DEFAULT 1
  );

  CREATE INDEX IF NOT EXISTS idx_facts_topic ON verified_facts(topic);
  CREATE INDEX IF NOT EXISTS idx_facts_active ON verified_facts(active);
`)

// Schema-Migration: fact_check Spalte
try {
  db.exec(`ALTER TABLE articles ADD COLUMN fact_check TEXT`)
} catch {
  // Spalte existiert bereits
}

export { db }
