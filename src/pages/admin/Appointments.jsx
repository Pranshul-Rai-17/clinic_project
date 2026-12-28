import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import Button from '../../components/Button.jsx'
import { AppointmentList, ErrorMessage, fieldClass, labelClass } from './ui.jsx'

const EMPTY = { from: '', to: '', status: '', q: '', page: 1 }

export default function Appointments({ request, filters, setFilters }) {
  const [search, setSearch] = useState(filters.q)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    // In the body, not the address: addresses are logged, and this can hold a name or phone.
    const body = Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
    setError('')
    request('/appointments/search', { method: 'POST', body })
      .then((result) => active && setData(result))
      .catch((failure) => {
        if (!active) return
        setData(null)
        setError(failure.message)
      })
    return () => {
      active = false
    }
  }, [request, filters])

  const change = (changes) => setFilters({ ...filters, page: 1, ...changes })

  return (
    <>
      <h1 className="text-3xl font-semibold">Appointments</h1>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          change({ q: search.trim() })
        }}
        className="grid gap-4 rounded-clinic border border-clinic-mist bg-white p-5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1.6fr]"
      >
        <div>
          <label htmlFor="from" className={labelClass}>From</label>
          <input id="from" type="date" value={filters.from} onChange={(e) => change({ from: e.target.value })} className={fieldClass} />
        </div>
        <div>
          <label htmlFor="to" className={labelClass}>To</label>
          <input id="to" type="date" value={filters.to} onChange={(e) => change({ to: e.target.value })} className={fieldClass} />
        </div>
        <div>
          <label htmlFor="status" className={labelClass}>Status</label>
          <select id="status" value={filters.status} onChange={(e) => change({ status: e.target.value })} className={fieldClass}>
            <option value="">All</option>
            {['Pending', 'Confirmed', 'Completed', 'Cancelled'].map((status) => <option key={status}>{status}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="q" className={labelClass}>Name or phone</label>
          <div className="flex gap-2">
            <input id="q" type="search" value={search} minLength={2} maxLength={100} onChange={(e) => setSearch(e.target.value)} className={fieldClass} />
            <button type="submit" aria-label="Search" className="shrink-0 rounded-xl bg-clinic-navy px-4 text-white hover:bg-clinic-blue">
              <Search size={18} />
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setSearch('')
            setFilters(EMPTY)
          }}
          className="w-fit text-sm font-label font-semibold text-clinic-blue underline underline-offset-4"
        >
          Clear filters and show all dates
        </button>
      </form>

      <ErrorMessage>{error}</ErrorMessage>
      {!data && !error && <p className="text-clinic-ink/70">Loading…</p>}
      {data && (
        <>
          <p aria-live="polite" className="text-sm text-clinic-ink/70">
            {data.total} {data.total === 1 ? 'appointment' : 'appointments'}, page {data.page} of {data.pages}
          </p>
          <AppointmentList appointments={data.appointments} empty="No appointments match these filters." />
          {(data.pages > 1 || data.page > 1) && (
            <nav aria-label="Pages" className="flex justify-between gap-4">
              <Button type="button" variant="outline" disabled={data.page <= 1} onClick={() => change({ page: Math.min(data.page - 1, data.pages) })}>Previous</Button>
              <Button type="button" variant="outline" disabled={data.page >= data.pages} onClick={() => change({ page: data.page + 1 })}>Next</Button>
            </nav>
          )}
        </>
      )}
    </>
  )
}
