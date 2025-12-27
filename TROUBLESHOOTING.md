# Troubleshooting Guide

## Can't Sign In - Quick Fix

If you're having trouble signing in, follow these steps:

### Step 1: Create .env.local file

Create a file named `.env.local` in the root directory with:

```env
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=demo-secret-key-for-development-only
```

### Step 2: Restart the Server

Stop the server (Ctrl+C) and restart:
```powershell
powershell -ExecutionPolicy Bypass -Command "npm run dev"
```

### Step 3: Try Signing In

1. Go to http://localhost:3000
2. You'll be redirected to `/auth/signin`
3. Enter **ANY** email and password (e.g., `test@test.com` / `password`)
4. Click "Sign In"

### Step 4: If Still Not Working

1. **Check Browser Console** (F12) for errors
2. **Check Terminal** for server errors
3. **Clear Browser Cache** and try again
4. **Try Incognito/Private Mode**

## Common Errors

### "NEXTAUTH_SECRET is missing"
- Solution: Create `.env.local` with `NEXTAUTH_SECRET=demo-secret-key-for-development-only`

### "Database connection failed"
- This is OK! The app works in demo mode without a database
- Data will be stored in your browser's localStorage

### "Unauthorized" or redirect loop
- Clear browser cookies for localhost:3000
- Restart the dev server

## Demo Mode Features

When running without a database:
- ✅ Sign in with any email/password
- ✅ Complete onboarding
- ✅ Create subjects and tasks
- ✅ Use Pomodoro timer
- ✅ Track progress (stored in browser)

## Need Help?

Check the browser console (F12) and terminal for specific error messages.

