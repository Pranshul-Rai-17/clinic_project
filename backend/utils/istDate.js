// Calendar-date helpers for a clinic operating on India Standard Time.

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateString(value) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function istDateString(instant) {
  const ms = instant instanceof Date ? instant.getTime() : Number(instant);

  return new Date(ms + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function todayInIst(now = Date.now()) {
  return istDateString(now);
}

export function tomorrowInIst(now = Date.now()) {
  return addDays(todayInIst(now), 1);
}

export function addDays(dateString, days) {
  const [year, month, day] = dateString.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1, day) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

export function weekdayOfDateString(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function classifyStoredDate(value) {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    return { kind: "invalid" };
  }

  const ms = value.getTime();

  if ((ms + IST_OFFSET_MS) % DAY_MS === 0) {
    return {
      kind: "ist-midnight",
      date: istDateString(ms),
    };
  }

  if (ms % DAY_MS === 0) {
    return {
      kind: "utc-midnight",
      date: new Date(ms).toISOString().slice(0, 10),
    };
  }

  return { kind: "ambiguous" };
}   