import type { ThermalLevel } from "./derive";

/** Tailwind class fragments per thermal level, reused across the dashboard. */
export const LEVEL_STYLES: Record<
  ThermalLevel,
  { text: string; bg: string; border: string; dot: string; label: string }
> = {
  ok: {
    text: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/30",
    dot: "bg-emerald-400",
    label: "Normal",
  },
  elevated: {
    text: "text-yellow-400",
    bg: "bg-yellow-500/10",
    border: "border-yellow-500/30",
    dot: "bg-yellow-400",
    label: "Elevated",
  },
  high: {
    text: "text-orange-400",
    bg: "bg-orange-500/10",
    border: "border-orange-500/30",
    dot: "bg-orange-400",
    label: "High",
  },
  critical: {
    text: "text-red-400",
    bg: "bg-red-500/10",
    border: "border-red-500/40",
    dot: "bg-red-400",
    label: "Critical",
  },
};

export const ALERT_STYLES: Record<
  "critical" | "high" | "elevated" | "info",
  { text: string; border: string; bg: string }
> = {
  critical: {
    text: "text-red-300",
    border: "border-red-500/40",
    bg: "bg-red-500/10",
  },
  high: {
    text: "text-orange-300",
    border: "border-orange-500/30",
    bg: "bg-orange-500/10",
  },
  elevated: {
    text: "text-yellow-300",
    border: "border-yellow-500/30",
    bg: "bg-yellow-500/10",
  },
  info: {
    text: "text-emerald-300",
    border: "border-emerald-500/30",
    bg: "bg-emerald-500/10",
  },
};
