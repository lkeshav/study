import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { startOfWeek, endOfWeek, eachDayOfInterval } from "date-fns";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json([]);
    }

    if (!prisma) {
      return NextResponse.json([]);
    }

    const now = new Date();
    const weekStart = startOfWeek(now, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

    const progress = await prisma.progress.findMany({
      where: {
        userId: session.user.id,
        date: {
          gte: weekStart,
          lte: weekEnd,
        },
      },
    });

    // Aggregate by day
    const dailyProgress = days.map((day) => {
      const dayProgress = progress.filter(
        (p) => p.date.toDateString() === day.toDateString()
      );
      return {
        date: day.toISOString(),
        hoursStudied: dayProgress.reduce((sum, p) => sum + p.hoursStudied, 0),
        tasksCompleted: dayProgress.reduce((sum, p) => sum + p.tasksCompleted, 0),
      };
    });

    return NextResponse.json(dailyProgress);
  } catch (error) {
    console.error("Weekly progress fetch error:", error);
    return NextResponse.json([]);
  }
}

