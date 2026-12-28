import { useEffect, useState } from 'react'
import { indiaDay } from '../../utils/indiaDay.js'
import { toDateString } from '../../utils/toDateString.js'
import { AppointmentList, ErrorMessage } from './ui.jsx'

const LABELS = { today: 'Today', Pending: 'Pending', Confirmed: 'Confirmed', Completed: 'Completed', Cancelled: 'Cancelled' }

export default function Overview({ request }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const today = toDateString(indiaDay(0))
    Promise.all([request('/appointments/stats'), request(`/appointments?from=${today}&to=${today}`)])
      .then(([{ stats }, list]) => active && setData({ stats, list }))
      .catch((failure) => active && setError(failure.message))
    return () => {
      active = false
    }
  }, [request])

  return (
    <>
      <h1 className="text-3xl font-semibold">Overview</h1>
      <ErrorMessage>{error}</ErrorMessage>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Object.entries(LABELS).map(([key, label]) => (
          <div key={key} className="rounded-clinic border border-clinic-mist bg-white p-5">
            <dt className="text-sm text-clinic-ink/70">{label}</dt>
            <dd className="mt-1 text-3xl font-label font-semibold tabular-nums text-clinic-navy">{data ? data.stats[key] : '–'}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-clinic-ink/70">Today leaves out cancelled appointments. The other counts cover all dates.</p>

      <h2 className="pt-2 text-2xl font-semibold">Today&apos;s appointments</h2>
      {!data && !error && <p className="text-clinic-ink/70">Loading…</p>}
      {data && <AppointmentList appointments={data.list.appointments} empty="No appointments today." />}
      {data && data.list.total > data.list.appointments.length && (
        <p className="text-sm text-clinic-ink/70">
          Showing the first {data.list.appointments.length} of {data.list.total}. See Appointments for the rest.
        </p>
      )}
    </>
  )
}
