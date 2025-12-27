import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { completed, ...updateData } = body;

    const task = await prisma.task.update({
      where: {
        id: params.id,
        userId: session.user.id,
      },
      data: {
        ...updateData,
        completed: completed !== undefined ? completed : undefined,
        completedAt: completed ? new Date() : undefined,
      },
      include: {
        subject: true,
      },
    });

    // Update progress if task is completed
    if (completed && task.subjectId) {
      await prisma.progress.create({
        data: {
          userId: session.user.id,
          subjectId: task.subjectId,
          hoursStudied: task.duration / 60,
          tasksCompleted: 1,
        },
      });
    }

    return NextResponse.json(task);
  } catch (error) {
    console.error("Task update error:", error);
    return NextResponse.json(
      { error: "Failed to update task" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await prisma.task.delete({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Task deletion error:", error);
    return NextResponse.json(
      { error: "Failed to delete task" },
      { status: 500 }
    );
  }
}

