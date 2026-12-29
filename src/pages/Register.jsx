import { useState } from 'react'
import { Eye, EyeOff, LockKeyhole, Mail, Shield, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { authApi, saveSession } from '../api/client'

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [visible, setVisible] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()
  function update(key, value) { setForm((current) => ({ ...current, [key]: value })) }
  async function submit(event) {
    event.preventDefault()
    const next = {}
    if (form.name.trim().length < 2) next.name = 'Enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email address.'
    if (form.password.length < 8) next.password = 'Use at least 8 characters.'
    if (form.confirm !== form.password) next.confirm = 'Passwords do not match.'
    setErrors(next)
    if (Object.keys(next).length) return
    setSubmitting(true)
    try {
      const session = await authApi.register({
        full_name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      })
      saveSession(session)
      toast.success('Your SecureScan account is ready.')
      navigate('/dashboard')
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSubmitting(false)
    }
  }
  return (
    <div className="auth-page register-page">
      <div className="auth-showcase">
        <Link to="/login" className="auth-brand"><span className="brand-icon"><Shield size={20} /></span> Secure<span>Scan</span></Link>
        <div className="auth-showcase-copy"><span className="auth-kicker">BUILT FOR SECURITY TEAMS</span><h1>A clearer path from findings to fixes.</h1><p>Explore a sample security workspace, prioritize issues, and keep remediation moving forward.</p></div>
        <div className="register-benefits"><div><strong>01</strong><span>Track findings across projects</span></div><div><strong>02</strong><span>Prioritize by severity and risk</span></div><div><strong>03</strong><span>Share actionable reports</span></div></div>
        <div className="auth-showcase-foot"><span>DEMO ENVIRONMENT</span><span>SecureScan workspace</span></div>
      </div>
      <div className="auth-form-side"><div className="auth-form-wrap">
        <div className="auth-mobile-brand"><span className="brand-icon"><Shield size={20} /></span> Secure<span>Scan</span></div>
        <div className="auth-form-heading"><div className="form-icon"><UserRound size={20} /></div><h2>Create your account</h2><p>Set up your demo workspace in a few steps.</p></div>
        <form onSubmit={submit} noValidate>
          <label className="field-label" htmlFor="register-name">Full name</label>
          <div className={`auth-input ${errors.name ? 'input-error' : ''}`}><UserRound size={17} /><input id="register-name" placeholder="Alex Morgan" value={form.name} onChange={(e) => update('name', e.target.value)} autoComplete="name" /></div>{errors.name && <small className="field-error">{errors.name}</small>}
          <label className="field-label mt-3" htmlFor="register-email">Work email</label>
          <div className={`auth-input ${errors.email ? 'input-error' : ''}`}><Mail size={17} /><input id="register-email" type="email" placeholder="you@company.com" value={form.email} onChange={(e) => update('email', e.target.value)} autoComplete="email" /></div>{errors.email && <small className="field-error">{errors.email}</small>}
          <label className="field-label mt-3" htmlFor="register-password">Password</label>
          <div className={`auth-input ${errors.password ? 'input-error' : ''}`}><LockKeyhole size={17} /><input id="register-password" type={visible ? 'text' : 'password'} placeholder="At least 8 characters" value={form.password} onChange={(e) => update('password', e.target.value)} autoComplete="new-password" /><button type="button" className="password-toggle" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>{errors.password && <small className="field-error">{errors.password}</small>}
          <label className="field-label mt-3" htmlFor="register-confirm">Confirm password</label>
          <div className={`auth-input ${errors.confirm ? 'input-error' : ''}`}><LockKeyhole size={17} /><input id="register-confirm" type={visible ? 'text' : 'password'} placeholder="Re-enter your password" value={form.confirm} onChange={(e) => update('confirm', e.target.value)} autoComplete="new-password" /></div>{errors.confirm && <small className="field-error">{errors.confirm}</small>}
          <button type="submit" className="btn-primary-custom auth-submit" disabled={submitting}>{submitting ? 'Creating account…' : 'Create account'} <span>→</span></button>
        </form>
        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        <div className="auth-demo-note"><Shield size={14} /><span>Your account is stored securely by the configured SecureScan API.</span></div>
      </div></div>
    </div>
  )
}
