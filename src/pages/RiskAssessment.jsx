import { useState } from 'react'
import { Activity, AlertTriangle, CheckCircle2, ShieldAlert, TrendingUp } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import PageHeader from '../components/PageHeader'
import SeverityBadge from '../components/SeverityBadge'
import { severityData, chartTooltipStyle } from '../data/mockData'

const riskCards = [
  { title: 'Critical risk', value: '8', note: 'Immediate review', icon: ShieldAlert, tone: 'red' },
  { title: 'High risk', value: '19', note: 'Prioritize remediation', icon: AlertTriangle, tone: 'orange' },
  { title: 'Medium risk', value: '35', note: 'Plan corrective action', icon: Activity, tone: 'amber' },
  { title: 'Low risk', value: '25', note: 'Monitor and maintain', icon: CheckCircle2, tone: 'green' },
]

export default function RiskAssessment() {
  const [period, setPeriod] = useState('All demo scans')
  return (
    <>
      <PageHeader eyebrow="POSTURE" title="Risk assessment" description="A consolidated view of your sample vulnerability exposure." actions={<select className="form-select app-select assessment-select" aria-label="Assessment period" value={period} onChange={(e) => setPeriod(e.target.value)}><option>All demo scans</option><option>Last 30 days</option><option>Last 7 days</option></select>} />
      <div className="demo-banner"><span className="demo-banner-icon"><Activity size={17} /></span><span>Risk metrics are derived from sample data and are for interface demonstration only.</span></div>
      <div className="risk-score-panel panel">
        <div className="risk-score-copy"><span className="page-eyebrow">OVERALL SECURITY SCORE</span><h2>Security posture</h2><p>Based on the severity mix in your demo findings.</p><div className="risk-level"><span className="risk-level-dot" />Medium risk</div><div className="risk-score-progress"><span style={{ width: '68%' }} /></div><div className="risk-score-scale"><span>Needs attention</span><span>Strong posture</span></div></div>
        <div className="score-gauge"><div className="gauge-ring"><div><strong>68</strong><span>/ 100</span></div></div><span className="score-change"><TrendingUp size={14} /> +4 pts this period</span></div>
        <div className="risk-score-callout"><span className="callout-icon"><AlertTriangle size={17} /></span><div><strong>Focus on critical issues</strong><p>Address the highest-severity findings first to make the greatest risk reduction.</p></div></div>
      </div>
      <div className="risk-cards-grid">{riskCards.map(({ title, value, note, icon: Icon, tone }) => <div className="risk-card panel" key={title}><div className={`risk-card-icon ${tone}`}><Icon size={19} /></div><span>{title}</span><strong>{value}</strong><small>{note}</small></div>)}</div>
      <div className="charts-grid risk-charts-grid">
        <section className="panel chart-panel"><div className="panel-heading"><div><h2>Risk distribution</h2><p>Severity share across sample findings</p></div></div><div className="risk-pie-wrap"><ResponsiveContainer width="100%" height={244}><PieChart><Pie data={severityData} dataKey="value" nameKey="name" innerRadius={66} outerRadius={94} paddingAngle={4} stroke="none">{severityData.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip contentStyle={chartTooltipStyle} /></PieChart></ResponsiveContainer><div className="donut-center"><strong>87</strong><span>total risks</span></div></div><div className="severity-legend risk-legend">{severityData.map((item) => <div key={item.name}><i style={{ background: item.color }} /><span>{item.name}</span><strong>{item.value}</strong></div>)}</div></section>
        <section className="panel chart-panel"><div className="panel-heading"><div><h2>Severity overview</h2><p>Finding count by severity category</p></div></div><div className="chart-area risk-bar-chart"><ResponsiveContainer width="100%" height={290}><BarChart data={severityData} margin={{ left: -20, right: 12, top: 15 }}><CartesianGrid stroke="#edf0f5" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#8c97a8', fontSize: 11 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#8c97a8', fontSize: 11 }} /><Tooltip contentStyle={chartTooltipStyle} /><Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={40}>{severityData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Bar></BarChart></ResponsiveContainer></div></section>
      </div>
      <section className="panel assessment-summary"><div className="panel-heading"><div><h2>Security assessment summary</h2><p>Plain-language snapshot based on the demo dataset</p></div><SeverityBadge severity="Medium" /></div><div className="assessment-summary-grid"><div><span className="summary-bullet critical" /><div><strong>Critical exposure</strong><p>8 critical-severity examples should be reviewed promptly.</p></div></div><div><span className="summary-bullet high" /><div><strong>Configuration improvements</strong><p>Header, cookie, and transport examples suggest configuration review areas.</p></div></div><div><span className="summary-bullet low" /><div><strong>Recommended next step</strong><p>Start with the remediation guidance and validate any real findings through an authorized process.</p></div></div></div></section>
    </>
  )
}
