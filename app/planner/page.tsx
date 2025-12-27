"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { motion } from "framer-motion";
import { Calendar, Plus, Clock, X, BookOpen, CalendarDays, Timer, Flag } from "lucide-react";
import { format, startOfWeek, addDays, isSameDay } from "date-fns";
import { formatDuration } from "@/lib/utils";
import { Navigation } from "@/components/navigation";
import { demoApi } from "@/lib/demo-api";
import { useDemoData } from "@/hooks/use-demo-data";
import { demoStore } from "@/lib/demo-store";

export default function PlannerPage() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showAddTask, setShowAddTask] = useState(false);
  const queryClient = useQueryClient();
  const { demoSubjects, isDemo } = useDemoData();
  const { data: session } = useSession();

  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const { data: subjects, refetch: refetchSubjects } = useQuery({
    queryKey: ["subjects"],
    queryFn: async () => {
      if (isDemo) {
        // In demo mode, get all subjects for the current user
        const user = demoStore.getUser();
        if (user) {
          const allSubjects = demoStore.getSubjects();
          return allSubjects.filter((s) => s.userId === user.id);
        }
        return [];
      }
      const res = await fetch("/api/subjects");
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });

  const { data: tasks, isLoading: tasksLoading, refetch: refetchTasks } = useQuery({
    queryKey: ["tasks", selectedDate.toISOString()],
    queryFn: async () => {
      if (isDemo) {
        // In demo mode, get tasks directly from localStorage
        const user = demoStore.getUser();
        if (!user) return [];
        
        const allTasks = demoStore.getTasks().filter((t) => t.userId === user.id);
        const allSubjects = demoStore.getSubjects();
        
        const targetDate = new Date(selectedDate);
        targetDate.setHours(0, 0, 0, 0);
        
        // Filter tasks for selected date and attach subject data
        const dateTasks = allTasks
          .filter((t) => {
            const taskDate = new Date(t.scheduledDate);
            taskDate.setHours(0, 0, 0, 0);
            return taskDate.getTime() === targetDate.getTime();
          })
          .map((task) => ({
            ...task,
            subject: allSubjects.find((s) => s.id === task.subjectId),
          }));
        
        return dateTasks;
      }
      const res = await fetch(`/api/tasks?date=${selectedDate.toISOString()}`);
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: 10000, // Cache for 10 seconds (shorter for more updates)
    refetchOnWindowFocus: true,
  });

  const addTaskMutation = useMutation({
    mutationFn: async (data: any) => {
      if (isDemo && session?.user?.id) {
        return await demoApi.createTask(data);
      }
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create task");
      return res.json();
    },
    onSuccess: () => {
      // Invalidate all task queries
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["todayTasks"] }); // Also invalidate dashboard
      // Force immediate refetch
      refetchTasks();
      setShowAddTask(false);
      // Reset form
      const form = document.querySelector('form') as HTMLFormElement;
      if (form) form.reset();
      // Force refresh in demo mode
      if (isDemo && typeof window !== "undefined") {
        // Trigger a custom event to notify dashboard
        window.dispatchEvent(new Event("storage"));
      }
    },
    onError: (error) => {
      console.error("Failed to create task:", error);
      alert("Failed to create task. Please try again.");
    },
  });

  const handleAddTask = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const taskDate = formData.get("taskDate") 
      ? new Date(formData.get("taskDate") as string)
      : selectedDate;
    
    addTaskMutation.mutate({
      title: formData.get("title"),
      description: formData.get("description"),
      subjectId: formData.get("subjectId"),
      scheduledDate: taskDate.toISOString(),
      duration: parseInt(formData.get("duration") as string) || 60,
      priority: formData.get("priority") || "medium",
    });
  };

  // Auto-refresh tasks in demo mode
  useEffect(() => {
    if (isDemo) {
      const handleStorageChange = () => {
        refetchTasks();
      };
      window.addEventListener("storage", handleStorageChange);
      // Also check periodically
      const interval = setInterval(() => {
        refetchTasks();
      }, 5000); // Check every 5 seconds
      
      return () => {
        window.removeEventListener("storage", handleStorageChange);
        clearInterval(interval);
      };
    }
  }, [isDemo, refetchTasks]);

  // Refetch when selected date changes
  useEffect(() => {
    refetchTasks();
  }, [selectedDate, refetchTasks]);

  const tasksForDate = tasks || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-green-50 to-purple-50 p-4 pb-24 md:pb-4">
      <div className="max-w-7xl mx-auto space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold">Study Planner</h1>
              <p className="text-muted-foreground mt-1">
                Organize your study schedule
              </p>
            </div>
            <Button onClick={() => setShowAddTask(!showAddTask)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Task
            </Button>
          </div>
        </motion.div>

        {/* Week Calendar */}
        <Card className="border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="grid grid-cols-7 gap-2">
              {weekDays.map((day) => {
                const isSelected = isSameDay(day, selectedDate);
                const dayTasks = tasks?.filter((task: any) =>
                  isSameDay(new Date(task.scheduledDate), day)
                ) || [];
                return (
                  <button
                    key={day.toISOString()}
                    onClick={() => setSelectedDate(day)}
                    className={`p-4 rounded-lg border transition-all ${
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card hover:bg-muted"
                    }`}
                  >
                    <p className="text-xs font-medium mb-1">
                      {format(day, "EEE")}
                    </p>
                    <p className="text-lg font-bold">{format(day, "d")}</p>
                    {dayTasks.length > 0 && (
                      <div className="mt-2 flex gap-1 justify-center">
                        {dayTasks.slice(0, 3).map((task: any) => (
                          <div
                            key={task.id}
                            className="w-1.5 h-1.5 rounded-full"
                            style={{
                              backgroundColor: task.subject?.color || "#6366f1",
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Add Task Form */}
        {showAddTask && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="border-0 shadow-xl bg-gradient-to-br from-white to-blue-50/30">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl">✨ Add New Task</CardTitle>
                    <CardDescription className="mt-1">
                      Create a new study task for your schedule
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowAddTask(false)}
                    className="rounded-full"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddTask} className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="title" className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4" />
                      Task Title
                    </Label>
                    <Input 
                      id="title" 
                      name="title" 
                      placeholder="e.g., Review Chapter 5, Solve Math Problems"
                      className="h-11"
                      required 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description (Optional)</Label>
                    <textarea
                      id="description"
                      name="description"
                      rows={3}
                      className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                      placeholder="Add any additional notes or details..."
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="subjectId" className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4" />
                        Subject
                      </Label>
                      {subjects && subjects.length > 0 ? (
                        <div className="space-y-2">
                          <select
                            id="subjectId"
                            name="subjectId"
                            className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                            required
                          >
                            <option value="">Select subject</option>
                            {subjects.map((subject: any) => (
                              <option key={subject.id} value={subject.id}>
                                {subject.name}
                              </option>
                            ))}
                          </select>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              const subjectName = prompt("Enter new subject name:");
                              if (subjectName && subjectName.trim()) {
                                try {
                                  await demoApi.createSubject({ name: subjectName.trim() });
                                  await refetchSubjects();
                                } catch (error) {
                                  console.error("Failed to create subject:", error);
                                  alert("Failed to create subject. Please try again.");
                                }
                              }
                            }}
                            className="text-xs"
                          >
                            + Add New Subject
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-sm text-muted-foreground">
                            No subjects found. Add a subject to get started.
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={async () => {
                              const subjectName = prompt("Enter subject name:");
                              if (subjectName && subjectName.trim()) {
                                try {
                                  await demoApi.createSubject({ name: subjectName.trim() });
                                  await refetchSubjects();
                                } catch (error) {
                                  console.error("Failed to create subject:", error);
                                  alert("Failed to create subject. Please try again.");
                                }
                              }
                            }}
                          >
                            Add Your First Subject
                          </Button>
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="duration" className="flex items-center gap-2">
                        <Timer className="w-4 h-4" />
                        Duration (minutes)
                      </Label>
                      <Input
                        id="duration"
                        name="duration"
                        type="number"
                        min="15"
                        step="15"
                        defaultValue="60"
                        className="h-11"
                        required
                      />
                      <p className="text-xs text-muted-foreground">Recommended: 25-90 minutes</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="taskDate" className="flex items-center gap-2">
                      <CalendarDays className="w-4 h-4" />
                      Date
                    </Label>
                    <Input
                      id="taskDate"
                      name="taskDate"
                      type="date"
                      value={format(selectedDate, "yyyy-MM-dd")}
                      onChange={(e) => {
                        if (e.target.value) {
                          setSelectedDate(new Date(e.target.value));
                        }
                      }}
                      className="h-11"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="priority" className="flex items-center gap-2">
                      <Flag className="w-4 h-4" />
                      Priority
                    </Label>
                    <select
                      id="priority"
                      name="priority"
                      className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      defaultValue="medium"
                    >
                      <option value="low">🟢 Low Priority</option>
                      <option value="medium">🟡 Medium Priority</option>
                      <option value="high">🔴 High Priority</option>
                    </select>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <Button 
                      type="submit" 
                      disabled={addTaskMutation.isPending}
                      className="flex-1 h-11 text-base font-semibold"
                    >
                      {addTaskMutation.isPending ? (
                        <>⏳ Adding Task...</>
                      ) : (
                        <>✨ Add Task</>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowAddTask(false)}
                      className="h-11 px-6"
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Tasks for Selected Date */}
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle>
              Tasks for {format(selectedDate, "EEEE, MMMM d, yyyy")}
            </CardTitle>
            <CardDescription>
              {tasksForDate.length} task{tasksForDate.length !== 1 ? "s" : ""} scheduled
            </CardDescription>
          </CardHeader>
          <CardContent>
            {tasksLoading ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Loading tasks...</p>
              </div>
            ) : tasksForDate.length > 0 ? (
              <div className="space-y-3">
                {tasksForDate.map((task: any) => (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div
                        className="w-1 h-16 rounded-full"
                        style={{
                          backgroundColor: task.subject?.color || "#6366f1",
                        }}
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{task.title}</p>
                          {task.completed && (
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                              Completed
                            </span>
                          )}
                        </div>
                        {task.description && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {task.description}
                          </p>
                        )}
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{
                                backgroundColor: task.subject?.color || "#6366f1",
                              }}
                            />
                            {task.subject?.name}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDuration(task.duration)}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs ${
                              task.priority === "high"
                                ? "bg-red-100 text-red-700"
                                : task.priority === "medium"
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {task.priority}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {!task.completed && (
                        <Button
                          size="sm"
                          onClick={async () => {
                            try {
                              if (isDemo) {
                                await demoApi.updateTask(task.id, { completed: true });
                                // Trigger storage event
                                if (typeof window !== "undefined") {
                                  window.dispatchEvent(new Event("storage"));
                                }
                              } else {
                                const res = await fetch(`/api/tasks/${task.id}`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ completed: true }),
                                });
                                if (!res.ok) throw new Error("Failed to update task");
                              }
                              queryClient.invalidateQueries({ queryKey: ["tasks"] });
                              queryClient.invalidateQueries({ queryKey: ["todayTasks"] });
                              refetchTasks(); // Force immediate refresh
                            } catch (error) {
                              console.error("Failed to complete task:", error);
                              alert("Failed to mark task as complete. Please try again.");
                            }
                          }}
                        >
                          Complete
                        </Button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                No tasks scheduled for this day. Add a task to get started!
              </p>
            )}
          </CardContent>
        </Card>
        <Navigation />
      </div>
    </div>
  );
}

