// India is UTC+5:30 all year.
const IST_OFFSET_MS = 330 * 60 * 1000

// The calendar day in India, `daysAhead` from today, as a local date for the date picker.
export function indiaDay(daysAhead) {
  const india = new Date(Date.now() + IST_OFFSET_MS)
  return new Date(india.getUTCFullYear(), india.getUTCMonth(), india.getUTCDate() + daysAhead)
}
