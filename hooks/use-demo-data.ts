"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { demoStore, DemoTask, DemoSubject, DemoProgress, DemoStreak } from "@/lib/demo-store";
import { useSession } from "next-auth/react";

const isDemoMode = () => {
  if (typeof window === "undefined") return false;
  return !process.env.NEXT_PUBLIC_HAS_DATABASE || process.env.NEXT_PUBLIC_HAS_DATABASE === "false";
};

export function useDemoData() {
  const { data: session } = useSession();
  const [demoTasks, setDemoTasks] = useState<DemoTask[]>([]);
  const [demoSubjects, setDemoSubjects] = useState<DemoSubject[]>([]);
  const [demoProgress, setDemoProgress] = useState<DemoProgress[]>([]);
  const [demoStreak, setDemoStreak] = useState<DemoStreak | null>(null);

  const userId = session?.user?.id;
  const isDemo = useMemo(() => isDemoMode(), []);

  const refreshData = useCallback(() => {
    if (isDemo) {
      // In demo mode, use the user from localStorage if session user doesn't match
      const storedUser = demoStore.getUser();
      const effectiveUserId = storedUser?.id || userId;
      
      if (effectiveUserId) {
        setDemoTasks(demoStore.getTasks().filter((t) => t.userId === effectiveUserId));
        setDemoSubjects(demoStore.getSubjects().filter((s) => s.userId === effectiveUserId));
        setDemoProgress(demoStore.getProgress().filter((p) => p.userId === effectiveUserId));
        setDemoStreak(demoStore.getStreak());
      } else {
        // No user at all, clear data
        setDemoTasks([]);
        setDemoSubjects([]);
        setDemoProgress([]);
        setDemoStreak(null);
      }
    }
  }, [isDemo, userId]);

  useEffect(() => {
    refreshData();
    
    // Listen for storage changes (when data is updated in another tab/component)
    if (isDemo && typeof window !== "undefined") {
      const handleStorageChange = () => {
        refreshData();
      };
      window.addEventListener("storage", handleStorageChange);
      return () => window.removeEventListener("storage", handleStorageChange);
    }
  }, [refreshData, isDemo]);

  return { 
    demoTasks, 
    demoSubjects, 
    demoProgress, 
    demoStreak, 
    isDemo,
    refreshData,
  };
}

