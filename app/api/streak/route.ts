import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { differenceInDays, isSameDay } from "date-fns";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!prisma) {
      return NextResponse.json({ currentStreak: 0, longestStreak: 0 });
    }

    let streak = await prisma.studyStreak.findUnique({
      where: { userId: session.user.id },
    });

    if (!streak) {
      streak = await prisma.studyStreak.create({
        data: {
          userId: session.user.id,
          currentStreak: 0,
          longestStreak: 0,
        },
      });
    }

    // Check if user studied today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayProgress = await prisma.progress.findFirst({
      where: {
        userId: session.user.id,
        date: {
          gte: today,
          lt: tomorrow,
        },
      },
    });

    // Update streak if needed
    if (todayProgress && streak.lastStudyDate) {
      const daysSinceLastStudy = differenceInDays(
        today,
        new Date(streak.lastStudyDate)
      );

      if (daysSinceLastStudy === 0) {
        // Already counted today
      } else if (daysSinceLastStudy === 1) {
        // Continue streak
        const newStreak = streak.currentStreak + 1;
        streak = await prisma.studyStreak.update({
          where: { userId: session.user.id },
          data: {
            currentStreak: newStreak,
            longestStreak: Math.max(newStreak, streak.longestStreak),
            lastStudyDate: today,
          },
        });
      } else {
        // Reset streak
        streak = await prisma.studyStreak.update({
          where: { userId: session.user.id },
          data: {
            currentStreak: 1,
            lastStudyDate: today,
          },
        });
      }
    } else if (todayProgress && !streak.lastStudyDate) {
      // First study session
      streak = await prisma.studyStreak.update({
        where: { userId: session.user.id },
        data: {
          currentStreak: 1,
          longestStreak: 1,
          lastStudyDate: today,
        },
      });
    }

    return NextResponse.json(streak);
  } catch (error) {
    console.error("Streak fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch streak" },
      { status: 500 }
    );
  }
}

