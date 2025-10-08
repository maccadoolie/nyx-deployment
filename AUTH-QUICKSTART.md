# 🚀 Quick Start - Auth System Setup

## ✅ What's Already Done

- ✅ Supabase package installed
- ✅ Authentication utilities created
- ✅ Login/Signup UI complete
- ✅ Protected route system active
- ✅ Logout functionality in Settings
- ✅ Age verification (18+)
- ✅ Store integration complete

## 🔧 What You Need To Do

### 1. Add Your Supabase Credentials (2 minutes)

Edit `.env` file:
```env
VITE_SUPABASE_URL=https://YOUR-PROJECT-ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-ANON-KEY-HERE
```

**Get these from:** Supabase Dashboard → Settings → API

### 2. Create Database Tables (5 minutes)

Go to Supabase Dashboard → SQL Editor

Copy and run the SQL from `SUPABASE-SETUP.md` section 2.1 and 2.2:
- Creates `profiles` table
- Creates `conversation_logs` table  
- Sets up Row Level Security
- Adds indexes and triggers

### 3. Enable Email Auth (1 minute)

Supabase Dashboard → Authentication → Providers
- ✅ Enable Email provider

### 4. Test It Out

```powershell
npm run dev
```

Then:
1. Try to open the app → Should see login page
2. Click "Sign up" and create account (must be 18+)
3. Login with your credentials
4. Check Settings → Should see your profile and logout button

### 5. Make Yourself Admin (Optional)

Supabase Dashboard → Table Editor → profiles
- Find your user row
- Set `is_admin = TRUE`

---

## 🎯 Features Now Available

✨ **Age-Gated Access** - Only 18+ users can create accounts
🔐 **Secure Authentication** - Email/password with JWT tokens
👤 **User Profiles** - Stored in Supabase PostgreSQL
🚫 **Ban System** - Admins can ban users (future feature)
💾 **Conversation Logging** - Ready for diary/memory sync (future)
🎨 **Profile in Settings** - Shows email, age, admin status
🚪 **Clean Logout** - Clears session and returns to login

---

## 📁 New Files Reference

**Configuration:**
- `.env` - Your Supabase credentials (⚠️ never commit!)
- `.env.example` - Template for credentials

**Utils:**
- `src/utils/supabase.ts` - Supabase client + types
- `src/utils/auth.ts` - Auth functions (signup, login, etc.)

**Components:**
- `src/components/AuthPage.tsx` - Login/signup UI
- `src/components/ProtectedRoute.tsx` - Auth wrapper

**Modified:**
- `src/store/appStore.ts` - Added auth state/actions
- `src/App.tsx` - Wrapped with ProtectedRoute
- `src/components/Settings.tsx` - Added profile + logout

---

## 🐛 Common Issues

**"Missing environment variables"**
→ Restart dev server after editing `.env`

**"Failed to fetch"**
→ Check Supabase URL and anon key are correct

**"RLS policy violation"**
→ Make sure you ran all the SQL commands in order

**"Under 18 error"**
→ Working as intended! Must be 18+ to sign up

---

## 📚 Full Documentation

See `SUPABASE-SETUP.md` for:
- Complete SQL schemas
- Detailed RLS policies
- Admin functions
- Troubleshooting guide
- Security notes

---

## 🎉 You're All Set!

Once you complete steps 1-4 above, your app will have:
- Full authentication system
- Age verification
- User profiles
- Protected routes
- Logout functionality

The auth system is production-ready! 🚀
