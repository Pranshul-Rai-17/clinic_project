import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { CalendarDays, Clock3, Phone, RefreshCw } from 'lucide-react'
import Button from '../components/Button.jsx'
import SectionTitle from '../components/SectionTitle.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useLanguage } from '../context/LanguageContext'
import { clinic } from '../data/clinicInfo.js'
import { translations } from '../data/translations'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { api } from '../utils/api.js'
import { formatDate } from '../utils/formatDate.js'

const readToken = (hash) => (/^#[a-f0-9]{24}\.[\w-]{43}$/.test(hash) ? hash.slice(1) : null)

export default function Track() {
  const { language } = useLanguage()
  const t = translations[language]
  const { hash } = useLocation()
  const [token, setToken] = useState(() => readToken(hash))
  const [appointment, setAppointment] = useState(null)
  const [problem, setProblem] = useState(token ? null : 'invalid')
  const [loading, setLoading] = useState(false)
  const latest = useRef(0)

  useDocumentMeta({
    title: 'Track Your Appointment',
    description: 'See whether your appointment has been confirmed.',
    path: '/track',
    noindex: true,
  })

  useEffect(() => {
    const next = readToken(hash)
    if (next) setToken(next)
    // "Skip to main content" replaces the token in the address; put it back.
    else if (token) window.history.replaceState(window.history.state, '', `#${token}`)
  }, [hash, token])

  const load = useCallback(async () => {
    if (!token) return
    latest.current += 1
    const request = latest.current
    setLoading(true)

    let result = null
    let failure = null
    try {
      result = (await api('/appointments/track', { method: 'POST', body: { token } })).appointment
    } catch (error) {
      failure = error.status === 404 ? 'invalid' : 'failed'
    }
    if (request !== latest.current) return

    setLoading(false)
    setProblem(failure)
    // After a connection problem, keep showing the last known status.
    if (failure !== 'failed') setAppointment(result)
  }, [token])

  useEffect(() => {
    setAppointment(null)
    load()
    const onVisible = () => {
      if (document.visibilityState === 'visible') load()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      latest.current += 1
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [load])

  return (
    <section className="bg-clinic-fog">
      <div className="container-clinic py-16 md:py-20">
        <SectionTitle eyebrow={t.trackEyebrow} title={t.trackTitle} subtitle={t.trackSubtitle} align="left" />

        <div className="mt-10 max-w-xl rounded-clinic border border-clinic-mist bg-white p-6 shadow-card md:p-9">
          <div aria-live="polite">
            {!appointment && !problem && <p className="text-clinic-ink/70">{t.trackLoading}</p>}
            {problem && (
              <p className={`text-red-700 leading-relaxed ${appointment ? 'mb-5' : ''}`}>
                {problem === 'invalid' ? t.trackInvalid : t.trackFailed}
              </p>
            )}
            {appointment && (
              <>
                <StatusBadge status={appointment.status} language={language} />
                <p className="mt-4 leading-relaxed text-clinic-ink">{t[`track${appointment.status}`]}</p>
                <dl className="mt-6 grid gap-4 border-t border-clinic-mist pt-6 sm:grid-cols-2">
                  <div>
                    <dt className="flex items-center gap-1.5 text-sm text-clinic-ink/70">
                      <CalendarDays size={14} /> {t.appointmentDateLabel}
                    </dt>
                    <dd className="mt-1 font-label font-semibold text-clinic-navy">
                      {formatDate(appointment.appointmentDate, language)}
                    </dd>
                  </div>
                  <div>
                    <dt className="flex items-center gap-1.5 text-sm text-clinic-ink/70">
                      <Clock3 size={14} /> {t.trackSlotLabel}
                    </dt>
                    <dd className="mt-1 font-label font-semibold text-clinic-navy">{appointment.slot}</dd>
                  </div>
                </dl>
              </>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-5">
            {token && problem !== 'invalid' && (
              <Button type="button" variant="outline" icon={RefreshCw} onClick={load} disabled={loading}>
                {t.trackRefresh}
              </Button>
            )}
            <a href={`tel:${clinic.phone}`} className="inline-flex items-center gap-2 text-sm font-label font-semibold text-clinic-navy">
              <Phone size={16} /> {t.trackCall}
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
