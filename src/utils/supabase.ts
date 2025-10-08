import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables!')
  console.error('Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file')
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '')

// Database types
export interface UserProfile {
  id: string
  email: string
  name: string
  date_of_birth: string
  age: number
  created_at: string
  is_admin: boolean
  is_banned: boolean
  flagged_for_review: boolean
  flag_reason?: string
  last_active?: string
}

export interface ConversationLog {
  id: string
  user_id: string
  conversation_id: string
  messages: any[]
  significance_score?: number
  flagged_for_training: boolean
  created_at: string
  updated_at: string
}
