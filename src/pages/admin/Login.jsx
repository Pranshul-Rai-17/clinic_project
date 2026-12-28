import { useState } from 'react'
import Button from '../../components/Button.jsx'
import { api } from '../../utils/api.js'
import { ErrorMessage, fieldClass, labelClass } from './ui.jsx'

export default function Login({ notice, onLogin }) {
  const [error, setError] = useState(notice)
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    const { username, password } = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    try {
      const { admin } = await api('/auth/login', { method: 'POST', body: { username, password } })
      onLogin(admin)
    } catch (failure) {
      setError(failure.message)
      setBusy(false)
    }
  }

  return (
    <main id="main-content" className="flex min-h-screen items-center justify-center bg-clinic-fog px-6 py-12">
      <form onSubmit={submit} className="w-full max-w-sm space-y-5 rounded-clinic border border-clinic-mist bg-white p-7 shadow-card">
        <h1 className="text-2xl font-semibold">Clinic Admin</h1>
        <ErrorMessage>{error}</ErrorMessage>
        <div>
          <label htmlFor="username" className={labelClass}>Username</label>
          <input id="username" name="username" required autoComplete="username" autoCapitalize="none" className={fieldClass} />
        </div>
        <div>
          <label htmlFor="password" className={labelClass}>Password</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" className={fieldClass} />
        </div>
        <Button type="submit" disabled={busy} className="w-full">{busy ? 'Signing in…' : 'Sign in'}</Button>
      </form>
    </main>
  )
}
