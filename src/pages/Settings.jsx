import { useEffect, useState } from 'react'
import { Bell, Check, LockKeyhole, Moon, Sun, UserRound } from 'lucide-react'
import { toast } from 'react-toastify'
import PageHeader from '../components/PageHeader'
import { authApi, saveUser } from '../api/client'

function Toggle({ checked, onChange, label }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`switch-control ${checked ? 'is-on' : ''}`} onClick={() => onChange(!checked)}><span /></button>
}

export default function Settings() {
  const [name, setName] = useState(localStorage.getItem('securescan_name') || '')
  const [email, setEmail] = useState(localStorage.getItem('securescan_email') || '')
  const [dark, setDark] = useState(localStorage.getItem('securescan_theme') === 'dark')
  const [notifications, setNotifications] = useState(localStorage.getItem('securescan_notifications') !== 'false')
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    let active = true
    authApi.profile().then(({ user }) => {
      if (!active) return
      setName(user.fullName)
      setEmail(user.email)
      saveUser(user)
    }).catch((error) => {
      if (active) toast.error(`Unable to load your API profile: ${error.message}`)
    }).finally(() => {
      if (active) setLoadingProfile(false)
    })
    return () => { active = false }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('securescan_theme', dark ? 'dark' : 'light')
  }, [dark])
  async function save(event) {
    event.preventDefault()
    if (name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Enter a valid name and email address.')
      return
    }
    setSaving(true)
    try {
      const { user } = await authApi.updateProfile({ full_name: name.trim(), email: email.trim() })
      saveUser(user)
      localStorage.setItem('securescan_notifications', String(notifications))
      toast.success('Your profile and browser preferences have been saved.')
    } catch (error) {
      toast.error(`Unable to save settings: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }
  return (
    <>
      <PageHeader eyebrow="PREFERENCES" title="Settings" description="Manage your account profile and browser preferences." />
      <div className="demo-banner"><span className="demo-banner-icon"><LockKeyhole size={16} /></span><span>Your name and email are saved to your SecureScan account. Theme and notification preferences remain in this browser.</span></div>
      <form className="settings-layout" onSubmit={save}>
        <div className="settings-main">
          <section className="panel settings-section"><div className="settings-section-head"><span className="settings-icon"><UserRound size={18} /></span><div><h2>User profile</h2><p>{loadingProfile ? 'Loading account details…' : 'Update your display name and contact email.'}</p></div></div><div className="settings-form-grid"><div><label className="field-label" htmlFor="settings-name">Full name</label><input id="settings-name" className="form-control app-field" value={name} onChange={(e) => setName(e.target.value)} disabled={loadingProfile} /></div><div><label className="field-label" htmlFor="settings-email">Email address</label><input id="settings-email" className="form-control app-field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={loadingProfile} /></div></div></section>
          <section className="panel settings-section"><div className="settings-section-head"><span className="settings-icon"><Sun size={18} /></span><div><h2>Appearance</h2><p>Choose the display theme for this browser.</p></div></div><div className="preference-row"><div className="preference-copy"><div className="preference-icon">{dark ? <Moon size={17} /> : <Sun size={17} />}</div><div><strong>{dark ? 'Dark theme' : 'Light theme'}</strong><small>{dark ? 'A darker workspace for low-light environments.' : 'A clean, bright workspace for everyday use.'}</small></div></div><Toggle checked={dark} onChange={setDark} label="Toggle dark theme" /></div></section>
          <section className="panel settings-section"><div className="settings-section-head"><span className="settings-icon"><Bell size={18} /></span><div><h2>Notifications</h2><p>Choose whether to show in-app notification feedback.</p></div></div><div className="preference-row"><div className="preference-copy"><div className="preference-icon"><Bell size={17} /></div><div><strong>In-app notifications</strong><small>Show alerts for API scan and report activity.</small></div></div><Toggle checked={notifications} onChange={setNotifications} label="Toggle in-app notifications" /></div></section>
        </div>
        <aside className="settings-aside panel"><div className="settings-aside-icon"><Check size={19} /></div><h2>Account settings</h2><p>Your profile is stored by the API; display preferences are saved in this browser.</p><div className="settings-aside-detail"><span>Theme</span><strong>{dark ? 'Dark' : 'Light'}</strong></div><div className="settings-aside-detail"><span>Notifications</span><strong>{notifications ? 'Enabled' : 'Disabled'}</strong></div><button type="submit" className="btn-primary-custom w-100" disabled={saving || loadingProfile}><Check size={16} /> {saving ? 'Saving…' : 'Save changes'}</button></aside>
      </form>
    </>
  )
}
