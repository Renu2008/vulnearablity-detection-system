import { Activity, Bug, CheckCircle2, Globe2, ShieldAlert, TriangleAlert } from 'lucide-react'

const icons = { globe: Globe2, bug: Bug, shield: ShieldAlert, triangle: TriangleAlert, activity: Activity, check: CheckCircle2 }

export default function StatCard({ label, value, delta, icon, tone }) {
  const Icon = icons[icon] || Activity
  return (
    <div className="stat-card">
      <div className={`stat-icon stat-${tone}`}><Icon size={19} /></div>
      <div className="stat-copy">
        <span className="stat-label">{label}</span>
        <strong className="stat-value">{value}</strong>
        <span className="stat-delta">{delta}</span>
      </div>
    </div>
  )
}
