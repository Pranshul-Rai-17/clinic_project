import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Button from '../../components/Button.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import TrackingLink from '../../components/TrackingLink.jsx'
import { formatDate } from '../../utils/formatDate.js'
import { ErrorMessage } from './ui.jsx'

const actionLabel = (from, to) =>
  ({
    Confirmed: from === 'Completed' ? 'Undo completed' : 'Confirm appointment',
    Completed: 'Mark as completed',
    Cancelled: 'Cancel appointment',
    Pending: 'Reactivate as pending',
  })[to]

export default function AppointmentDetails({ request }) {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(null) // 'cancel' or 'link'
  const [token, setToken] = useState(null)

  const load = useCallback(() => request(`/appointments/${id}`).then(setData), [request, id])

  useEffect(() => {
    load().catch((failure) => setError(failure.message))
  }, [load])

  const run = async (action) => {
    setBusy(true)
    setError('')
    setAsking(null)
    try {
      await action()
    } catch (failure) {
      setError(failure.message)
      // Show what is really stored now. The first message matters more.
      if (failure.status !== 401) await load().catch(() => {})
    } finally {
      setBusy(false)
    }
  }

  const changeStatus = (to) =>
    run(async () => {
      const body = { from: data.appointment.status, to }
      setData(await request(`/appointments/${id}/status`, { method: 'PATCH', body }))
    })

  const createLink = () =>
    run(async () => {
      setToken((await request(`/appointments/${id}/tracking-link`, { method: 'POST' })).trackingToken)
    })

  const back = (
    <Link to="/admin/appointments" className="inline-flex items-center gap-2 text-sm font-label font-semibold text-clinic-blue">
      <ArrowLeft size={16} /> All appointments
    </Link>
  )

  if (!data) {
    return (
      <>
        {back}
        <ErrorMessage>{error}</ErrorMessage>
        {!error && <p className="text-clinic-ink/70">Loading…</p>}
      </>
    )
  }

  const { appointment: a, nextStatuses } = data
  const details = [
    ['Date', formatDate(a.appointmentDate)],
    ['Slot', a.slot ? `${a.slot} (${a.session})` : 'Not recorded'],
    ['Phone', <a key="phone" href={`tel:${a.phone}`} className="text-clinic-blue underline underline-offset-4">{a.phone}</a>],
    ['Email', a.email || 'Not given'],
    ['Age', a.age],
    ['Gender', a.gender],
    ['Existing patient', a.existingPatient ? 'Yes' : 'No'],
    ['Booked on', new Date(a.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })],
  ]

  const confirmBox = (question, yes, action) => (
    <div role="group" aria-label={question} className="rounded-xl border border-red-200 bg-red-50 p-4">
      <p className="text-sm text-red-900">{question}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button type="button" className="!bg-red-700 !px-5 !py-2.5 hover:!bg-red-800" onClick={action}>{yes}</Button>
        <Button type="button" variant="outline" className="!px-5 !py-2.5" autoFocus onClick={() => setAsking(null)}>Go back</Button>
      </div>
    </div>
  )

  return (
    <>
      {back}
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="min-w-0 break-words text-3xl font-semibold">{a.patientName}</h1>
        <span aria-live="polite"><StatusBadge status={a.status} /></span>
      </div>
      <ErrorMessage>{error}</ErrorMessage>

      <section aria-label="Actions" className="space-y-4">
        <div className="flex flex-wrap gap-3">
          {nextStatuses.map((to) => (
            <Button
              key={to}
              type="button"
              variant={to === 'Cancelled' || a.status === 'Completed' ? 'outline' : 'primary'}
              disabled={busy}
              onClick={() => (to === 'Cancelled' ? setAsking('cancel') : changeStatus(to))}
            >
              {actionLabel(a.status, to)}
            </Button>
          ))}
        </div>
        {asking === 'cancel' &&
          confirmBox('Cancel this appointment? The patient will be able to book this session again.', 'Yes, cancel it', () => changeStatus('Cancelled'))}
        {a.status === 'Cancelled' && nextStatuses.length === 0 && (
          <p className="text-sm text-clinic-ink/70">This appointment cannot be reactivated: its date has passed or its details are incomplete.</p>
        )}
      </section>

      <section className="rounded-clinic border border-clinic-mist bg-white p-6">
        <dl className="grid gap-5 sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-sm text-clinic-ink/70">{label}</dt>
              <dd className="mt-0.5 break-words font-label font-medium text-clinic-navy">{value}</dd>
            </div>
          ))}
          <div className="min-w-0 sm:col-span-2">
            <dt className="text-sm text-clinic-ink/70">Reason for visit</dt>
            <dd className="mt-0.5 whitespace-pre-wrap break-words text-clinic-ink">{a.reason}</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-4 rounded-clinic border border-clinic-mist bg-white p-6">
        <h2 className="text-xl font-semibold">Patient tracking link</h2>
        {token ? (
          <>
            <p className="text-sm text-clinic-ink/80">Send this link to the patient. It is shown only once, and any earlier link has stopped working.</p>
            <TrackingLink token={token} />
          </>
        ) : (
          <>
            <p className="text-sm text-clinic-ink/80">Patients receive a private link when they book. Create a new one if it was lost or shared by mistake.</p>
            {asking === 'link' ? (
              confirmBox('Create a new link? The link the patient has now will stop working.', 'Yes, create it', createLink)
            ) : (
              <Button type="button" variant="outline" disabled={busy} onClick={() => setAsking('link')}>Create new link</Button>
            )}
          </>
        )}
      </section>
    </>
  )
}
