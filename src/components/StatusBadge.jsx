import { translations } from '../data/translations'

const STYLES = {
  Pending: 'bg-[#FBF0D9] text-[#7A4B00]',
  Confirmed: 'bg-[#E3F0E7] text-[#1F5C3D]',
  Completed: 'bg-[#E8EAF4] text-indigo',
  Cancelled: 'bg-[#F8E6E4] text-[#8A1C1C]',
}

export default function StatusBadge({ status, language = 'en' }) {
  return (
    <span className={`inline-flex w-fit rounded px-2.5 py-0.5 text-sm font-label font-semibold ${STYLES[status] ?? 'bg-stone'}`}>
      {translations[language][`status${status}`] ?? status}
    </span>
  )
}
