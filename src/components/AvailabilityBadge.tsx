import type { Availability } from "../types";

const map: Record<Availability, { text: string; cls: string }> = {
  available: { text: "Available today", cls: "bg-fresh-50 text-fresh-700" },
  limited: { text: "Limited stock", cls: "bg-amber-50 text-amber-800" },
  unavailable: { text: "Not available", cls: "bg-slate-100 text-slate-600" },
};

export default function AvailabilityBadge({ status }: { status: Availability }) {
  const { text, cls } = map[status];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${cls}`}>{text}</span>;
}
