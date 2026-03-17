/**
 * Shared TypeScript types for the entire application
 */

// Article Types
export type ArticleStatus = 'draft' | 'review' | 'published' | 'archived'
export type ArticleCategory = 'politik' | 'wirtschaft' | 'sport' | 'kultur' | 'lokales' | 'faktencheck'

export interface Article {
  id: number
  slug: string
  title: string
  content: string
  summary?: string
  category: ArticleCategory
  status: ArticleStatus
  sources?: string
  ai_model?: string
  ai_prompt?: string
  fact_check?: string
  published_at?: string
  created_at: string
  updated_at: string
}

export interface ArticleInput {
  slug: string
  title: string
  content: string
  summary?: string
  category: ArticleCategory
  status?: ArticleStatus
  sources?: string
  ai_model?: string
  ai_prompt?: string
  fact_check?: string
}

// Source Types
export type SourceType = 'rss' | 'website' | 'sessionnet' | 'party' | 'wn_epaper'

export interface Source {
  id: number
  name: string
  type: SourceType
  url: string
  check_interval?: number
  last_hash?: string
  config?: string
  active: boolean
}

export interface SourceData {
  id: number
  source: string
  external_id?: string
  raw_data: string
  processed: boolean
  article_id?: number
  fetched_at: string
}

// Newsletter Types
export interface Subscriber {
  id: number
  email: string
  name?: string
  confirmed: boolean
  confirm_token?: string
  unsubscribe_token: string
  subscribed_at: string
  unsubscribed_at?: string
}

export interface Newsletter {
  id: number
  subject: string
  content: string
  article_ids?: string
  sent_at?: string
  recipient_count?: number
}

// Fact Types
export interface VerifiedFact {
  id?: number
  topic: string
  keywords: string[]
  fact: string
  source: string
  verified_date: string
  active?: boolean
  last_checked?: string
}

export type FactCheckVerdict = 'richtig' | 'falsch' | 'teilweise-richtig' | 'unbelegt' | 'veraltet'
export type FactCheckStatus = 'detected' | 'review' | 'verified' | 'published' | 'archived'

export interface FactCheck {
  id?: number
  claim: string
  claim_source?: string
  claim_date?: string
  verdict: FactCheckVerdict
  explanation: string
  context?: string
  sources?: string // JSON
  confidence?: number
  related_article_id?: number
  related_fact_id?: number
  status: FactCheckStatus
  reviewer_notes?: string
  published_at?: string
  created_at?: string
  updated_at?: string
}

export type ClaimType = 'number' | 'fact' | 'opinion' | 'prediction' | 'quote'
export type ClaimStatus = 'detected' | 'assigned' | 'fact_checked' | 'dismissed'
export type SourceType = 'wn_article' | 'party_post' | 'user_submission' | 'sessionnet'

export interface Claim {
  id?: number
  text: string
  context?: string
  source_article_id?: number
  source_type: SourceType
  claim_type?: ClaimType
  keywords?: string // JSON
  status: ClaimStatus
  assigned_fact_check_id?: number
  priority: number // 1-5
  detected_at?: string
}

export interface FactTimeline {
  id?: number
  fact_id: number
  date: string
  event: string
  value?: string
  source?: string
  notes?: string
  created_at?: string
}

export type ContradictionSeverity = 'low' | 'medium' | 'high' | 'critical'

export interface Contradiction {
  id?: number
  claim1_id?: number
  claim2_id?: number
  fact_check_id?: number
  description: string
  severity: ContradictionSeverity
  resolved: boolean
  resolution_notes?: string
  detected_at?: string
  resolved_at?: string
}

export type SubmissionStatus = 'pending' | 'approved' | 'in_progress' | 'completed' | 'rejected'

export interface FactSubmission {
  id?: number
  claim: string
  source_url?: string
  submitter_email?: string
  submitter_name?: string
  context?: string
  status: SubmissionStatus
  assigned_fact_check_id?: number
  rejection_reason?: string
  submitted_at?: string
  processed_at?: string
}

export type ResearchSourceType = 'sessionnet' | 'gemeinde_website' | 'open_data' | 'legal_text' | 'news_archive' | 'manual'

export interface SourceResearch {
  id?: number
  claim_id?: number
  fact_check_id?: number
  source_type: ResearchSourceType
  url?: string
  title?: string
  content?: string
  relevance_score?: number
  extracted_data?: string // JSON
  fetched_at?: string
}

// Cron Types
export type CronJobStatus = 'success' | 'error' | 'running'

export interface CronLog {
  id: number
  job: string
  status: CronJobStatus
  details?: string
  ran_at: string
}

// API Response Types
export interface ApiSuccess<T = unknown> {
  success: true
  data?: T
}

export interface ApiError {
  success: false
  error: string
  errors?: Record<string, string>
}

export type ApiResponse<T = unknown> = ApiSuccess<T> | ApiError

// WN E-Paper Types
export interface WNIssue {
  id: string
  date: string
  title: string
  url: string
}

export interface WNArticle {
  title: string
  supertitle?: string
  text: string
  catalog?: string
}

// SessionNet Types
export interface SessionNetMeeting {
  id: string
  committee: string
  date: string
  time?: string
  location?: string
  agenda: SessionNetAgendaItem[]
}

export interface SessionNetAgendaItem {
  number: string
  title: string
  type?: string
  reference?: string
}

// Party News Types
export interface PartyNews {
  party: string
  title: string
  content: string
  date?: string
  url: string
}

// Person Types
export type MentionType = 'statement' | 'quote' | 'subject' | 'author' | 'source'

export interface Person {
  id?: number
  name: string
  role?: string
  party?: string
  organization?: string
  first_mentioned: string
  last_mentioned: string
  mention_count: number
  topics?: string // JSON array of topics
  notes?: string
  created_at?: string
  updated_at?: string
}

export interface PersonMention {
  id?: number
  person_id: number
  article_id?: number
  claim_id?: number
  fact_check_id?: number
  context?: string
  quote?: string
  mention_type: MentionType
  mentioned_at?: string
}

export interface PersonWithMentions extends Person {
  recent_mentions?: PersonMention[]
}
