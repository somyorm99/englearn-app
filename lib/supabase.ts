import { createClient, SupabaseClient } from '@supabase/supabase-js'

// Lazy singletons — only instantiated at request time, not during build
let _supabase: SupabaseClient | null = null
let _supabaseAdmin: SupabaseClient | null = null

// Browser/public client (anon key — respects RLS)
export function getSupabase(): SupabaseClient {
  if (!_supabase) {
    _supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  }
  return _supabase
}

// Server/Admin client (service role — bypasses RLS, server-side only)
export function getSupabaseAdmin(): SupabaseClient {
  if (!_supabaseAdmin) {
    _supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )
  }
  return _supabaseAdmin
}

// Named export alias for convenience
export const supabaseAdmin = { get: getSupabaseAdmin }


// ─────────────────────────────────────
// Types
// ─────────────────────────────────────
export type Plan = 'free' | 'pro' | 'max'

export interface UserRow {
  id: string
  email: string
  plan: Plan
  usage_today: number
  usage_reset_at: string
  plan_expires_at: string | null
  omise_customer_id: string | null
  created_at: string
}

export interface VocabRow {
  id: string
  user_id: string
  word_en: string
  word_th: string
  reading_th: string | null
  ipa: string | null
  word_type: string | null
  frequency: number
  example: string | null
  example_th: string | null
  example_reading_th: string | null
  related_words: string[] | null
  saved_at: string
}

export interface TranslationRow {
  id: string
  user_id: string
  input_text: string
  output_json: TranslationResult
  created_at: string
}

// ─────────────────────────────────────
// Claude Output Shape
// ─────────────────────────────────────
export interface VocabItem {
  word: string
  word_th: string
  reading_th: string
  ipa: string
  word_type: string
  frequency: number
  example: string
  example_th: string
  example_reading_th: string
  related_words: string[]
}

export interface ConjunctionItem {
  word: string          // e.g. "also"
  meaning_th: string    // e.g. "นอกจากนี้, ด้วยเช่นกัน"
  why_used: string      // อธิบายว่าทำไมถึงใช้ตัวนี้
  when_to_use: string   // ใช้เมื่อไหร่
  alternatives: { word: string; difference: string }[]  // คำเชื่อมอื่นที่ใช้แทนได้ + ความต่าง
}

export interface TranslationResult {
  original_en: string
  translation: string
  reading_th: string
  grammar_structure: {
    subject: { en: string; th: string }
    verb: { en: string; th: string }
    object: { en: string; th: string }
  }
  why_this_grammar: string
  vocab: VocabItem[]
  conjunctions?: ConjunctionItem[]
  use_cases: string[]
  extension_sentences: { en: string; th: string }[]
}
