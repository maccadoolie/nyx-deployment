# 🗄️ Supabase Database Setup - Step by Step

## 📍 You Are Here: Setting Up Tables

You got a **syntax error** because the table doesn't exist yet. Let's fix that!

---

## ✅ Step-by-Step Instructions

### **Step 1: Check What You Have**

Go to Supabase Dashboard → **SQL Editor** and run:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public';
```

**Expected Result:**
- Empty list (no tables yet) ← Most likely this is you
- OR: You see some tables listed

---

### **Step 2A: If NO Tables Exist (Fresh Start)**

Run these files **in order** in Supabase SQL Editor:

#### 1️⃣ **Create Profiles Table** (Run first)
Copy/paste the entire contents of: `create-profiles-table.sql`

**What it does:**
- Creates `profiles` table WITH name field
- Sets up Row Level Security
- Creates access policies
- Adds auto-update triggers

**Expected output:** ✅ "Success. No rows returned"

---

#### 2️⃣ **Create Conversation Logs Table** (Run second)
Copy/paste the entire contents of: `create-conversation-logs-table.sql`

**What it does:**
- Creates `conversation_logs` table
- Sets up Row Level Security  
- Creates indexes for performance

**Expected output:** ✅ "Success. No rows returned"

---

### **Step 2B: If Profiles Table Already Exists (Without Name)**

If you already created `profiles` but it's missing the `name` column:

#### Option 1: Drop and Recreate (Clean Slate)
```sql
-- WARNING: This deletes the table and all data!
DROP TABLE IF EXISTS public.profiles CASCADE;
```
Then run `create-profiles-table.sql`

#### Option 2: Add Name Column to Existing Table
Run: `add-name-column.sql`

---

## 🎯 Quick Setup (Copy/Paste This)

If you're starting fresh, copy this **entire block** into Supabase SQL Editor:

```sql
-- ============================================
-- COMPLETE DATABASE SETUP WITH NAME FIELD
-- ============================================

-- 1. Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  age INTEGER NOT NULL,
  is_admin BOOLEAN DEFAULT FALSE,
  is_banned BOOLEAN DEFAULT FALSE,
  flagged_for_review BOOLEAN DEFAULT FALSE,
  last_active TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id 
    AND is_admin = (SELECT is_admin FROM public.profiles WHERE id = auth.uid())
    AND is_banned = (SELECT is_banned FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- 2. Create conversation logs table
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

ALTER TABLE public.conversation_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own conversations"
  ON public.conversation_logs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own conversations"
  ON public.conversation_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own conversations"
  ON public.conversation_logs FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX idx_conversation_logs_user_id ON public.conversation_logs(user_id);
CREATE INDEX idx_conversation_logs_thread_id ON public.conversation_logs(thread_id);
CREATE INDEX idx_conversation_logs_timestamp ON public.conversation_logs(timestamp DESC);

-- ✅ ALL DONE!
```

**Click "RUN"** → Should see: ✅ "Success. No rows returned"

---

## 🐛 Troubleshooting Common Errors

### **Error: "relation already exists"**
You already have the table. Either:
- Drop it first: `DROP TABLE public.profiles CASCADE;`
- Or modify to add name column: run `add-name-column.sql`

### **Error: "syntax error at end of input"**
- Make sure you copied the **entire SQL block**
- Check no characters are missing at the end
- Try running sections separately

### **Error: "column does not exist"**
The table exists but is missing `name` column:
- Run: `add-name-column.sql`

---

## ✅ Verify It Worked

After running the SQL, check your tables:

```sql
-- See your tables
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public';
```

**Should see:**
- ✅ `profiles`
- ✅ `conversation_logs`

Check the profiles table structure:
```sql
-- See columns in profiles table
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'profiles';
```

**Should include:**
- ✅ `id`
- ✅ `email`
- ✅ `name` ← This is the important one!
- ✅ `date_of_birth`
- ✅ `age`
- ✅ `is_admin`
- etc.

---

## 🚀 After Database Setup

1. ✅ Database tables created
2. 🔄 Restart your dev server: `npm run dev`
3. 🎯 Go to the app and **sign up**
4. 📧 Check email for verification
5. 🔐 Login
6. ⚙️ Check Settings → See your name!

---

## 📁 SQL Files Reference

- `create-profiles-table.sql` - Full profiles table with name
- `create-conversation-logs-table.sql` - Conversation logs table
- `add-name-column.sql` - Add name to existing profiles table

Use whichever matches your situation!

---

**Need help?** Let me know what error you're seeing and I'll debug it with you! 🔧
