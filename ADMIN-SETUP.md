# 👑 How to Set Yourself as Admin

## Quick Setup (30 seconds)

### Step 1: Add Your Email

Open `src/utils/config.ts` and find this section near the top:

```typescript
export const ADMIN_EMAILS = [
  // Add your email here - this email will automatically become admin on signup
  'your-email@example.com', // ⚠️ REPLACE THIS WITH YOUR ACTUAL EMAIL
]
```

**Replace** `'your-email@example.com'` with your actual email address:

```typescript
export const ADMIN_EMAILS = [
  'macca@example.com', // ✅ Your actual email
]
```

### Step 2: Sign Up

1. Start the dev server: `npm run dev`
2. Sign up with the **exact same email** you added to the config
3. You'll automatically be granted admin privileges! ✨

---

## ✅ That's It!

The system will automatically detect your email during signup and grant you admin status. You'll see the **✨ Admin** badge in Settings.

---

## 🔄 If You Already Signed Up

If you already created an account **before** adding your email to the config, you have two options:

### Option A: Re-register (Easiest)

1. Go to Supabase Dashboard → Authentication → Users
2. Delete your existing user
3. Add your email to `ADMIN_EMAILS` in `config.ts`
4. Sign up again - you'll be admin automatically

### Option B: Manual Database Edit

1. Go to Supabase Dashboard → Table Editor → **profiles**
2. Find your user row
3. Click the `is_admin` cell
4. Change `false` to `true`
5. Click save ✅

---

## 🎯 Admin Features

Once you're an admin, you'll see:

**In Settings:**
- ✨ Admin badge next to your name
- Access to future admin-only features

**Future Features (ready in code):**
- Ban/unban users
- View all user profiles
- Moderate flagged content
- Access admin dashboard

---

## 🔐 Security Notes

- The admin email list is **client-side** config, so users could technically see it
- For production, consider moving this to environment variables or server-side logic
- Currently anyone can see the admin badge, but they can't perform admin actions (protected by database RLS policies)

**For extra security** (optional):
Add this to your `.env`:
```env
VITE_ADMIN_EMAIL=your-email@example.com
```

Then update `config.ts`:
```typescript
export const ADMIN_EMAILS = [
  import.meta.env.VITE_ADMIN_EMAIL || 'fallback@example.com'
]
```

---

## 📝 Multiple Admins

Want to add more admins? Just add more emails to the array:

```typescript
export const ADMIN_EMAILS = [
  'macca@example.com',
  'admin2@example.com',
  'moderator@example.com',
]
```

All these emails will automatically become admins when they sign up!

---

## 🎉 You're All Set!

Just add your email to the config and sign up. The system handles the rest! 👑
