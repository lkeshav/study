# Quick Setup Guide

## ✅ Completed Steps
- ✅ Dependencies installed
- ✅ Prisma Client generated

## 📋 Next Steps

### 1. Set Up Environment Variables

Create a `.env` file in the root directory with the following:

```env
# Database (Required)
DATABASE_URL="postgresql://user:password@localhost:5432/study_planner?schema=public"

# NextAuth (Required)
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here-generate-a-random-string"

# OAuth Providers (Optional - for Google/GitHub login)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
GITHUB_CLIENT_ID=""
GITHUB_CLIENT_SECRET=""
```

**To generate NEXTAUTH_SECRET**, you can run:
```powershell
powershell -ExecutionPolicy Bypass -Command "node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
```

### 2. Set Up Database

#### Option A: Local PostgreSQL
1. Install PostgreSQL on your machine
2. Create a database named `study_planner`
3. Update `DATABASE_URL` in `.env` with your credentials

#### Option B: Cloud Database (Recommended)
- **Supabase**: https://supabase.com (Free tier available)
- **Neon**: https://neon.tech (Free tier available)
- **Railway**: https://railway.app (Free tier available)

After creating a database, copy the connection string to `DATABASE_URL` in `.env`

### 3. Push Database Schema

```powershell
powershell -ExecutionPolicy Bypass -Command "npm run db:push"
```

### 4. (Optional) Seed Sample Data

```powershell
powershell -ExecutionPolicy Bypass -Command "npm run db:seed"
```

### 5. Start Development Server

```powershell
powershell -ExecutionPolicy Bypass -Command "npm run dev"
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

## 🔧 Troubleshooting

### PowerShell Execution Policy
If you continue to have issues with PowerShell, you can:
1. Use Command Prompt (cmd.exe) instead
2. Or run commands with: `powershell -ExecutionPolicy Bypass -Command "your-command"`

### Database Connection Issues
- Make sure PostgreSQL is running (if using local)
- Verify your `DATABASE_URL` is correct
- Check firewall settings if using a remote database

### Port Already in Use
If port 3000 is busy, Next.js will automatically use the next available port (3001, 3002, etc.)

## 🎉 You're All Set!

Once the dev server is running, you can:
1. Sign up/Sign in at `/auth/signin`
2. Complete the onboarding flow
3. Start planning your studies!

