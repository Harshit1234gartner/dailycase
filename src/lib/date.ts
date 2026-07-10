// All "daily" logic anchors to IST (UTC+5:30) so the day rolls over at
// midnight India time regardless of server timezone.

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Returns the IST calendar date string (YYYY-MM-DD) for a given instant. */
export function istDateString(date: Date = new Date()): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  return ist.toISOString().slice(0, 10);
}

/** Yesterday's IST date string relative to `date`. */
export function istYesterdayString(date: Date = new Date()): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS - 24 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

/** N days ago in IST. */
export function istDaysAgoString(days: number, date: Date = new Date()): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS - days * 24 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

export function diffDays(a: string, b: string): number {
  return Math.round(
    (new Date(a + "T00:00:00Z").getTime() - new Date(b + "T00:00:00Z").getTime()) /
      (24 * 60 * 60 * 1000)
  );
}
