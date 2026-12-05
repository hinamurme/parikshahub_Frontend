import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Opens a workspace only for users whose permissions allow it.
export default function ProtectedRoute({ panel, children }) {
  const auth = useAuth()
  if (auth.authLoading) return <main className="grid min-h-screen place-items-center text-sm text-slate-500">Checking your access…</main>
  if (!auth.user) return <Navigate to="/login" replace />
  if (auth.canAccess(panel)) return children
  return <main role="alert" className="grid min-h-screen place-items-center bg-slate-50 p-6 text-center"><section><h1 className="text-xl font-semibold text-slate-900">Access denied</h1><p className="mt-2 text-sm text-slate-600">Your account does not have permission to open this workspace.</p><a className="mt-4 inline-block text-sm font-medium text-blue-700" href={auth.allowed[0]?.base || "/login"}>Return to your workspace</a></section></main>
}
