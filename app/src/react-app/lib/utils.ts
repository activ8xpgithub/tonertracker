// Shared color class for toner cards
export function getColorClass(color: string): string {
  switch (color.toLowerCase()) {
    case "cyan": return "bg-cyan-500/30 border-cyan-400/50";
    case "magenta": return "bg-pink-500/30 border-pink-400/50";
    case "yellow": return "bg-yellow-500/30 border-yellow-400/50";
    case "black": return "bg-gray-600/40 border-gray-400/50";
    default: return "bg-white/5 border-white/10";
  }
}

// Extract numeric core from model name for fuzzy matching
export function normalizeModel(model: string): string {
  const match = model.match(/(\d{3,4})/);
  return match ? match[1] : model.toLowerCase();
}

// Fuzzy-match a copier model against inventory model_compatibility
export function modelsMatch(a: string, b: string): boolean {
  const na = normalizeModel(a);
  const nb = normalizeModel(b);
  return na.includes(nb) || nb.includes(na) ||
    a.toLowerCase().includes(b.toLowerCase()) ||
    b.toLowerCase().includes(a.toLowerCase());
}

// Reusable glass card style
export const glassCard = {
  background: "rgba(255, 255, 255, 0.04)",
  border: "1px solid rgba(255, 255, 255, 0.1)",
  boxShadow: "0 4px 16px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
} as const;

// Elevated glass card (headers, primary actions)
export const glassCardElevated = {
  background: "rgba(255, 255, 255, 0.04)",
  border: "1px solid rgba(255, 255, 255, 0.1)",
  boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1)",
} as const;

// Subtle glass card (inputs, secondary)
export const glassCardSubtle = {
  background: "rgba(255, 255, 255, 0.03)",
  border: "1px solid rgba(255, 255, 255, 0.08)",
  boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.05)",
} as const;

// Color style map for overview/activity badges
export const colorStyles: Record<string, { bg: string; text: string; border: string }> = {
  cyan: { bg: "bg-cyan-500/20", text: "text-cyan-400", border: "border-cyan-500/30" },
  magenta: { bg: "bg-pink-500/20", text: "text-pink-400", border: "border-pink-500/30" },
  yellow: { bg: "bg-yellow-500/20", text: "text-yellow-400", border: "border-yellow-500/30" },
  black: { bg: "bg-gray-500/20", text: "text-gray-400", border: "border-gray-500/30" },
};

export function getColorStyle(color: string) {
  return colorStyles[color.toLowerCase()] || colorStyles.black;
}

// Date formatting helpers
export function fmtDate(d: string) {
  const dt = new Date(d + (d.endsWith("Z") ? "" : "Z"));
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function fmtDateShort(d: string) {
  const dt = new Date(d + (d.endsWith("Z") ? "" : "Z"));
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function fmtTime(d: string) {
  const dt = new Date(d + (d.endsWith("Z") ? "" : "Z"));
  return dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// Work order priority colors
export function priorityColor(p: string) {
  switch (p) {
    case "high": return { bg: "bg-red-500/15", text: "text-red-400", border: "border-red-500/30" };
    case "low": return { bg: "bg-blue-500/15", text: "text-blue-400", border: "border-blue-500/30" };
    default: return { bg: "bg-amber-500/15", text: "text-amber-400", border: "border-amber-500/30" };
  }
}

// Work order status styles
export function statusStyle(s: string) {
  return s === "open"
    ? { bg: "bg-amber-500/15", text: "text-amber-400", label: "Open", border: "border-amber-500/30" }
    : { bg: "bg-emerald-500/15", text: "text-emerald-400", label: "Closed", border: "border-emerald-500/30" };
}
