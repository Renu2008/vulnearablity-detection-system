import { useState } from 'react'
import { Eye, EyeOff, LockKeyhole, Mail, Shield, Sparkles } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { authApi, saveSession } from '../api/client'

export default function Login() {
  const [email, setEmail] = useState(localStorage.getItem('securescan_email') || '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  async function submit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextErrors.email = 'Enter a valid email address.'
    if (password.length < 8) nextErrors.password = 'Password must be at least 8 characters.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setSubmitting(true)
    try {
      const session = await authApi.login({ email: email.trim(), password })
      saveSession(session)
      toast.success('Signed in to SecureScan.')
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-showcase">
        <Link to="/login" className="auth-brand"><span className="brand-icon"><Shield size={20} /></span> Secure<span>Scan</span></Link>
        <div className="auth-showcase-copy">
          <span className="auth-kicker"><Sparkles size={14} /> SECURITY POSTURE, AT A GLANCE</span>
          <h1>Find clarity in your security posture.</h1>
          <p>Bring your web security findings, risk signals, and remediation priorities into one focused workspace.</p>
        </div>
        <div className="auth-visual" aria-hidden="true">
          <div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" />
          <div className="visual-shield"><Shield size={76} strokeWidth={1.2} /><span className="visual-check">✓</span></div>
          <div className="visual-tag tag-top"><i /> Surface monitored <strong>24 sites</strong></div>
          <div className="visual-tag tag-bottom"><span>Security score</span><strong>68 <small>/ 100</small></strong><div className="visual-meter"><i /></div></div>
        </div>
        <div className="auth-showcase-foot"><span>DEMO ENVIRONMENT</span><span>Designed for visibility and action</span></div>
      </div>
      <div className="auth-form-side">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><span className="brand-icon"><Shield size={20} /></span> Secure<span>Scan</span></div>
          <div className="auth-form-heading"><div className="form-icon"><LockKeyhole size={20} /></div><h2>Welcome back</h2><p>Sign in to your SecureScan workspace.</p></div>
          <form onSubmit={submit} noValidate>
            <label className="field-label" htmlFor="login-email">Email address</label>
            <div className={`auth-input ${errors.email ? 'input-error' : ''}`}><Mail size={17} /><input id="login-email" type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
            {errors.email && <small className="field-error">{errors.email}</small>}
            <div className="password-label-row"><label className="field-label" htmlFor="login-password">Password</label><button type="button" className="text-button" onClick={() => toast.info('Password recovery is not available in this frontend demo.')}>Forgot password?</button></div>
            <div className={`auth-input ${errors.password ? 'input-error' : ''}`}><LockKeyhole size={17} /><input id="login-password" type={showPassword ? 'text' : 'password'} placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /><button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
            {errors.password && <small className="field-error">{errors.password}</small>}
            <button type="submit" className="btn-primary-custom auth-submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'} <span>→</span></button>
          </form>
          <p className="auth-switch">New to SecureScan? <Link to="/register">Create an account</Link></p>
          <div className="auth-demo-note"><Shield size={14} /><span>Sign in with an account registered to the SecureScan API.</span></div>
          <div className="auth-legal">By continuing, you agree to our <button onClick={() => toast.info('Demo application — no legal documents are configured.')}>Terms</button> and <button onClick={() => toast.info('Demo application — no legal documents are configured.')}>Privacy Policy</button>.</div>
        </div>
      </div>
    </div>
  )
}
