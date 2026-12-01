export type ClosingState =
  | { kind: "none" }
  | { kind: "past"; days: number }
  | { kind: "today" }
  | { kind: "tomorrow" }
  | { kind: "future"; days: number };

const DAY = 24 * 60 * 60 * 1000;

function dayNumber(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return Math.round(Date.UTC(year, month - 1, day) / DAY);
}

/** Compares two YYYY-MM-DD keys, so time zones can't shift the day. */
export function closingState(scheduled: string | null, todayKey: string): ClosingState {
  if (!scheduled) return { kind: "none" };
  const diff = dayNumber(scheduled.slice(0, 10)) - dayNumber(todayKey);
  if (diff < 0) return { kind: "past", days: -diff };
  if (diff === 0) return { kind: "today" };
  if (diff === 1) return { kind: "tomorrow" };
  return { kind: "future", days: diff };
}

type Sortable = { scheduled_close_date: string | null; created_at: string };

/** Soonest closing date first (overdue ones on top), then undated, newest first. */
export function sortOpenTables<T extends Sortable>(tables: T[]): T[] {
  return [...tables].sort((a, b) => {
    if (a.scheduled_close_date && b.scheduled_close_date) {
      return a.scheduled_close_date.localeCompare(b.scheduled_close_date);
    }
    if (a.scheduled_close_date) return -1;
    if (b.scheduled_close_date) return 1;
    return b.created_at.localeCompare(a.created_at);
  });
}
