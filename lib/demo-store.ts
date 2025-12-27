// Demo mode: Client-side data storage using localStorage
// This allows the app to work without a database

export interface DemoUser {
  id: string;
  email: string;
  name: string | null;
  class?: string;
  semester?: string;
  dailyStudyHours?: number;
}

export interface DemoSubject {
  id: string;
  name: string;
  color: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface DemoTask {
  id: string;
  title: string;
  description?: string;
  subjectId: string;
  userId: string;
  scheduledDate: string;
  duration: number;
  completed: boolean;
  priority: string;
  subject?: DemoSubject;
}

export interface DemoProgress {
  id: string;
  userId: string;
  subjectId: string;
  date: string;
  hoursStudied: number;
  tasksCompleted: number;
}

export interface DemoStreak {
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastStudyDate?: string;
}

const STORAGE_KEYS = {
  USER: "demo_user",
  SUBJECTS: "demo_subjects",
  TASKS: "demo_tasks",
  PROGRESS: "demo_progress",
  STREAK: "demo_streak",
};

export const demoStore = {
  getUser(): DemoUser | null {
    if (typeof window === "undefined") return null;
    const data = localStorage.getItem(STORAGE_KEYS.USER);
    return data ? JSON.parse(data) : null;
  },

  setUser(user: DemoUser) {
    if (typeof window === "undefined") return;
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  },

  getSubjects(): DemoSubject[] {
    if (typeof window === "undefined") return [];
    const data = localStorage.getItem(STORAGE_KEYS.SUBJECTS);
    return data ? JSON.parse(data) : [];
  },

  addSubject(subject: DemoSubject) {
    if (typeof window === "undefined") return;
    const subjects = this.getSubjects();
    subjects.push(subject);
    localStorage.setItem(STORAGE_KEYS.SUBJECTS, JSON.stringify(subjects));
  },

  getTasks(): DemoTask[] {
    if (typeof window === "undefined") return [];
    const data = localStorage.getItem(STORAGE_KEYS.TASKS);
    return data ? JSON.parse(data) : [];
  },

  addTask(task: DemoTask) {
    if (typeof window === "undefined") return;
    const tasks = this.getTasks();
    tasks.push(task);
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
  },

  updateTask(taskId: string, updates: Partial<DemoTask>) {
    if (typeof window === "undefined") return;
    const tasks = this.getTasks();
    const index = tasks.findIndex((t) => t.id === taskId);
    if (index !== -1) {
      tasks[index] = { ...tasks[index], ...updates };
      localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
    }
  },

  getProgress(): DemoProgress[] {
    if (typeof window === "undefined") return [];
    const data = localStorage.getItem(STORAGE_KEYS.PROGRESS);
    return data ? JSON.parse(data) : [];
  },

  addProgress(progress: DemoProgress) {
    if (typeof window === "undefined") return;
    const progressList = this.getProgress();
    progressList.push(progress);
    localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(progressList));
  },

  getStreak(): DemoStreak | null {
    if (typeof window === "undefined") return null;
    const data = localStorage.getItem(STORAGE_KEYS.STREAK);
    return data ? JSON.parse(data) : { userId: "", currentStreak: 0, longestStreak: 0 };
  },

  setStreak(streak: DemoStreak) {
    if (typeof window === "undefined") return;
    localStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(streak));
  },
};

