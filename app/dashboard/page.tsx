"use client";

import { useSession } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { BookOpen, Calendar, Clock, TrendingUp, Flame } from "lucide-react";
import { getMotivationalQuote } from "@/lib/utils";
import { formatDuration } from "@/lib/utils";
import { signOut } from "next-auth/react";
import { ProgressRing } from "@/components/progress-ring";
import { Navigation } from "@/components/navigation";
import { useDemoData } from "@/hooks/use-demo-data";
import { demoStore } from "@/lib/demo-store";
import { useEffect } from "react";

export default function DashboardPage() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const quote = getMotivationalQuote();
  const { demoTasks, demoStreak, isDemo } = useDemoData();

  const { data: todayTasks, isLoading: tasksLoading, refetch: refetchTasks } = useQuery({
    queryKey: ["todayTasks"],
    queryFn: async () => {
      if (isDemo) {
        // Get fresh data from localStorage
        const user = demoStore.getUser();
        if (!user) return [];
        
        const allTasks = demoStore.getTasks().filter((t) => t.userId === user.id);
        const allSubjects = demoStore.getSubjects();
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        // Filter tasks for today and attach subject data
        const todayTasksList = allTasks
          .filter((t) => {
            const taskDate = new Date(t.scheduledDate);
            taskDate.setHours(0, 0, 0, 0);
            return taskDate.getTime() === today.getTime();
          })
          .map((task) => ({
            ...task,
            subject: allSubjects.find((s) => s.id === task.subjectId),
          }));
        
        return todayTasksList;
      }
      const res = await fetch("/api/tasks/today");
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: 10000, // Cache for 10 seconds (shorter for more updates)
    refetchOnWindowFocus: true, // Refetch when window gains focus
  });

  const { data: progress } = useQuery({
    queryKey: ["dailyProgress"],
    queryFn: async () => {
      if (isDemo) {
        return { totalHours: 0, totalTasks: 0, progress: [] };
      }
      const res = await fetch("/api/progress/today");
      if (!res.ok) return { totalHours: 0, totalTasks: 0, progress: [] };
      return res.json();
    },
    staleTime: 60000, // Cache for 1 minute
    refetchOnWindowFocus: false,
  });

  const { data: streak } = useQuery({
    queryKey: ["streak"],
    queryFn: async () => {
      if (isDemo) {
        return demoStreak || { currentStreak: 0, longestStreak: 0 };
      }
      const res = await fetch("/api/streak");
      if (!res.ok) return { currentStreak: 0, longestStreak: 0 };
      return res.json();
    },
    enabled: !isDemo || !!demoStreak,
    staleTime: 300000, // Cache for 5 minutes
    refetchOnWindowFocus: false,
  });

  // Refresh tasks when demo data changes
  useEffect(() => {
    if (isDemo) {
      refetchTasks();
    }
  }, [demoTasks, isDemo, refetchTasks]);

  // Also listen for storage changes
  useEffect(() => {
    if (isDemo && typeof window !== "undefined") {
      const handleStorageChange = () => {
        refetchTasks();
      };
      window.addEventListener("storage", handleStorageChange);
      // Also check periodically in case storage event doesn't fire
      const interval = setInterval(() => {
        refetchTasks();
      }, 5000); // Check every 5 seconds
      
      return () => {
        window.removeEventListener("storage", handleStorageChange);
        clearInterval(interval);
      };
    }
  }, [isDemo, refetchTasks]);

  const completedTasks = todayTasks?.filter((t: any) => t.completed) || [];
  const totalTasks = todayTasks?.length || 0;
  const completionPercentage = totalTasks > 0 ? (completedTasks.length / totalTasks) * 100 : 0;
  const totalMinutes = todayTasks?.reduce((sum: number, t: any) => sum + (t.completed ? t.duration : 0), 0) || 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-green-50 to-purple-50 p-4 pb-24 md:pb-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-center"
        >
          <div>
            <h1 className="text-3xl font-bold">Welcome back! 👋</h1>
            <p className="text-muted-foreground mt-1">
              {session?.user?.name || "Student"}
            </p>
          </div>
          <Button variant="outline" onClick={() => signOut({ callbackUrl: "/auth/signin" })}>
            Sign Out
          </Button>
        </motion.div>

        {/* Motivational Quote */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="border-0 shadow-lg bg-gradient-to-r from-primary/10 to-secondary/10">
            <CardContent className="p-6">
              <p className="text-lg text-center italic text-foreground/80">
                {quote}
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="border-0 shadow-md">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Today's Progress</p>
                    <p className="text-2xl font-bold">{Math.round(completionPercentage)}%</p>
                  </div>
                  <div className="w-16 h-16">
                    <ProgressRing
                      percentage={completionPercentage}
                      size={64}
                      strokeWidth={6}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="border-0 shadow-md">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <BookOpen className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Tasks Completed</p>
                    <p className="text-2xl font-bold">
                      {completedTasks.length}/{totalTasks}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="border-0 shadow-md">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                    <Clock className="w-6 h-6 text-secondary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Time Studied</p>
                    <p className="text-2xl font-bold">{formatDuration(totalMinutes)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 }}
          >
            <Card className="border-0 shadow-md">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                    <Flame className="w-6 h-6 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Study Streak</p>
                    <p className="text-2xl font-bold">{streak?.currentStreak || 0} days</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Today's Study Plan */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle>Today's Study Plan</CardTitle>
              <CardDescription>Your scheduled study sessions for today</CardDescription>
            </CardHeader>
            <CardContent>
              {tasksLoading ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Loading tasks...</p>
                </div>
              ) : todayTasks && todayTasks.length > 0 ? (
                <div className="space-y-3">
                  {todayTasks.map((task: any) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: task.subject?.color || "#6366f1" }}
                        />
                        <div>
                          <p className="font-medium">{task.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {task.subject?.name} • {formatDuration(task.duration)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {task.completed ? (
                          <span className="text-sm text-green-600">✓ Completed</span>
                        ) : (
                          <Button 
                            size="sm" 
                            onClick={async () => {
                              try {
                                if (isDemo) {
                                  demoStore.updateTask(task.id, { completed: true });
                                } else {
                                  const res = await fetch(`/api/tasks/${task.id}`, {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ completed: true }),
                                  });
                                  if (!res.ok) throw new Error("Failed to update task");
                                }
                                // Invalidate queries to refresh data
                                queryClient.invalidateQueries({ queryKey: ["todayTasks"] });
                                queryClient.invalidateQueries({ queryKey: ["dailyProgress"] });
                              } catch (error) {
                                console.error("Failed to complete task:", error);
                                alert("Failed to mark task as complete. Please try again.");
                              }
                            }}
                          >
                            Mark Complete
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  No tasks scheduled for today. Plan your studies!
                </p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Link href="/planner">
                  <Button className="w-full h-20 flex flex-col gap-2" variant="outline">
                    <Calendar className="w-6 h-6" />
                    <span>Study Planner</span>
                  </Button>
                </Link>
                <Link href="/timer">
                  <Button className="w-full h-20 flex flex-col gap-2" variant="outline">
                    <Clock className="w-6 h-6" />
                    <span>Focus Timer</span>
                  </Button>
                </Link>
                <Link href="/progress">
                  <Button className="w-full h-20 flex flex-col gap-2" variant="outline">
                    <TrendingUp className="w-6 h-6" />
                    <span>View Progress</span>
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <Navigation />
      </div>
    </div>
  );
}

