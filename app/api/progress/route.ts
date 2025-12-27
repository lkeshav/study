import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { subjectId, hoursStudied, tasksCompleted, notes } = body;

    // Get first subject if not provided
    let finalSubjectId = subjectId;
    if (!finalSubjectId) {
      const firstSubject = await prisma.subject.findFirst({
        where: { userId: session.user.id },
      });
      if (firstSubject) {
        finalSubjectId = firstSubject.id;
      }
    }

    if (!finalSubjectId) {
      return NextResponse.json(
        { error: "No subject found" },
        { status: 400 }
      );
    }

    const progress = await prisma.progress.create({
      data: {
        userId: session.user.id,
        subjectId: finalSubjectId,
        hoursStudied: hoursStudied || 0,
        tasksCompleted: tasksCompleted || 0,
        notes,
      },
      include: {
        subject: true,
      },
    });

    return NextResponse.json(progress);
  } catch (error) {
    console.error("Progress creation error:", error);
    return NextResponse.json(
      { error: "Failed to create progress" },
      { status: 500 }
    );
  }
}

