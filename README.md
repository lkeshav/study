# Smart Study Planner

A modern, stress-free academic planning platform that helps students plan their studies, manage time effectively, track academic progress, and reduce exam stress.

## Features

- 🎯 **Onboarding Flow** - Simple step-by-step setup for class, subjects, exam dates, and study hours
- 📊 **Dashboard** - Personalized daily study plan with progress tracking and motivational quotes
- 📅 **Study Planner** - Calendar-based timetable with drag-and-drop task scheduling
- ⏱️ **Pomodoro Timer** - Built-in focus timer with work/break cycles
- 📈 **Progress Tracking** - Subject-wise progress charts and statistics
- 🔥 **Study Streaks** - Track consistency and maintain motivation
- 🎨 **Calming Design** - Minimalist interface with soft colors and smooth animations

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **UI Components**: Custom components with ShadCN/UI patterns
- **Animations**: Framer Motion
- **Charts**: Recharts
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js (Email, Google, GitHub)
- **State Management**: Zustand, TanStack Query

## Getting Started

### Prerequisites

- Node.js 18+ 
- PostgreSQL database
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd smart-study-planner
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` and add your configuration:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/study_planner"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here"
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
GITHUB_CLIENT_ID=""
GITHUB_CLIENT_SECRET=""
```

4. Set up the database:
```bash
# Generate Prisma Client
npm run db:generate

# Push schema to database
npm run db:push

# (Optional) Seed with sample data
npm run db:seed
```

5. Run the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
├── app/
│   ├── api/              # API routes
│   ├── auth/             # Authentication pages
│   ├── dashboard/        # Dashboard page
│   ├── onboarding/       # Onboarding flow
│   ├── planner/          # Study planner
│   ├── timer/            # Pomodoro timer
│   └── progress/         # Progress tracking
├── components/
│   └── ui/               # Reusable UI components
├── lib/                  # Utilities and configurations
├── prisma/
│   ├── schema.prisma     # Database schema
│   └── seed.ts           # Seed data
└── public/               # Static assets
```

## Key Features

### Onboarding
- Multi-step form for initial setup
- Class/semester selection
- Subject management
- Exam date scheduling
- Daily study hours preference

### Dashboard
- Today's study plan overview
- Progress ring visualization
- Motivational quotes
- Quick action buttons
- Study streak display

### Study Planner
- Week calendar view
- Task creation and management
- Color-coded subjects
- Priority levels
- Task completion tracking

### Pomodoro Timer
- 25-minute work sessions
- 5-minute short breaks
- 15-minute long breaks (after 4 pomodoros)
- Progress tracking
- Session statistics

### Progress Tracking
- Weekly study hours chart
- Task completion statistics
- Subject-wise distribution
- Overall performance metrics

## Database Schema

- **User**: User accounts and preferences
- **Subject**: Study subjects with colors
- **StudyPlan**: Long-term study plans
- **Task**: Individual study tasks
- **Progress**: Daily progress tracking
- **StudyStreak**: Streak tracking

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy!

### Database

Use Supabase, Neon, or any PostgreSQL hosting service. Update `DATABASE_URL` in your environment variables.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License

## Support

For issues and questions, please open an issue on GitHub.

