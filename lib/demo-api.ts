// Demo API helpers - use localStorage when no database
import { demoStore, DemoSubject, DemoTask, DemoProgress } from "./demo-store";

export const isDemoMode = () => {
  if (typeof window === "undefined") return false;
  return !process.env.NEXT_PUBLIC_HAS_DATABASE || process.env.NEXT_PUBLIC_HAS_DATABASE === "false";
};

export const demoApi = {
  async getSubjects(userId: string): Promise<DemoSubject[]> {
    if (isDemoMode()) {
      return demoStore.getSubjects().filter((s) => s.userId === userId);
    }
    const res = await fetch("/api/subjects");
    return res.json();
  },

  async createSubject(data: { name: string; color?: string }): Promise<DemoSubject> {
    if (isDemoMode()) {
      const user = demoStore.getUser();
      if (!user) {
        // If no user, create a demo user
        const demoUser = {
          id: `demo-user-${Date.now()}`,
          email: "demo@example.com",
          name: "Demo User",
        };
        demoStore.setUser(demoUser);
        const subject: DemoSubject = {
          id: `demo-subject-${Date.now()}`,
          name: data.name,
          color: data.color || "#6366f1",
          userId: demoUser.id,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        demoStore.addSubject(subject);
        return subject;
      }
      const subject: DemoSubject = {
        id: `demo-subject-${Date.now()}-${Math.random()}`,
        name: data.name,
        color: data.color || "#6366f1",
        userId: user.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      demoStore.addSubject(subject);
      return subject;
    }
    const res = await fetch("/api/subjects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to create subject");
    return res.json();
  },

  async getTasks(userId: string, date?: string): Promise<DemoTask[]> {
    if (isDemoMode()) {
      let tasks = demoStore.getTasks().filter((t) => t.userId === userId);
      if (date) {
        const targetDate = new Date(date);
        targetDate.setHours(0, 0, 0, 0);
        tasks = tasks.filter((t) => {
          const taskDate = new Date(t.scheduledDate);
          taskDate.setHours(0, 0, 0, 0);
          return taskDate.getTime() === targetDate.getTime();
        });
      }
      // Add subject data
      const subjects = demoStore.getSubjects();
      return tasks.map((task) => ({
        ...task,
        subject: subjects.find((s) => s.id === task.subjectId),
      }));
    }
    const url = date
      ? `/api/tasks?date=${date}`
      : "/api/tasks";
    const res = await fetch(url);
    if (!res.ok) return [];
    return res.json();
  },

  async createTask(data: any): Promise<DemoTask> {
    if (isDemoMode()) {
      const user = demoStore.getUser();
      if (!user) throw new Error("Not authenticated");
      
      // Ensure scheduledDate is properly formatted
      const scheduledDate = data.scheduledDate 
        ? new Date(data.scheduledDate).toISOString()
        : new Date().toISOString();
      
      const task: DemoTask = {
        id: `demo-task-${Date.now()}-${Math.random()}`,
        title: data.title,
        description: data.description,
        subjectId: data.subjectId,
        userId: user.id,
        scheduledDate: scheduledDate,
        duration: data.duration || 60,
        completed: false,
        priority: data.priority || "medium",
      };
      demoStore.addTask(task);
      
      // Trigger storage event for other tabs/components
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("storage"));
      }
      
      const subjects = demoStore.getSubjects();
      return {
        ...task,
        subject: subjects.find((s) => s.id === task.subjectId),
      };
    }
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to create task");
    return res.json();
  },

  async updateTask(taskId: string, updates: Partial<DemoTask>): Promise<void> {
    if (isDemoMode()) {
      demoStore.updateTask(taskId, updates);
      return;
    }
    await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
  },

  async addProgress(data: { subjectId?: string; hoursStudied: number; tasksCompleted?: number }): Promise<void> {
    if (isDemoMode()) {
      const user = demoStore.getUser();
      if (!user) return;
      const progress: DemoProgress = {
        id: `demo-progress-${Date.now()}`,
        userId: user.id,
        subjectId: data.subjectId || demoStore.getSubjects()[0]?.id || "",
        date: new Date().toISOString(),
        hoursStudied: data.hoursStudied,
        tasksCompleted: data.tasksCompleted || 0,
      };
      demoStore.addProgress(progress);
      return;
    }
    await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  },
};

