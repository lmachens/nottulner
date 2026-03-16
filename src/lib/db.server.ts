import { Database } from 'bun:sqlite'
import { validateEnvironment } from './env.server'

// Validate environment variables on startup
validateEnvironment()

const db = new Database('nottulner.db')

db.exec('PRAGMA journal_mode = WAL')
db.exec('PRAGMA foreign_keys = ON')
db.exec('PRAGMA synchronous = NORMAL') // Better performance for WAL mode
db.exec('PRAGMA cache_size = -64000') // 64MB cache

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

  -- Additional indexes for performance
  CREATE INDEX IF NOT EXISTS idx_articles_status ON articles(status);
  CREATE INDEX IF NOT EXISTS idx_articles_category ON articles(category);
  CREATE INDEX IF NOT EXISTS idx_articles_published_at ON articles(published_at DESC);
  CREATE INDEX IF NOT EXISTS idx_articles_slug ON articles(slug);

  CREATE INDEX IF NOT EXISTS idx_source_data_source ON source_data(source);
  CREATE INDEX IF NOT EXISTS idx_source_data_external_id ON source_data(external_id);
  CREATE INDEX IF NOT EXISTS idx_source_data_processed ON source_data(processed);
  CREATE INDEX IF NOT EXISTS idx_source_data_article_id ON source_data(article_id);

  CREATE INDEX IF NOT EXISTS idx_subscribers_confirmed ON subscribers(confirmed);
  CREATE INDEX IF NOT EXISTS idx_subscribers_email ON subscribers(email);

  CREATE INDEX IF NOT EXISTS idx_sources_active ON sources(active);
  CREATE INDEX IF NOT EXISTS idx_sources_type ON sources(type);

  CREATE INDEX IF NOT EXISTS idx_cron_log_job ON cron_log(job);
  CREATE INDEX IF NOT EXISTS idx_cron_log_ran_at ON cron_log(ran_at DESC);
`)

// Schema-Migration: fact_check Spalte
try {
  db.exec(`ALTER TABLE articles ADD COLUMN fact_check TEXT`)
} catch {
  // Spalte existiert bereits
}

export { db }
