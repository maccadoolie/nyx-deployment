# Supabase Database Setup Guide

## Step 1: Configure Environment Variables

1. Open `.env` file in the root directory
2. Replace the placeholder values with your actual Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

**Where to find these:**
- Go to your Supabase project dashboard
- Navigate to **Settings** → **API**
- Copy the **Project URL** (VITE_SUPABASE_URL)
- Copy the **anon/public key** (VITE_SUPABASE_ANON_KEY)

---

## Step 2: Create Database Tables

Go to your Supabase project dashboard and navigate to **SQL Editor**. Run the following SQL commands:

### 2.1 Create User Profiles Table

```sql
-- Create user profiles table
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

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create policies for profiles table
-- Allow users to read their own profile
CREATE POLICY "Users can read own profile"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = id);

-- Allow users to update their own profile (except admin/ban flags)
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id 
    AND is_admin = (SELECT is_admin FROM public.profiles WHERE id = auth.uid())
    AND is_banned = (SELECT is_banned FROM public.profiles WHERE id = auth.uid())
  );

-- Allow users to insert their own profile during signup
CREATE POLICY "Users can insert own profile"
  ON public.profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Create trigger to update updated_at timestamp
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
```

### 2.2 Create Conversation Logs Table

```sql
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
```

### 2.3 Create Admin Functions (Optional)

```sql
-- Function for admins to ban users (run separately if needed)
CREATE OR REPLACE FUNCTION ban_user(target_user_id UUID)
RETURNS VOID AS $$
BEGIN
  -- Check if the current user is an admin
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND is_admin = TRUE
  ) THEN
    RAISE EXCEPTION 'Only admins can ban users';
  END IF;

  -- Ban the target user
  UPDATE public.profiles
  SET is_banned = TRUE, updated_at = NOW()
  WHERE id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function for admins to unban users
CREATE OR REPLACE FUNCTION unban_user(target_user_id UUID)
RETURNS VOID AS $$
BEGIN
  -- Check if the current user is an admin
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND is_admin = TRUE
  ) THEN
    RAISE EXCEPTION 'Only admins can unban users';
  END IF;

  -- Unban the target user
  UPDATE public.profiles
  SET is_banned = FALSE, updated_at = NOW()
  WHERE id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## Step 3: Configure Supabase Authentication

1. In your Supabase dashboard, go to **Authentication** → **Providers**
2. Enable **Email** authentication
3. Configure email templates (optional):
   - Go to **Authentication** → **Email Templates**
   - Customize confirmation, reset password emails

### Recommended Auth Settings:

- **Email confirmation**: Enable for production (disable for testing)
- **Auto-confirm users**: Disable for production (enable for testing)
- **JWT expiry**: 3600 seconds (1 hour) - default is fine
- **Password requirements**: Minimum 6 characters (adjust as needed)

---

## Step 4: Create Your Admin Account

After setting up the tables, you'll want to make yourself an admin:

1. Sign up normally through the app
2. Go to Supabase dashboard → **Table Editor** → **profiles**
3. Find your user record
4. Set `is_admin = TRUE`

---

## Step 5: Test the Integration

1. **Start the development server:**
   ```powershell
   npm run dev
   ```

2. **Test signup flow:**
   - Create a new account with valid email and password
   - Enter a date of birth (must be 18+)
   - Verify you can sign up successfully

3. **Test login flow:**
   - Logout from the app
   - Login with your credentials
   - Verify your profile loads correctly

4. **Test age restriction:**
   - Try signing up with a date of birth under 18
   - Should see error: "You must be 18 or older to use this application"

5. **Test logout:**
   - Go to Settings
   - Click Logout button
   - Should return to login page

---

## Troubleshooting

### "Missing environment variables"
- Ensure `.env` file exists in root directory
- Verify VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set
- Restart dev server after changing `.env`

### "Failed to fetch" errors
- Check Supabase project is active
- Verify URL and anon key are correct
- Check browser console for CORS errors

### "Row Level Security" errors
- Ensure RLS policies are created correctly
- Check policies allow the actions you're trying to perform
- Verify user is authenticated when accessing protected data

### "Age validation fails"
- Ensure date_of_birth is stored as DATE type in database
- Check calculateAge function in auth.ts
- Verify isAgeValid returns correct boolean

---

## Security Notes

✅ **Row Level Security (RLS)** is enabled - users can only access their own data
✅ **Password hashing** is handled by Supabase Auth automatically
✅ **JWT tokens** are securely managed by Supabase client
✅ **Age verification** happens before account creation
✅ **Ban system** prevents banned users from logging in

🔐 **Never commit `.env` file to git** - it contains sensitive credentials!

---

## Next Steps

Once setup is complete:
- Configure email templates for better UX
- Set up password reset flow (already supported by Supabase)
- Add profile update functionality (change password, etc.)
- Implement conversation logging to database
- Build admin panel for user management

---

## Database Schema Reference

### `profiles` Table
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key (references auth.users) |
| email | TEXT | User email address |
| name | TEXT | User's display name |
| date_of_birth | DATE | User's date of birth |
| age | INTEGER | Calculated age |
| is_admin | BOOLEAN | Admin privilege flag |
| is_banned | BOOLEAN | Ban status |
| flagged_for_review | BOOLEAN | Moderation flag |
| last_active | TIMESTAMP | Last activity timestamp |
| created_at | TIMESTAMP | Account creation time |
| updated_at | TIMESTAMP | Last profile update |

### `conversation_logs` Table
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID | Foreign key to profiles |
| thread_id | TEXT | Conversation thread identifier |
| message_content | TEXT | Message text |
| message_role | TEXT | 'user' or 'assistant' |
| timestamp | TIMESTAMP | Message timestamp |
| metadata | JSONB | Additional data (model info, etc.) |
| created_at | TIMESTAMP | Record creation time |

---

## Support

If you encounter issues:
1. Check Supabase project logs in dashboard
2. Review browser console for client-side errors
3. Verify all SQL commands ran successfully
4. Ensure RLS policies are properly configured
5. Check that authentication is enabled in Supabase settings

Happy coding! 🚀
