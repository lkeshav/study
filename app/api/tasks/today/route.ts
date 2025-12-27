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

    if (!prisma) {
      return NextResponse.json([]);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const tasks = await prisma.task.findMany({
      where: {
        userId: session.user.id,
        scheduledDate: {
          gte: today,
          lt: tomorrow,
        },
      },
      include: {
        subject: true,
      },
      orderBy: { scheduledDate: "asc" },
    });

    return NextResponse.json(tasks);
  } catch (error) {
    console.error("Today's tasks fetch error:", error);
    return NextResponse.json([]);
  }
}

