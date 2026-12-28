import { useCallback, useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import PageLoader from '../../components/PageLoader.jsx'
import useDocumentMeta from '../../hooks/useDocumentMeta.js'
import { api } from '../../utils/api.js'
import { indiaDay } from '../../utils/indiaDay.js'
import { toDateString } from '../../utils/toDateString.js'
import AppointmentDetails from './AppointmentDetails.jsx'
import Appointments from './Appointments.jsx'
import Login from './Login.jsx'
import Overview from './Overview.jsx'
import { ErrorMessage } from './ui.jsx'

const startFilters = () => ({ from: toDateString(indiaDay(0)), to: '', status: '', q: '', page: 1 })

export default function Admin() {
  // undefined while checking the session, null when signed out.
  const [admin, setAdmin] = useState(undefined)
  const [error, setError] = useState('')
  // Kept here so the list is unchanged when coming back from an appointment.
  // Not in the address bar: searches contain patient names and phones.
  const [filters, setFilters] = useState(startFilters)

  useDocumentMeta({ title: 'Admin', description: 'Clinic administration.', path: '/admin', noindex: true })

  useEffect(() => {
    api('/auth/me')
      .then((result) => setAdmin(result.admin))
      .catch((failure) => {
        setAdmin(null)
        if (failure.status !== 401) setError(failure.message)
      })
  }, [])

  const request = useCallback(async (path, options) => {
    try {
      return await api(path, options)
    } catch (failure) {
      if (failure.status === 403) {
        // Signed in again in another tab: fetch the new token and repeat once.
        await api('/auth/me')
        return api(path, options)
      }
      if (failure.status === 401) {
        setAdmin(null)
        setError('Your session has ended. Please sign in again.')
      }
      throw failure
    }
  }, [])

  const logout = async () => {
    setError('')
    try {
      await request('/auth/logout', { method: 'POST' })
      setAdmin(null)
      setFilters(startFilters())
    } catch (failure) {
      if (failure.status !== 401) setError(failure.message)
    }
  }

  if (admin === undefined) return <PageLoader />

  if (!admin) {
    return (
      <Login
        notice={error}
        onLogin={(signedIn) => {
          setError('')
          setAdmin(signedIn)
        }}
      />
    )
  }

  const navClass = ({ isActive }) =>
    `rounded-full px-4 py-2 text-sm font-label font-semibold transition-colors ${
      isActive ? 'bg-clinic-navy text-white' : 'text-clinic-navy hover:bg-clinic-fog'
    }`

  return (
    <div className="min-h-screen bg-clinic-fog">
      <header className="border-b border-clinic-mist bg-white">
        <div className="container-clinic flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
          <span className="font-display text-lg font-semibold text-clinic-navy">Clinic Admin</span>
          <nav aria-label="Admin" className="order-last flex w-full gap-2 sm:order-none sm:w-auto">
            <NavLink to="/admin" end className={navClass}>Overview</NavLink>
            <NavLink to="/admin/appointments" className={navClass}>Appointments</NavLink>
          </nav>
          <button
            type="button"
            onClick={logout}
            className="ml-auto inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-label font-semibold text-clinic-navy hover:bg-clinic-fog"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </header>

      <main id="main-content" className="container-clinic space-y-6 py-8 md:py-10">
        <ErrorMessage>{error}</ErrorMessage>
        <Routes>
          <Route index element={<Overview request={request} />} />
          <Route path="appointments" element={<Appointments request={request} filters={filters} setFilters={setFilters} />} />
          <Route path="appointments/:id" element={<AppointmentDetails request={request} />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </div>
  )
}
