"use client";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, RotateCcw, Coffee, Settings, Volume2, VolumeX } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { Navigation } from "@/components/navigation";

type TimerMode = "work" | "shortBreak" | "longBreak";

// Default durations (in seconds)
const DEFAULT_WORK = 25 * 60;
const DEFAULT_SHORT_BREAK = 5 * 60;
const DEFAULT_LONG_BREAK = 15 * 60;

export default function TimerPage() {
  const [workDuration, setWorkDuration] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("timer_work_duration");
      return saved ? parseInt(saved) : DEFAULT_WORK;
    }
    return DEFAULT_WORK;
  });
  const [shortBreakDuration, setShortBreakDuration] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("timer_short_break_duration");
      return saved ? parseInt(saved) : DEFAULT_SHORT_BREAK;
    }
    return DEFAULT_SHORT_BREAK;
  });
  const [longBreakDuration, setLongBreakDuration] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("timer_long_break_duration");
      return saved ? parseInt(saved) : DEFAULT_LONG_BREAK;
    }
    return DEFAULT_LONG_BREAK;
  });

  const [timeLeft, setTimeLeft] = useState(workDuration);
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState<TimerMode>("work");
  const [completedPomodoros, setCompletedPomodoros] = useState(0);
  const [isMuted, setIsMuted] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("timer_muted") === "true";
    }
    return false;
  });
  const [showSettings, setShowSettings] = useState(false);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const tickAudioRef = useRef<HTMLAudioElement | null>(null);
  const alarmAudioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize audio
  useEffect(() => {
    // Create tick sound using Web Audio API
    if (typeof window !== "undefined" && !tickAudioRef.current) {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      tickAudioRef.current = {
        play: () => {
          if (!isMuted) {
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            oscillator.frequency.value = 800; // Tick frequency
            oscillator.type = "sine";
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.1);
          }
        },
      } as any;
    }

    // Create alarm sound
    if (typeof window !== "undefined" && !alarmAudioRef.current) {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      alarmAudioRef.current = {
        play: () => {
          if (!isMuted) {
            // Play a pleasant alarm sound
            const playBeep = (frequency: number, duration: number, delay: number) => {
              setTimeout(() => {
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                oscillator.frequency.value = frequency;
                oscillator.type = "sine";
                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + duration);
              }, delay);
            };
            // Play three beeps
            playBeep(523.25, 0.3, 0); // C5
            playBeep(659.25, 0.3, 400); // E5
            playBeep(783.99, 0.5, 800); // G5
          }
        },
      } as any;
    }
  }, [isMuted]);

  const progressMutation = useMutation({
    mutationFn: async (minutes: number) => {
      const isDemo = !process.env.NEXT_PUBLIC_HAS_DATABASE;
      if (isDemo) {
        const { demoApi } = await import("@/lib/demo-api");
        await demoApi.addProgress({ hoursStudied: minutes / 60 });
      } else {
        await fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ hoursStudied: minutes / 60 }),
        });
      }
    },
  });

  // Save durations to localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("timer_work_duration", workDuration.toString());
      localStorage.setItem("timer_short_break_duration", shortBreakDuration.toString());
      localStorage.setItem("timer_long_break_duration", longBreakDuration.toString());
    }
  }, [workDuration, shortBreakDuration, longBreakDuration]);

  // Save mute state
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("timer_muted", isMuted.toString());
    }
  }, [isMuted]);

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleTimerComplete();
            return 0;
          }
          // Play tick sound every second
          if (tickAudioRef.current && !isMuted) {
            tickAudioRef.current.play();
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, timeLeft, isMuted]);

  const handleTimerComplete = () => {
    setIsRunning(false);
    // Play alarm sound
    if (alarmAudioRef.current) {
      alarmAudioRef.current.play();
    }
    
    if (mode === "work") {
      const newCompleted = completedPomodoros + 1;
      setCompletedPomodoros(newCompleted);
      progressMutation.mutate(workDuration / 60);
      
      // Auto-start break after work session
      if (newCompleted % 4 === 0) {
        setMode("longBreak");
        setTimeLeft(longBreakDuration);
      } else {
        setMode("shortBreak");
        setTimeLeft(shortBreakDuration);
      }
    } else {
      // Break completed, return to work
      setMode("work");
      setTimeLeft(workDuration);
    }
  };

  const toggleTimer = () => {
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    if (mode === "work") {
      setTimeLeft(workDuration);
    } else if (mode === "shortBreak") {
      setTimeLeft(shortBreakDuration);
    } else {
      setTimeLeft(longBreakDuration);
    }
  };

  const switchMode = (newMode: TimerMode) => {
    setIsRunning(false);
    setMode(newMode);
    if (newMode === "work") {
      setTimeLeft(workDuration);
    } else if (newMode === "shortBreak") {
      setTimeLeft(shortBreakDuration);
    } else {
      setTimeLeft(longBreakDuration);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const getCurrentDuration = () => {
    if (mode === "work") return workDuration;
    if (mode === "shortBreak") return shortBreakDuration;
    return longBreakDuration;
  };

  const progress = ((getCurrentDuration() - timeLeft) / getCurrentDuration()) * 100;

  const updateDuration = (newMode: TimerMode, minutes: number) => {
    const seconds = minutes * 60;
    if (newMode === "work") {
      setWorkDuration(seconds);
      if (mode === "work" && !isRunning) {
        setTimeLeft(seconds);
      }
    } else if (newMode === "shortBreak") {
      setShortBreakDuration(seconds);
      if (mode === "shortBreak" && !isRunning) {
        setTimeLeft(seconds);
      }
    } else {
      setLongBreakDuration(seconds);
      if (mode === "longBreak" && !isRunning) {
        setTimeLeft(seconds);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-green-50 to-purple-50 p-4 pb-24 md:pb-4 flex items-center justify-center">
      <div className="max-w-4xl w-full space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="flex items-center justify-center gap-4 mb-2">
            <h1 className="text-3xl font-bold">Focus Timer</h1>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowSettings(!showSettings)}
              className="rounded-full"
            >
              <Settings className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMuted(!isMuted)}
              className="rounded-full"
            >
              {isMuted ? (
                <VolumeX className="w-5 h-5" />
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </Button>
          </div>
          <p className="text-muted-foreground">
            Pomodoro technique for productive study sessions
          </p>
        </motion.div>

        {/* Settings Panel */}
        <AnimatePresence>
          {showSettings && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
              <Card className="border-0 shadow-lg mb-4">
                <CardHeader>
                  <CardTitle>⚙️ Timer Settings</CardTitle>
                  <CardDescription>Customize your timer durations</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="workDuration">Work Duration (minutes)</Label>
                      <Input
                        id="workDuration"
                        type="number"
                        min="1"
                        max="120"
                        value={Math.floor(workDuration / 60)}
                        onChange={(e) => updateDuration("work", parseInt(e.target.value) || 25)}
                        disabled={isRunning}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="shortBreakDuration">Short Break (minutes)</Label>
                      <Input
                        id="shortBreakDuration"
                        type="number"
                        min="1"
                        max="30"
                        value={Math.floor(shortBreakDuration / 60)}
                        onChange={(e) => updateDuration("shortBreak", parseInt(e.target.value) || 5)}
                        disabled={isRunning}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="longBreakDuration">Long Break (minutes)</Label>
                      <Input
                        id="longBreakDuration"
                        type="number"
                        min="1"
                        max="60"
                        value={Math.floor(longBreakDuration / 60)}
                        onChange={(e) => updateDuration("longBreak", parseInt(e.target.value) || 15)}
                        disabled={isRunning}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mode Selector */}
        <Card className="border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex justify-center gap-4">
              <Button
                variant={mode === "work" ? "default" : "outline"}
                onClick={() => switchMode("work")}
                className="flex-1"
                disabled={isRunning}
              >
                Work ({Math.floor(workDuration / 60)}m)
              </Button>
              <Button
                variant={mode === "shortBreak" ? "default" : "outline"}
                onClick={() => switchMode("shortBreak")}
                className="flex-1"
                disabled={isRunning}
              >
                Short Break ({Math.floor(shortBreakDuration / 60)}m)
              </Button>
              <Button
                variant={mode === "longBreak" ? "default" : "outline"}
                onClick={() => switchMode("longBreak")}
                className="flex-1"
                disabled={isRunning}
              >
                Long Break ({Math.floor(longBreakDuration / 60)}m)
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Timer Display */}
        <Card className="border-0 shadow-xl">
          <CardContent className="p-12">
            <div className="flex flex-col items-center space-y-8">
              {/* Circular Progress */}
              <div className="relative w-64 h-64">
                <svg className="transform -rotate-90 w-64 h-64">
                  <circle
                    cx="128"
                    cy="128"
                    r="120"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="none"
                    className="text-muted"
                  />
                  <motion.circle
                    cx="128"
                    cy="128"
                    r="120"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="none"
                    strokeDasharray={2 * Math.PI * 120}
                    strokeDashoffset={2 * Math.PI * 120 * (1 - progress / 100)}
                    strokeLinecap="round"
                    className={`transition-colors ${
                      mode === "work"
                        ? "text-primary"
                        : mode === "shortBreak"
                        ? "text-secondary"
                        : "text-accent"
                    }`}
                    initial={{ strokeDashoffset: 2 * Math.PI * 120 }}
                    animate={{
                      strokeDashoffset: 2 * Math.PI * 120 * (1 - progress / 100),
                    }}
                    transition={{ duration: 1, ease: "linear" }}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.div
                    key={timeLeft}
                    initial={{ scale: 1.1 }}
                    animate={{ scale: 1 }}
                    className="text-center"
                  >
                    <p className="text-5xl font-bold">{formatTime(timeLeft)}</p>
                    <p className="text-sm text-muted-foreground mt-2">
                      {mode === "work"
                        ? "Focus time"
                        : mode === "shortBreak"
                        ? "Take a short break"
                        : "Take a long break"}
                    </p>
                  </motion.div>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center gap-4">
                <Button
                  size="lg"
                  onClick={toggleTimer}
                  className="w-20 h-20 rounded-full"
                >
                  {isRunning ? (
                    <Pause className="w-6 h-6" />
                  ) : (
                    <Play className="w-6 h-6" />
                  )}
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={resetTimer}
                  className="w-20 h-20 rounded-full"
                >
                  <RotateCcw className="w-6 h-6" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-0 shadow-md">
            <CardContent className="p-6 text-center">
              <Coffee className="w-8 h-8 mx-auto mb-2 text-primary" />
              <p className="text-2xl font-bold">{completedPomodoros}</p>
              <p className="text-sm text-muted-foreground">Pomodoros Completed</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-md">
            <CardContent className="p-6 text-center">
              <p className="text-2xl font-bold">
                {Math.floor((completedPomodoros * workDuration) / 60)}
              </p>
              <p className="text-sm text-muted-foreground">Minutes Focused</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-md">
            <CardContent className="p-6 text-center">
              <p className="text-2xl font-bold">
                {Math.floor(completedPomodoros / 4)}
              </p>
              <p className="text-sm text-muted-foreground">Long Breaks Earned</p>
            </CardContent>
          </Card>
        </div>

        {/* Tips */}
        <Card className="border-0 shadow-lg bg-gradient-to-r from-primary/10 to-secondary/10">
          <CardContent className="p-6">
            <h3 className="font-semibold mb-2">💡 Study Tips</h3>
            <ul className="text-sm space-y-1 text-muted-foreground">
              <li>• Focus on one task during each work session</li>
              <li>• Take breaks to recharge your mind</li>
              <li>• After 4 pomodoros, take a longer break</li>
              <li>• Stay hydrated and maintain good posture</li>
              {isMuted && <li>• 🔊 Sounds are muted - click the volume icon to enable</li>}
            </ul>
          </CardContent>
        </Card>
        <Navigation />
      </div>
    </div>
  );
}
