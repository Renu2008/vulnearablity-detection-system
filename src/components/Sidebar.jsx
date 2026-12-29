import { Gauge, History, Lightbulb, LogOut, ScanLine, Settings, Shield, ShieldAlert, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: Gauge },
  { to: '/scan', label: 'Scan website', icon: ScanLine },
  { to: '/vulnerabilities', label: 'Vulnerabilities', icon: ShieldAlert },
  { to: '/scan-history', label: 'Scan history', icon: History },
  { to: '/recommendations', label: 'Recommendations', icon: Lightbulb },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar({ open, onClose, onLogout, collapsed, onToggle }) {
  return (
    <>
      {open && <button className="mobile-sidebar-scrim" aria-label="Close navigation" onClick={onClose} />}
      <aside className={`sidebar ${open ? 'sidebar-open' : ''} ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <div className="sidebar-brand">
          <NavLink to="/dashboard" className="brand-lockup" onClick={onClose}><span className="brand-icon"><Shield size={20} /></span><span className="brand-name">Secure<span>Scan</span></span></NavLink>
          <button className="sidebar-close icon-button" aria-label="Close navigation" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="nav-section-label">Workspace</div>
        <nav className="sidebar-nav">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} title={collapsed ? label : undefined} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={onClose}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          {!collapsed && <div className="plan-card"><span className="plan-chip">ACCOUNT WORKSPACE</span><strong>Security overview</strong><small>User-scoped scan activity</small></div>}
          <button className="sidebar-link logout-link" onClick={onLogout}><LogOut size={18} /><span>Log out</span></button>
          <button className="collapse-toggle" onClick={onToggle}>{collapsed ? 'Expand sidebar' : 'Collapse sidebar'} <span>{collapsed ? '›' : '‹'}</span></button>
        </div>
      </aside>
    </>
  )
}
