import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import DashboardLayout from './layouts/DashboardLayout'
import { hasSession } from './api/client'

const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const ScanWebsite = lazy(() => import('./pages/ScanWebsite'))
const VulnerabilityResults = lazy(() => import('./pages/VulnerabilityResults'))
const ScanHistory = lazy(() => import('./pages/ScanHistory'))
const SecurityRecommendations = lazy(() => import('./pages/SecurityRecommendations'))
const Settings = lazy(() => import('./pages/Settings'))

function ProtectedLayout() {
  const location = useLocation()
  const [authenticated, setAuthenticated] = useState(hasSession)
  useEffect(() => {
    const expireSession = () => setAuthenticated(false)
    window.addEventListener('securescan:session-expired', expireSession)
    return () => window.removeEventListener('securescan:session-expired', expireSession)
  }, [])
  return authenticated
    ? <DashboardLayout />
    : <Navigate to="/login" replace state={{ from: location }} />
}

export default function App() {
  return (
    <>
      <Suspense fallback={<div className="route-loading">Loading SecureScan…</div>}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/scan" element={<ScanWebsite />} />
            <Route path="/vulnerabilities" element={<VulnerabilityResults />} />
            <Route path="/scan-history" element={<ScanHistory />} />
            <Route path="/recommendations" element={<SecurityRecommendations />} />
            <Route path="/reports" element={<Navigate to="/scan-history" replace />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
      <ToastContainer position="top-right" autoClose={3000} theme="light" />
    </>
  )
}
