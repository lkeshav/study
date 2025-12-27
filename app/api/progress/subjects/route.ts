import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json([]);
    }

    if (!prisma) {
      return NextResponse.json([]);
    }

    const progress = await prisma.progress.groupBy({
      by: ["subjectId"],
      where: {
        userId: session.user.id,
      },
      _sum: {
        hoursStudied: true,
        tasksCompleted: true,
      },
    });

    const subjectProgress = await Promise.all(
      progress.map(async (p) => {
        const subject = await prisma.subject.findUnique({
          where: { id: p.subjectId },
        });
        return {
          subject,
          totalHours: p._sum.hoursStudied || 0,
          totalTasks: p._sum.tasksCompleted || 0,
        };
      })
    );

    return NextResponse.json(subjectProgress);
  } catch (error) {
    console.error("Subject progress fetch error:", error);
    return NextResponse.json([]);
  }
}

