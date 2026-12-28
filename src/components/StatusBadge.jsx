import { translations } from '../data/translations'

const STYLES = {
  Pending: 'bg-amber-100 text-amber-900',
  Confirmed: 'bg-teal-100 text-teal-900',
  Completed: 'bg-sky-100 text-sky-900',
  Cancelled: 'bg-red-100 text-red-900',
}

export default function StatusBadge({ status, language = 'en' }) {
  return (
    <span className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-label font-semibold ${STYLES[status] ?? 'bg-clinic-mist'}`}>
      {translations[language][`status${status}`] ?? status}
    </span>
  )
}
