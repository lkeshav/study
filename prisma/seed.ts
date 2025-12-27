import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create a test user
  const user = await prisma.user.upsert({
    where: { email: 'student@example.com' },
    update: {},
    create: {
      email: 'student@example.com',
      name: 'Test Student',
      class: '12th Grade',
      semester: 'Fall 2024',
      dailyStudyHours: 4,
    },
  });

  // Create sample subjects
  const subjects = await Promise.all([
    prisma.subject.create({
      data: {
        name: 'Mathematics',
        color: '#6366f1',
        userId: user.id,
      },
    }),
    prisma.subject.create({
      data: {
        name: 'Physics',
        color: '#10b981',
        userId: user.id,
      },
    }),
    prisma.subject.create({
      data: {
        name: 'Chemistry',
        color: '#f59e0b',
        userId: user.id,
      },
    }),
    prisma.subject.create({
      data: {
        name: 'English',
        color: '#ec4899',
        userId: user.id,
      },
    }),
  ]);

  // Create study plans
  const studyPlans = await Promise.all([
    prisma.studyPlan.create({
      data: {
        title: 'Final Exam Preparation',
        description: 'Comprehensive study plan for final exams',
        subjectId: subjects[0].id,
        userId: user.id,
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        examDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    }),
  ]);

  // Create sample tasks
  const today = new Date();
  today.setHours(9, 0, 0, 0);

  await Promise.all([
    prisma.task.create({
      data: {
        title: 'Review Algebra Basics',
        description: 'Go through chapters 1-3',
        subjectId: subjects[0].id,
        studyPlanId: studyPlans[0].id,
        userId: user.id,
        scheduledDate: today,
        duration: 60,
        priority: 'high',
      },
    }),
    prisma.task.create({
      data: {
        title: 'Practice Physics Problems',
        description: 'Solve 20 problems from mechanics',
        subjectId: subjects[1].id,
        userId: user.id,
        scheduledDate: new Date(today.getTime() + 2 * 60 * 60 * 1000),
        duration: 90,
        priority: 'medium',
      },
    }),
  ]);

  // Create study streak
  await prisma.studyStreak.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      currentStreak: 3,
      longestStreak: 5,
      lastStudyDate: new Date(),
    },
  });

  console.log('Seeding completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

