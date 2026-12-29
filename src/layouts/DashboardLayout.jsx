import { useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'
import { clearSession } from '../api/client'

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [searchText, setSearchText] = useState('')
  const navigate = useNavigate()

  function logout() {
    clearSession()
    toast.info('You have been logged out.')
    navigate('/login')
  }

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-is-collapsed' : ''}`}>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} onLogout={logout} collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      <div className="app-content">
        <Navbar onMenu={() => setSidebarOpen(true)} onSearch={setSearchText} />
        <main className="page-content"><Outlet context={{ searchText }} /></main>
        <footer className="app-footer"><span>SecureScan</span><span>API-backed scans · Dashboard overview includes sample metrics</span></footer>
      </div>
    </div>
  )
}
