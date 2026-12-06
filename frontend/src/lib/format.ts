import type { Message } from "../types/chat";

export const senderIdOf = (message: Message) =>
  typeof message.senderId === "string" ? message.senderId : message.senderId._id;

export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?";

export const isSameDay = (a: string, b: string) => new Date(a).toDateString() === new Date(b).toDateString();

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

const daysAgo = (iso: string) => {
  const startOfToday = new Date().setHours(0, 0, 0, 0);
  return Math.ceil((startOfToday - new Date(iso).setHours(0, 0, 0, 0)) / 86_400_000);
};

export const formatDay = (iso: string) => {
  const ago = daysAgo(iso);
  if (ago === 0) return "Today";
  if (ago === 1) return "Yesterday";
  const date = new Date(iso);
  const otherYear = date.getFullYear() !== new Date().getFullYear();
  return date.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short", ...(otherYear ? { year: "numeric" } : {}) });
};

export const formatListTime = (iso?: string) => {
  if (!iso) return "";
  const ago = daysAgo(iso);
  if (ago === 0) return formatTime(iso);
  if (ago === 1) return "Yesterday";
  return new Date(iso).toLocaleDateString([], ago < 7 ? { weekday: "short" } : { day: "numeric", month: "short" });
};

// Stable soft color per person, so the same name always gets the same avatar tint.
export const avatarTone = (name: string) =>
  [...name].reduce((hash, ch) => ((hash << 5) + hash + ch.charCodeAt(0)) >>> 0, 5381) % 5;
