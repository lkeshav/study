import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");

    const where: any = { userId: session.user.id };
    if (date) {
      const targetDate = new Date(date);
      const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
      const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));
      where.scheduledDate = {
        gte: startOfDay,
        lte: endOfDay,
      };
    }

    const tasks = await prisma.task.findMany({
      where,
      include: {
        subject: true,
      },
      orderBy: { scheduledDate: "asc" },
    });

    return NextResponse.json(tasks);
  } catch (error) {
    console.error("Tasks fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch tasks" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { title, description, subjectId, studyPlanId, scheduledDate, duration, priority } = body;

    const task = await prisma.task.create({
      data: {
        title,
        description,
        subjectId,
        studyPlanId,
        scheduledDate: new Date(scheduledDate),
        duration: parseInt(duration),
        priority: priority || "medium",
        userId: session.user.id,
      },
      include: {
        subject: true,
      },
    });

    return NextResponse.json(task);
  } catch (error) {
    console.error("Task creation error:", error);
    return NextResponse.json(
      { error: "Failed to create task" },
      { status: 500 }
    );
  }
}

