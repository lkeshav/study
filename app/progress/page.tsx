"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { motion } from "framer-motion";
import { TrendingUp, Calendar, BookOpen, Target } from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { format, subDays, startOfWeek, endOfWeek, eachDayOfInterval } from "date-fns";
import { Navigation } from "@/components/navigation";
import { useDemoData } from "@/hooks/use-demo-data";

const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#06b6d4"];

export default function ProgressPage() {
  const { demoProgress, demoSubjects, isDemo } = useDemoData();

  const { data: weeklyProgress } = useQuery({
    queryKey: ["weeklyProgress"],
    queryFn: async () => {
      if (isDemo) {
        // Generate weekly data from demo progress
        const now = new Date();
        const weekStart = startOfWeek(now, { weekStartsOn: 1 });
        const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
        const days = eachDayOfInterval({ start: weekStart, end: weekEnd });
        
        return days.map((day) => {
          const dayProgress = demoProgress.filter(
            (p) => new Date(p.date).toDateString() === day.toDateString()
          );
          return {
            date: day.toISOString(),
            hoursStudied: dayProgress.reduce((sum, p) => sum + p.hoursStudied, 0),
            tasksCompleted: dayProgress.reduce((sum, p) => sum + p.tasksCompleted, 0),
          };
        });
      }
      const res = await fetch("/api/progress/weekly");
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    },
    staleTime: 60000,
    refetchOnWindowFocus: false,
    enabled: !isDemo || !!demoProgress,
  });

  const { data: subjectProgress } = useQuery({
    queryKey: ["subjectProgress"],
    queryFn: async () => {
      if (isDemo) {
        // Generate subject progress from demo data
        const progressBySubject = new Map();
        demoProgress.forEach((p) => {
          const subject = demoSubjects.find((s) => s.id === p.subjectId);
          if (subject) {
            const existing = progressBySubject.get(p.subjectId) || { totalHours: 0, totalTasks: 0 };
            progressBySubject.set(p.subjectId, {
              subject,
              totalHours: existing.totalHours + p.hoursStudied,
              totalTasks: existing.totalTasks + p.tasksCompleted,
            });
          }
        });
        return Array.from(progressBySubject.values());
      }
      const res = await fetch("/api/progress/subjects");
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    },
    staleTime: 60000,
    refetchOnWindowFocus: false,
    enabled: !isDemo || (!!demoProgress && !!demoSubjects),
  });

  const { data: stats } = useQuery({
    queryKey: ["progressStats"],
    queryFn: async () => {
      if (isDemo) {
        const totalHours = demoProgress.reduce((sum, p) => sum + p.hoursStudied, 0);
        const totalTasks = demoProgress.reduce((sum, p) => sum + p.tasksCompleted, 0);
        const uniqueDays = new Set(
          demoProgress.map((p) => new Date(p.date).toDateString())
        ).size;
        const avgDailyHours = uniqueDays > 0 ? totalHours / uniqueDays : 0;
        return { totalHours, totalTasks, studyDays: uniqueDays, avgDailyHours };
      }
      const res = await fetch("/api/progress/stats");
      if (!res.ok) return { totalHours: 0, totalTasks: 0, studyDays: 0, avgDailyHours: 0 };
      const data = await res.json();
      return data || { totalHours: 0, totalTasks: 0, studyDays: 0, avgDailyHours: 0 };
    },
    staleTime: 60000,
    refetchOnWindowFocus: false,
    enabled: !isDemo || !!demoProgress,
  });

  // Prepare weekly data for chart - ensure it's always an array
  const weeklyData = Array.isArray(weeklyProgress)
    ? weeklyProgress.map((item: any) => ({
        date: format(new Date(item.date), "EEE"),
        hours: item.hoursStudied || 0,
        tasks: item.tasksCompleted || 0,
      }))
    : [];

  // Prepare subject data for pie chart - ensure it's always an array
  const subjectData = Array.isArray(subjectProgress)
    ? subjectProgress
        .filter((item: any) => item.subject && item.totalHours > 0)
        .map((item: any, index: number) => ({
          name: item.subject?.name || "Unknown",
          value: item.totalHours || 0,
          color: item.subject?.color || COLORS[index % COLORS.length],
        }))
    : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-green-50 to-purple-50 p-4 pb-24 md:pb-4">
      <div className="max-w-7xl mx-auto space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-3xl font-bold">Progress Tracking</h1>
          <p className="text-muted-foreground mt-1">
            Monitor your study performance and achievements
          </p>
        </motion.div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="border-0 shadow-md">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Hours</p>
                    <p className="text-2xl font-bold">
                      {stats?.totalHours?.toFixed(1) || "0"}
                    </p>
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
                  <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                    <BookOpen className="w-6 h-6 text-secondary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Tasks Completed</p>
                    <p className="text-2xl font-bold">{stats?.totalTasks || "0"}</p>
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
                  <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Study Days</p>
                    <p className="text-2xl font-bold">{stats?.studyDays || "0"}</p>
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
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Target className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Avg. Daily</p>
                    <p className="text-2xl font-bold">
                      {stats?.avgDailyHours?.toFixed(1) || "0"}h
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Weekly Progress Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle>Weekly Study Hours</CardTitle>
              <CardDescription>
                Track your daily study time over the past week
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" stroke="#6b7280" />
                  <YAxis stroke="#6b7280" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "white",
                      border: "1px solid #e5e7eb",
                      borderRadius: "8px",
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="hours"
                    stroke="#6366f1"
                    strokeWidth={2}
                    name="Hours Studied"
                    dot={{ fill: "#6366f1", r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Tasks Completed Chart */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6 }}
          >
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle>Tasks Completed This Week</CardTitle>
                <CardDescription>
                  Daily task completion breakdown
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={weeklyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" stroke="#6b7280" />
                    <YAxis stroke="#6b7280" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "white",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="tasks" fill="#10b981" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </motion.div>

          {/* Subject Distribution */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.7 }}
          >
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle>Study Time by Subject</CardTitle>
                <CardDescription>
                  Distribution of your study hours across subjects
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={subjectData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) =>
                        `${name} ${(percent * 100).toFixed(0)}%`
                      }
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {subjectData.map((entry: any, index: number) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.color || COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-4 space-y-2">
                  {subjectData.map((item: any, index: number) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{
                            backgroundColor:
                              item.color || COLORS[index % COLORS.length],
                          }}
                        />
                        <span>{item.name}</span>
                      </div>
                      <span className="font-medium">{item.value.toFixed(1)}h</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
        <Navigation />
      </div>
    </div>
  );
}

