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
