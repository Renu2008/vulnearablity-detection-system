import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight, ArrowRight, Download, Plus, ScanLine } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import SeverityBadge from '../components/SeverityBadge'
import { severityColors, chartTooltipStyle } from '../data/mockData'
import { authApi, dashboardApi } from '../api/client'
import { toast } from 'react-toastify'

function ChartCard({ title, subtitle, children, className = '' }) {
  return <section className={`panel chart-panel ${className}`}><div className="panel-heading"><div><h2>{title}</h2><p>{subtitle}</p></div></div>{children}</section>
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { searchText = '' } = useOutletContext() || {}
  const [period, setPeriod] = useState('Last 30 days')
  const [scans, setScans] = useState([])
  const [findings, setFindings] = useState([])
  const [summary, setSummary] = useState(null)
  const [activity, setActivity] = useState([])
  const [types, setTypes] = useState([])
  const [fullName, setFullName] = useState('')
  const normalized = searchText.toLowerCase()
  useEffect(() => {
    let active = true
    async function loadDashboard() {
      try {
        const [dashboard, profile] = await Promise.all([dashboardApi.summary(), authApi.profile()])
        if (!active) return
        setSummary(dashboard.summary)
        setScans(dashboard.recentScans)
        setFindings(dashboard.recentVulnerabilities)
        setActivity(dashboard.scanActivity)
        setTypes(dashboard.vulnerabilityTypes)
        setFullName(profile.user.fullName)
      } catch (error) {
        if (active) toast.error(`Unable to load account dashboard: ${error.message}`)
      }
    }
    loadDashboard()
    return () => { active = false }
  }, [])
  const visibleScans = useMemo(() => scans.filter((item) => `${item.url} ${item.scanId} ${item.risk}`.toLowerCase().includes(normalized)), [scans, normalized])
  const visibleFindings = useMemo(() => findings.filter((item) => `${item.name} ${item.url} ${item.severity}`.toLowerCase().includes(normalized)), [findings, normalized])
  const severityData = useMemo(() => ['Critical', 'High', 'Medium', 'Low', 'Informational'].map((name) => ({
    name,
    value: Number(summary?.severityCounts?.[name] || 0),
    color: severityColors[name],
  })), [summary])
  const dashboardStats = useMemo(() => {
    const counts = summary?.severityCounts || {}
    return [
      { label: 'Websites scanned', value: summary?.totalWebsitesScanned || 0, delta: 'Completed scans', icon: 'globe', tone: 'blue' },
      { label: 'Total vulnerabilities', value: summary?.totalVulnerabilities || 0, delta: 'Across completed scans', icon: 'bug', tone: 'violet' },
      { label: 'Critical issues', value: counts.Critical || 0, delta: 'Requires attention', icon: 'shield', tone: 'red' },
      { label: 'High severity', value: counts.High || 0, delta: 'Review recommended', icon: 'triangle', tone: 'orange' },
      { label: 'Medium severity', value: counts.Medium || 0, delta: 'Across completed scans', icon: 'activity', tone: 'amber' },
      { label: 'Low severity', value: counts.Low || 0, delta: 'Across completed scans', icon: 'check', tone: 'green' },
    ]
  }, [summary])
  const scanActivity = useMemo(() => {
    const days = period === 'Last 7 days' ? 7 : period === 'Last 90 days' ? 90 : 30
    const byDate = new Map(activity.map((item) => [item.day, item]))
    return Array.from({ length: days }, (_, index) => {
      const date = new Date()
      date.setHours(0, 0, 0, 0)
      date.setDate(date.getDate() - days + index + 1)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      const record = byDate.get(key)
      return {
        day: date.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
        scans: Number(record?.scans || 0),
        findings: Number(record?.findings || 0),
      }
    })
  }, [activity, period])
  const vulnerabilityTypes = types.map((item) => ({ ...item, count: Number(item.count) }))
  const severityTotal = severityData.reduce((sum, item) => sum + item.value, 0)
  function viewRecentFindings() {
    const scanId = scans.find((scan) => scan.scanStatus === 'completed')?.scanId
    if (scanId) localStorage.setItem('securescan_selected_scan_id', scanId)
    else localStorage.removeItem('securescan_selected_scan_id')
    navigate('/vulnerabilities', { state: { scanId } })
  }
  return (
    <>
      <PageHeader eyebrow="OVERVIEW" title={`Good morning, ${fullName.trim().split(/\s+/)[0] || 'there'}`} description="Here’s your security posture at a glance." actions={<><button className="btn-outline-custom" onClick={() => navigate('/scan-history')}><Download size={16} /> View reports</button><button className="btn-primary-custom" onClick={() => navigate('/scan')}><Plus size={17} /> New scan</button></>} />
      <div className="demo-banner"><span className="demo-banner-icon"><ScanLine size={17} /></span><span><strong>Account scan activity</strong> — summary metrics and charts reflect completed scans saved to your account.</span><button onClick={() => navigate('/scan')}>Start authorized scan <ArrowRight size={14} /></button></div>
      <div className="stats-grid">{dashboardStats.map((stat) => <StatCard key={stat.label} {...stat} />)}</div>
      <div className="charts-grid">
        <ChartCard title="Vulnerability severity" subtitle="Distribution across your demo findings" className="severity-chart-panel">
          <div className="donut-wrap"><ResponsiveContainer width="100%" height={215}><PieChart><Pie data={severityData} dataKey="value" nameKey="name" innerRadius={65} outerRadius={88} paddingAngle={4} stroke="none">{severityData.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip contentStyle={chartTooltipStyle} /></PieChart></ResponsiveContainer><div className="donut-center"><strong>{severityTotal}</strong><span>findings</span></div></div>
          <div className="severity-legend">{severityData.map((item) => <div key={item.name}><i style={{ background: item.color }} /><span>{item.name}</span><strong>{item.value}</strong></div>)}</div>
        </ChartCard>
        <ChartCard title="Scan activity" subtitle="Scans and findings over time">
          <div className="chart-legend"><span><i className="legend-blue" /> Scans</span><span><i className="legend-mint" /> Findings</span><select aria-label="Scan activity period" value={period} onChange={(e) => setPeriod(e.target.value)}><option>Last 30 days</option><option>Last 7 days</option><option>Last 90 days</option></select></div>
          <div className="chart-area"><ResponsiveContainer width="100%" height={237}><AreaChart data={scanActivity}><defs><linearGradient id="scanFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#4f46e5" stopOpacity={0.17} /><stop offset="100%" stopColor="#4f46e5" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#edf0f5" vertical={false} /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#8c97a8', fontSize: 11 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#8c97a8', fontSize: 11 }} width={26} /><Tooltip contentStyle={chartTooltipStyle} /><Area type="monotone" dataKey="findings" stroke="#52c2aa" fill="transparent" strokeWidth={2} /><Area type="monotone" dataKey="scans" stroke="#4f46e5" fill="url(#scanFill)" strokeWidth={2.5} /></AreaChart></ResponsiveContainer></div>
        </ChartCard>
        <ChartCard title="Vulnerability types" subtitle="Most common categories in the workspace" className="types-chart-panel">
          <div className="chart-area bar-chart"><ResponsiveContainer width="100%" height={235}><BarChart data={vulnerabilityTypes} margin={{ left: -18, right: 4 }}><CartesianGrid stroke="#edf0f5" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#8c97a8', fontSize: 10 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#8c97a8', fontSize: 11 }} /><Tooltip contentStyle={chartTooltipStyle} /><Bar dataKey="count" fill="#4f46e5" radius={[5, 5, 0, 0]} barSize={27} /></BarChart></ResponsiveContainer></div>
        </ChartCard>
      </div>
      <section className="panel table-panel">
        <div className="panel-heading"><div><h2>Recent scans</h2><p>Latest activity across monitored websites</p></div><button className="panel-link" onClick={() => navigate('/scan-history')}>View all <ArrowRight size={15} /></button></div>
        <div className="table-responsive"><table className="table app-table align-middle mb-0"><thead><tr><th>Website</th><th>Scan date</th><th>Scan type</th><th>Findings</th><th>Risk</th><th>Status</th></tr></thead><tbody>
          {visibleScans.map((scan) => <tr key={scan.scanId}><td><div className="site-cell"><span className="site-favicon">{scan.url.replace(/^https?:\/\//, '').slice(0, 1).toUpperCase()}</span><div className="table-primary-text">{scan.url.replace(/^https?:\/\//, '')}<div className="table-subtext">{scan.scanId}</div></div></div></td><td>{scan.date}</td><td>{scan.type}</td><td><strong>{scan.totalVulnerabilities}</strong></td><td><SeverityBadge severity={scan.risk} /></td><td><span className={`status-pill status-${scan.scanStatus === 'completed' ? 'completed' : scan.scanStatus === 'failed' ? 'failed' : 'in-progress'}`}><i />{scan.status}</span></td></tr>)}
          {!visibleScans.length && <tr><td className="empty-state" colSpan="6">No scans match your search.</td></tr>}
        </tbody></table></div>
      </section>
      <section className="panel table-panel">
        <div className="panel-heading"><div><h2>Recent vulnerabilities</h2><p>Issues that may need your attention</p></div><button className="panel-link" onClick={viewRecentFindings}>View all <ArrowRight size={15} /></button></div>
        <div className="table-responsive"><table className="table app-table align-middle mb-0"><thead><tr><th>Finding</th><th>Severity</th><th>Affected URL</th><th>First detected</th><th>Trend</th></tr></thead><tbody>
          {visibleFindings.map((item, index) => <tr key={`${item.scanId}-${item.id}`}><td><div className="table-primary-text">{item.name}</div><div className="table-subtext">{item.scanId} · {item.id}</div></td><td><SeverityBadge severity={item.severity} /></td><td><span className="url-cell">{item.url}</span></td><td>{item.scanDate}</td><td className={`trend ${index === 0 ? 'trend-down' : 'trend-up'}`}>{index === 0 ? <ArrowDownRight size={15} /> : <ArrowUpRight size={15} />}{index === 0 ? 'New' : 'Detected'}</td></tr>)}
          {!visibleFindings.length && <tr><td className="empty-state" colSpan="5">No findings match your search.</td></tr>}
        </tbody></table></div>
      </section>
    </>
  )
}
