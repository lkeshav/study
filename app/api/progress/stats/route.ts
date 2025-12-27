import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({
        totalHours: 0,
        totalTasks: 0,
        studyDays: 0,
        avgDailyHours: 0,
      });
    }

    if (!prisma) {
      return NextResponse.json({
        totalHours: 0,
        totalTasks: 0,
        studyDays: 0,
        avgDailyHours: 0,
      });
    }

    const progress = await prisma.progress.findMany({
      where: { userId: session.user.id },
    });

    const totalHours = progress.reduce((sum, p) => sum + p.hoursStudied, 0);
    const totalTasks = progress.reduce((sum, p) => sum + p.tasksCompleted, 0);
    const uniqueDays = new Set(
      progress.map((p) => p.date.toDateString())
    ).size;
    const avgDailyHours = uniqueDays > 0 ? totalHours / uniqueDays : 0;

    return NextResponse.json({
      totalHours,
      totalTasks,
      studyDays: uniqueDays,
      avgDailyHours,
    });
  } catch (error) {
    console.error("Stats fetch error:", error);
    return NextResponse.json({
      totalHours: 0,
      totalTasks: 0,
      studyDays: 0,
      avgDailyHours: 0,
    });
  }
}

