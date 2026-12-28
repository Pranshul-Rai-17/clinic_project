import { Link } from 'react-router-dom'
import StatusBadge from '../../components/StatusBadge.jsx'
import { formatDate } from '../../utils/formatDate.js'

export const fieldClass =
  'w-full rounded-xl border border-clinic-mist bg-white px-4 py-3 text-base text-clinic-ink focus:border-clinic-teal focus:outline-none focus:ring-2 focus:ring-clinic-teal/20'

export const labelClass = 'mb-1.5 block text-sm font-label font-medium text-clinic-navy'

export function ErrorMessage({ children }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      {children}
    </p>
  )
}

export function AppointmentList({ appointments, empty }) {
  if (appointments.length === 0) {
    return <p className="rounded-clinic border border-clinic-mist bg-white p-8 text-center text-clinic-ink/70">{empty}</p>
  }

  return (
    <ul className="divide-y divide-clinic-mist overflow-hidden rounded-clinic border border-clinic-mist bg-white">
      {appointments.map((a) => (
        <li key={a._id}>
          <Link
            to={`/admin/appointments/${a._id}`}
            className="grid gap-x-4 gap-y-1 px-5 py-4 transition-colors hover:bg-clinic-fog focus-visible:-outline-offset-2 md:grid-cols-[1.4fr_1fr_1.2fr_6rem] md:items-center"
          >
            <span className="min-w-0 break-words font-label font-semibold text-clinic-navy">{a.patientName}</span>
            <span className="text-sm text-clinic-ink/80">{a.phone}</span>
            <span className="text-sm text-clinic-ink/80">
              {formatDate(a.appointmentDate)}, {a.slot ?? 'no slot'}
            </span>
            <StatusBadge status={a.status} />
          </Link>
        </li>
      ))}
    </ul>
  )
}
