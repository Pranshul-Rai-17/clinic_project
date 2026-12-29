import { timings } from '../data/clinicInfo.js'
import { indiaDay } from '../utils/indiaDay.js'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../data/translations'

/** Clinic timetable with today's row marked. `light` renders on dark backgrounds. */
export default function ClinicHours({ light = false }) {
  const { language } = useLanguage()
  const t = translations[language]
  const todayIndex = indiaDay(0).getDay() === 0 ? 1 : 0

  return (
    <dl className={`border-t ${light ? 'border-white/25' : 'border-line'}`}>
      {timings.map((row, i) => (
        <div
          key={row.days}
          className={`flex items-baseline justify-between gap-6 border-b py-3 ${light ? 'border-white/25' : 'border-line'}`}
        >
          <dt className="font-semibold">
            {t.timingDays[i]}
            {i === todayIndex && (
              <span className={`block text-sm ${light ? 'text-white/80' : 'text-madder'}`}>{t.todayLabel}</span>
            )}
          </dt>
          <dd className="text-right">
            {row.slots.map((slot) => (
              <span key={slot} className="block whitespace-nowrap">{slot}</span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  )
}
