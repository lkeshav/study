import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const progress = await prisma.progress.findMany({
      where: {
        userId: session.user.id,
        date: {
          gte: today,
          lt: tomorrow,
        },
      },
      include: {
        subject: true,
      },
    });

    const totalHours = progress.reduce((sum, p) => sum + p.hoursStudied, 0);
    const totalTasks = progress.reduce((sum, p) => sum + p.tasksCompleted, 0);

    return NextResponse.json({
      totalHours,
      totalTasks,
      progress,
    });
  } catch (error) {
    console.error("Today's progress fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch today's progress" },
      { status: 500 }
    );
  }
}

