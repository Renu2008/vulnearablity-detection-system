import { Bell, ChevronDown, Menu, Search, Shield } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

export default function Navbar({ onMenu, onSearch }) {
  const [profileOpen, setProfileOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [name, setName] = useState(localStorage.getItem('securescan_name') || 'SecureScan user')
  const [email, setEmail] = useState(localStorage.getItem('securescan_email') || '')
  useEffect(() => {
    function refreshUser() {
      setName(localStorage.getItem('securescan_name') || 'SecureScan user')
      setEmail(localStorage.getItem('securescan_email') || '')
    }
    window.addEventListener('securescan:user-updated', refreshUser)
    return () => window.removeEventListener('securescan:user-updated', refreshUser)
  }, [])
  return (
    <header className="topbar">
      <button className="icon-button menu-button" aria-label="Open navigation" onClick={onMenu}><Menu size={21} /></button>
      <Link to="/dashboard" className="mobile-brand"><Shield size={19} /> SecureScan</Link>
      <label className="top-search">
        <Search size={17} />
        <input placeholder="Search anything..." aria-label="Search dashboard" onChange={(event) => onSearch?.(event.target.value)} />
        <kbd>⌘ K</kbd>
      </label>
      <div className="topbar-actions">
        <div className="dropdown-anchor">
          <button className="icon-button notification-button" aria-label="Notifications" onClick={() => { setNotificationsOpen(!notificationsOpen); setProfileOpen(false) }}><Bell size={19} /><i /></button>
          {notificationsOpen && <div className="top-dropdown notification-menu"><strong>Notifications</strong><p><span className="notification-dot" /> Review findings from your completed scans.</p><p><span className="notification-dot blue" /> Recommendations are based on detected vulnerability types.</p><Link to="/scan-history" onClick={() => setNotificationsOpen(false)}>Review scan history</Link></div>}
        </div>
        <div className="dropdown-anchor">
          <button className="profile-trigger" onClick={() => { setProfileOpen(!profileOpen); setNotificationsOpen(false) }} aria-expanded={profileOpen}>
            <span className="avatar">{name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span>
            <span className="profile-name">{name}</span><ChevronDown size={15} />
          </button>
          {profileOpen && <div className="top-dropdown profile-menu"><div className="dropdown-user">{name}<small>{email}</small></div><Link to="/settings" onClick={() => setProfileOpen(false)}>Account settings</Link><Link to="/scan-history" onClick={() => setProfileOpen(false)}>My reports</Link></div>}
        </div>
      </div>
    </header>
  )
}
