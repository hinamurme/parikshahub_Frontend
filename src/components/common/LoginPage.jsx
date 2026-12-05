import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { errorMessage } from '../../services/api'

const inputClass = 'h-[38px] rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-normal text-slate-700 outline-none'

export default function LoginPage() {
  const { user, allowed, login, authLoading } = useAuth()
  const navigate = useNavigate()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (authLoading) return <main className="grid min-h-screen place-items-center text-sm text-slate-500">Checking your access…</main>
  if (user && allowed[0]) return <Navigate to={allowed[0].base} replace />

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      navigate(await login(identifier.trim(), password))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return <main className="grid min-h-screen place-items-center bg-slate-100 p-5"><form onSubmit={submit} className="w-full max-w-[390px] rounded-xl border border-slate-200 bg-white p-[30px] shadow-xl"><div className="grid size-[42px] place-items-center rounded-lg bg-blue-50 text-blue-700"><ShieldCheck size={22} /></div><h1 className="mb-1 mt-5 font-display text-[21px] font-bold tracking-tight text-slate-900">Welcome to ParikshaHub</h1><p className="mb-5 text-[11px] leading-relaxed text-slate-500">Sign in with your email or mobile number to open your workspace.</p><label className="mb-3 grid gap-1.5 text-[10px] font-semibold text-slate-600">Email or mobile number<input required autoComplete="username" className={inputClass} value={identifier} onChange={event => setIdentifier(event.target.value)} /></label><label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">Password<input required type="password" autoComplete="current-password" className={inputClass} value={password} onChange={event => setPassword(event.target.value)} /></label>{error && <p className="mt-3 rounded-md bg-rose-50 px-2.5 py-2 text-[10px] text-rose-700">{error}</p>}<button disabled={busy} className="mt-4 inline-flex h-[38px] w-full items-center justify-center gap-2 rounded-md border border-blue-700 bg-blue-700 px-3 text-[11px] font-semibold text-white shadow-sm hover:bg-blue-800 disabled:opacity-60">{busy ? 'Signing in…' : 'Continue to workspace'}</button><p className="mb-0 mt-4 text-center text-[10px] text-slate-500">New candidate? <Link to="/register" className="font-semibold text-blue-700">Register here</Link></p></form></main>
}
