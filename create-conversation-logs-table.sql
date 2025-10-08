-- ============================================
-- CONVERSATION LOGS TABLE CREATION
-- ============================================
-- Run this AFTER creating the profiles table

-- Create conversation logs table
CREATE TABLE public.conversation_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  thread_id TEXT NOT NULL,
  message_content TEXT NOT NULL,
  message_role TEXT NOT NULL CHECK (message_role IN ('user', 'assistant')),
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.conversation_logs ENABLE ROW LEVEL SECURITY;

-- Create policies for conversation_logs table
-- Allow users to read their own conversation logs
CREATE POLICY "Users can read own conversations"
  ON public.conversation_logs
  FOR SELECT
  USING (auth.uid() = user_id);

-- Allow users to insert their own conversation logs
CREATE POLICY "Users can insert own conversations"
  ON public.conversation_logs
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Allow users to delete their own conversation logs
CREATE POLICY "Users can delete own conversations"
  ON public.conversation_logs
  FOR DELETE
  USING (auth.uid() = user_id);

-- Create indexes for better query performance
CREATE INDEX idx_conversation_logs_user_id ON public.conversation_logs(user_id);
CREATE INDEX idx_conversation_logs_thread_id ON public.conversation_logs(thread_id);
CREATE INDEX idx_conversation_logs_timestamp ON public.conversation_logs(timestamp DESC);

-- Success! ✅
-- Database setup complete!
