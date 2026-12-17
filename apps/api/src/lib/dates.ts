// India Standard Time is UTC+5:30 all year (no daylight saving).
const IST_OFFSET_MS = 330 * 60 * 1000;

// Start and end of "today" in India, as UTC instants for the database
export function istTodayRange(now = new Date()) {
  const istNow = new Date(now.getTime() + IST_OFFSET_MS);
  const startIst = Date.UTC(
    istNow.getUTCFullYear(),
    istNow.getUTCMonth(),
    istNow.getUTCDate(),
  );
  const start = new Date(startIst - IST_OFFSET_MS);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

// First instant of the current month in India, as a UTC instant
export function istMonthStart(now = new Date()) {
  const istNow = new Date(now.getTime() + IST_OFFSET_MS);
  return new Date(
    Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), 1) - IST_OFFSET_MS,
  );
}
