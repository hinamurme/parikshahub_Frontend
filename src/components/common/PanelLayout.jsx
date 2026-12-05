import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Activity, Bell, ChevronDown, ClipboardList, LogOut, CreditCard, FileText, Gauge, GraduationCap, Landmark, Menu, Settings, Shield, Users, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { pagePath, pageRequires } from '../../config/panels'
import { getHealth } from '../../services/api'

const panelIcons = { admin: Shield, candidate: GraduationCap, operations: ClipboardList, finance: CreditCard, scanning: FileText, results: Gauge, notifications: Bell, department: Landmark, centre: Landmark }
function navIcon(label) {
  const text = label.toLowerCase()
  if (text.includes('dashboard')) return Gauge
  if (text.includes('candidate') || text.includes('user')) return Users
  if (text.includes('payment') || text.includes('finance')) return CreditCard
  if (text.includes('exam') || text.includes('allocation') || text.includes('shift')) return ClipboardList
  if (text.includes('result') || text.includes('mark') || text.includes('merit')) return FileText
  if (text.includes('system') || text.includes('setting') || text.includes('role')) return Settings
  return Activity
}

export default function PanelLayout({ config }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, allowed, logout, can, roleConfigurations, activeRole, switchRole } = useAuth()
  // Only the pages this user's permissions allow appear in the menu.
  const visiblePages = config.pages.filter(page => can(pageRequires(config, page)))
  const [mobileOpen, setMobileOpen] = useState(false)
  const [health, setHealth] = useState({ ok: null, checkedAt: null })
  useEffect(() => {
    let active = true
    const check = () => getHealth().then(() => true).catch(() => false).then(ok => active && setHealth({ ok, checkedAt: new Date() }))
    check()
    const timer = setInterval(check, 30000)
    return () => { active = false; clearInterval(timer) }
  }, [])
  const current = allowed.find(item => item.base === config.base)?.name || allowed[0]?.name || ''
  const initials = (user?.fullName || current).split(' ').map(word => word[0]).join('').slice(0, 2).toUpperCase()
  const Icon = panelIcons[config.key] || Activity
  return <div className="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased">
    <aside className={`fixed inset-y-0 left-0 z-20 flex w-[250px] flex-col bg-[#101e39] text-slate-300 max-[1000px]:w-[220px] max-[700px]:w-[255px] max-[700px]:-translate-x-full max-[700px]:transition-transform ${mobileOpen ? 'max-[700px]:translate-x-0' : ''}`}>
      <Link to={config.base} className="flex h-[72px] items-center gap-3 border-b border-slate-700 px-5 text-white no-underline"><span className="grid size-8 place-items-center rounded-lg bg-blue-700"><Icon size={19} /></span><span><b className="block font-display text-[15px] font-bold">ParikshaHub</b><small className="mt-0.5 block text-[8px] tracking-widest text-slate-400">EXAMINATION PLATFORM</small></span><button className="ml-auto hidden border-0 bg-transparent text-slate-300 max-[700px]:grid" onClick={event => { event.preventDefault(); setMobileOpen(false) }} aria-label="Close menu"><X size={18} /></button></Link>
      <div className="px-5 pb-2 pt-6 text-[9px] font-bold tracking-widest text-slate-400">WORKSPACE</div>
      <nav className="overflow-auto px-2">{visiblePages.map(page => { const ItemIcon = navIcon(page); const href = pagePath(config, page); const active = location.pathname === href; return <Link key={page} to={href} onClick={() => setMobileOpen(false)} className={`relative my-0.5 flex h-9 items-center gap-2.5 rounded-md px-3 text-xs no-underline hover:bg-slate-800 hover:text-white ${active ? 'bg-blue-800 font-semibold text-white' : 'text-slate-300'}`}><ItemIcon size={16} /><span>{page}</span>{active && <i className="absolute right-2.5 size-1 rounded-full bg-blue-300" />}</Link> })}</nav>
      <div className="mt-auto px-3 pb-4 pt-4"><div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 p-3"><span className={`size-2 rounded-full ring-4 ${health.ok === false ? 'bg-rose-400 ring-rose-900' : health.ok ? 'bg-emerald-400 ring-emerald-900' : 'bg-slate-400 ring-slate-700'}`} /><span><b className="block text-[10px] font-semibold text-white">{health.ok === null ? 'Checking backend…' : health.ok ? 'All systems operational' : 'Backend unreachable'}</b><small className="mt-1 block text-[9px] text-slate-400">{health.checkedAt ? `Last checked ${health.checkedAt.toLocaleTimeString()}` : 'Checking now'}</small></span></div><button className="flex w-full justify-between border-0 bg-transparent px-1 pt-3 text-left text-[11px] text-slate-400" onClick={() => window.alert('Help centre is available in the full product.')}>Help & support <span>↗</span></button></div>
    </aside>
    <main className="ml-[250px] min-h-screen max-[1000px]:ml-[220px] max-[700px]:ml-0"><header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-[30px] max-[1000px]:px-5 max-[700px]:h-14 max-[700px]:px-3.5"><button className="hidden border-0 bg-transparent text-slate-600 max-[700px]:grid" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle navigation"><Menu size={20} /></button><div className="ml-0 flex items-center gap-2.5 text-xs max-[700px]:ml-3 max-[700px]:mr-auto"><span className="text-slate-400 max-[700px]:hidden">Platform</span><span className="text-slate-300 max-[700px]:hidden">/</span><b className="font-semibold text-slate-700">{roleConfigurations.find(role => role.code === activeRole)?.panelName || config.name}</b></div><div className="flex items-center gap-4 max-[700px]:gap-2"><button className="relative grid size-8 place-items-center rounded-md border-0 bg-transparent text-slate-500 hover:bg-slate-100" aria-label="Sign out" title="Sign out" onClick={() => { logout(); navigate('/login') }}><LogOut size={18} /></button><span className="h-6 w-px bg-slate-200" />{roleConfigurations.length > 1 && <label className="flex items-center gap-1 text-[10px] text-slate-500">Role<select aria-label="Switch active role" className="max-w-32 border-0 bg-transparent text-[11px] font-semibold text-slate-700" value={activeRole} onChange={async (event) => { try { navigate(await switchRole(event.target.value)) } catch (error) { window.alert(error.message) } }}>{roleConfigurations.map(role => <option key={role.code} value={role.code}>{role.name}</option>)}</select></label>}<label className="relative flex items-center gap-2 text-slate-600"><span className="grid size-7 place-items-center rounded-full bg-blue-50 text-[9px] font-bold text-blue-800">{initials}</span><span className="text-[11px] font-semibold text-slate-700 max-[700px]:hidden">{user?.fullName}</span><select aria-label="Switch workspace" className="max-w-36 appearance-none border-0 bg-transparent pr-3 text-[11px] font-semibold text-slate-700 outline-none max-[700px]:max-w-24 max-[700px]:text-[10px]" value={current} onChange={event => navigate(allowed.find(item => item.name === event.target.value).base)}>{allowed.map(item => <option key={item.base} value={item.name}>{item.name}</option>)}</select><ChevronDown size={14} className="pointer-events-none absolute right-0 text-slate-400" /></label></div></header>
      <div className="mx-auto max-w-[1600px] px-[30px] pt-6 max-[1000px]:px-5 max-[700px]:px-3.5 max-[700px]:pt-5"><Outlet /><footer className="mt-5 flex justify-between border-t border-slate-200 py-3 text-[9px] text-slate-400 max-[700px]:flex-col max-[700px]:gap-2"><span>ParikshaHub <span className="px-1">·</span> Examination Management Platform</span><span>Signed in as {user?.email || user?.phone}</span></footer></div>
    </main>
    {mobileOpen && <button className="fixed inset-0 z-10 border-0 bg-slate-900/40 max-[700px]:block" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}
  </div>
}
