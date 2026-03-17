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
    active INTEGER DEFAULT 1,
    last_checked TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_facts_topic ON verified_facts(topic);
  CREATE INDEX IF NOT EXISTS idx_facts_active ON verified_facts(active);

  -- Fact Checks: Überprüfung spezifischer Behauptungen
  CREATE TABLE IF NOT EXISTS fact_checks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    claim TEXT NOT NULL,
    claim_source TEXT,
    claim_date TEXT,
    verdict TEXT NOT NULL CHECK(verdict IN ('richtig', 'falsch', 'teilweise-richtig', 'unbelegt', 'veraltet')),
    explanation TEXT NOT NULL,
    context TEXT,
    sources TEXT,
    confidence INTEGER DEFAULT 100 CHECK(confidence >= 0 AND confidence <= 100),
    related_article_id INTEGER REFERENCES articles(id),
    related_fact_id INTEGER REFERENCES verified_facts(id),
    status TEXT DEFAULT 'review' CHECK(status IN ('detected', 'review', 'verified', 'published', 'archived')),
    reviewer_notes TEXT,
    published_at TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_fact_checks_status ON fact_checks(status);
  CREATE INDEX IF NOT EXISTS idx_fact_checks_verdict ON fact_checks(verdict);
  CREATE INDEX IF NOT EXISTS idx_fact_checks_article ON fact_checks(related_article_id);
  CREATE INDEX IF NOT EXISTS idx_fact_checks_published ON fact_checks(published_at DESC);

  -- Claims: Automatisch erkannte Behauptungen
  CREATE TABLE IF NOT EXISTS claims (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL,
    context TEXT,
    source_article_id INTEGER REFERENCES articles(id),
    source_type TEXT DEFAULT 'wn_article' CHECK(source_type IN ('wn_article', 'party_post', 'user_submission', 'sessionnet')),
    claim_type TEXT CHECK(claim_type IN ('number', 'fact', 'opinion', 'prediction', 'quote')),
    keywords TEXT,
    status TEXT DEFAULT 'detected' CHECK(status IN ('detected', 'assigned', 'fact_checked', 'dismissed')),
    assigned_fact_check_id INTEGER REFERENCES fact_checks(id),
    priority INTEGER DEFAULT 3 CHECK(priority >= 1 AND priority <= 5),
    detected_at TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_claims_status ON claims(status);
  CREATE INDEX IF NOT EXISTS idx_claims_priority ON claims(priority DESC);
  CREATE INDEX IF NOT EXISTS idx_claims_article ON claims(source_article_id);

  -- Fact Timeline: Chronologische Entwicklung von Fakten
  CREATE TABLE IF NOT EXISTS fact_timeline (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fact_id INTEGER REFERENCES verified_facts(id),
    date TEXT NOT NULL,
    event TEXT NOT NULL,
    value TEXT,
    source TEXT,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_timeline_fact ON fact_timeline(fact_id);
  CREATE INDEX IF NOT EXISTS idx_timeline_date ON fact_timeline(date DESC);

  -- Contradictions: Erkannte Widersprüche
  CREATE TABLE IF NOT EXISTS contradictions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    claim1_id INTEGER REFERENCES claims(id),
    claim2_id INTEGER REFERENCES claims(id),
    fact_check_id INTEGER REFERENCES fact_checks(id),
    description TEXT NOT NULL,
    severity TEXT DEFAULT 'medium' CHECK(severity IN ('low', 'medium', 'high', 'critical')),
    resolved INTEGER DEFAULT 0,
    resolution_notes TEXT,
    detected_at TEXT DEFAULT (datetime('now')),
    resolved_at TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_contradictions_resolved ON contradictions(resolved);
  CREATE INDEX IF NOT EXISTS idx_contradictions_severity ON contradictions(severity);

  -- User Submissions: Öffentliche Faktencheck-Anfragen
  CREATE TABLE IF NOT EXISTS fact_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    claim TEXT NOT NULL,
    source_url TEXT,
    submitter_email TEXT,
    submitter_name TEXT,
    context TEXT,
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'in_progress', 'completed', 'rejected')),
    assigned_fact_check_id INTEGER REFERENCES fact_checks(id),
    rejection_reason TEXT,
    submitted_at TEXT DEFAULT (datetime('now')),
    processed_at TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_submissions_status ON fact_submissions(status);
  CREATE INDEX IF NOT EXISTS idx_submissions_date ON fact_submissions(submitted_at DESC);

  -- Source Research: Automatische Quellen-Recherche
  CREATE TABLE IF NOT EXISTS source_research (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id INTEGER REFERENCES claims(id),
    fact_check_id INTEGER REFERENCES fact_checks(id),
    source_type TEXT NOT NULL CHECK(source_type IN ('sessionnet', 'gemeinde_website', 'open_data', 'legal_text', 'news_archive', 'manual')),
    url TEXT,
    title TEXT,
    content TEXT,
    relevance_score INTEGER CHECK(relevance_score >= 0 AND relevance_score <= 100),
    extracted_data TEXT,
    fetched_at TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_research_claim ON source_research(claim_id);
  CREATE INDEX IF NOT EXISTS idx_research_fact_check ON source_research(fact_check_id);
  CREATE INDEX IF NOT EXISTS idx_research_relevance ON source_research(relevance_score DESC);

  -- Persons: Tracking von Akteuren und Personen
  CREATE TABLE IF NOT EXISTS persons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    role TEXT,
    party TEXT,
    organization TEXT,
    first_mentioned TEXT NOT NULL,
    last_mentioned TEXT NOT NULL,
    mention_count INTEGER DEFAULT 1,
    topics TEXT,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_persons_name ON persons(name);
  CREATE INDEX IF NOT EXISTS idx_persons_role ON persons(role);
  CREATE INDEX IF NOT EXISTS idx_persons_party ON persons(party);
  CREATE INDEX IF NOT EXISTS idx_persons_organization ON persons(organization);

  -- Person Mentions: Erwähnungen von Personen in Content
  CREATE TABLE IF NOT EXISTS person_mentions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    person_id INTEGER NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
    article_id INTEGER REFERENCES articles(id) ON DELETE CASCADE,
    claim_id INTEGER REFERENCES claims(id) ON DELETE CASCADE,
    fact_check_id INTEGER REFERENCES fact_checks(id) ON DELETE CASCADE,
    context TEXT,
    quote TEXT,
    mention_type TEXT NOT NULL CHECK(mention_type IN ('statement', 'quote', 'subject', 'author', 'source')),
    mentioned_at TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_mentions_person ON person_mentions(person_id);
  CREATE INDEX IF NOT EXISTS idx_mentions_article ON person_mentions(article_id);
  CREATE INDEX IF NOT EXISTS idx_mentions_claim ON person_mentions(claim_id);
  CREATE INDEX IF NOT EXISTS idx_mentions_fact_check ON person_mentions(fact_check_id);
  CREATE INDEX IF NOT EXISTS idx_mentions_type ON person_mentions(mention_type);
  CREATE INDEX IF NOT EXISTS idx_mentions_date ON person_mentions(mentioned_at DESC);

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
