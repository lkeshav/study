import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function getMotivationalQuote(): string {
  const quotes = [
    "Every expert was once a beginner. Keep going! 🌟",
    "Progress, not perfection. You're doing great! 💪",
    "Small steps every day lead to big achievements. 📚",
    "You're stronger than you think. Keep studying! ✨",
    "Today's effort is tomorrow's success. Keep it up! 🎯",
    "Believe in yourself. You've got this! 💙",
    "Every page you read brings you closer to your goal. 📖",
    "Take it one chapter at a time. You're making progress! 🌱",
  ];
  return quotes[Math.floor(Math.random() * quotes.length)];
}

