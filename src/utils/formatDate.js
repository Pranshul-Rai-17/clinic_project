// "2027-02-04" -> "Thu, 4 Feb 2027". Read as UTC so no timezone can shift the day.
export function formatDate(dateString, language = 'en') {
  const date = new Date(`${dateString}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return String(dateString ?? '—')

  return date.toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: language === 'hi' ? 'long' : 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
