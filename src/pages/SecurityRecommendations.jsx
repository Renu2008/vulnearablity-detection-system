import { useEffect, useState } from 'react'
import { ArrowUpRight, BookOpen, Check, Copy, ShieldCheck } from 'lucide-react'
import { toast } from 'react-toastify'
import PageHeader from '../components/PageHeader'
import SeverityBadge from '../components/SeverityBadge'
import Modal from '../components/Modal'
import { recommendationApi } from '../api/client'

export default function SecurityRecommendations() {
  const [recommendations, setRecommendations] = useState([])
  const [selected, setSelected] = useState(null)
  const [completed, setCompleted] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  useEffect(() => {
    let active = true
    recommendationApi.list().then(({ recommendations: items }) => {
      if (active) setRecommendations(items)
    }).catch((error) => {
      if (active) {
        setLoadError(error.message)
        toast.error(`Unable to load recommendations: ${error.message}`)
      }
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])
  function markReviewed(item) {
    setCompleted((current) => current.includes(item.name) ? current.filter((name) => name !== item.name) : [...current, item.name])
    toast.success(completed.includes(item.name) ? 'Recommendation moved back to your list.' : 'Recommendation marked as reviewed.')
  }
  function copyFix(item) {
    if (!navigator.clipboard) {
      toast.error('Clipboard access is unavailable in this browser.')
      return
    }
    navigator.clipboard.writeText(item.fix).then(() => toast.success('Remediation guidance copied.')).catch(() => toast.error('Clipboard access is unavailable in this browser.'))
  }
  return (
    <>
      <PageHeader eyebrow="REMEDIATION" title="Security recommendations" description="Recommendations are based on vulnerability types in your completed scans." actions={<div className="recommendation-count"><ShieldCheck size={16} /> {completed.length} of {recommendations.length} reviewed</div>} />
      <div className="demo-banner"><span className="demo-banner-icon"><BookOpen size={16} /></span><span>Guidance is mapped to detected vulnerability types for your account. Verify recommendations against your application and threat model.</span></div>
      {loading && <div className="panel p-4">Loading recommendations…</div>}
      {!loading && loadError && <div className="panel p-4" role="alert">{loadError}</div>}
      {!loading && !loadError && !recommendations.length && <div className="panel p-4">No recommendations are available yet. Complete a scan to get guidance tied to its findings.</div>}
      <div className="recommendation-grid">{recommendations.map((item, index) => {
        const done = completed.includes(item.name)
        return <article className={`recommendation-card panel ${done ? 'recommendation-done' : ''}`} key={item.name}>
          <div className="recommendation-card-top"><span className={`recommendation-index ${item.severity.toLowerCase()}`}>{String(index + 1).padStart(2, '0')}</span><SeverityBadge severity={item.severity} /></div>
          <h2>{item.name}</h2><p className="recommendation-desc">{item.description}</p>
          <div className="recommendation-fix"><span>RECOMMENDED FIX</span><p>{item.fix}</p></div>
          <div className="recommendation-actions"><button className="panel-link" onClick={() => setSelected(item)}>Learn more <ArrowUpRight size={14} /></button><button className={`review-button ${done ? 'reviewed' : ''}`} onClick={() => markReviewed(item)}>{done ? <><Check size={14} /> Reviewed</> : 'Mark reviewed'}</button></div>
        </article>
      })}</div>
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Developer guidance">
        {selected && <div className="finding-detail"><div className="finding-detail-title"><div><span className="page-eyebrow">RECOMMENDATION</span><h3>{selected.name}</h3></div><SeverityBadge severity={selected.severity} /></div><div className="detail-block"><span>Why it matters</span><p>{selected.description}</p></div><div className="detail-block recommended-fix"><span>Suggested practices</span><p>{selected.fix}</p></div><div className="modal-actions"><button className="btn-outline-custom" onClick={() => copyFix(selected)}><Copy size={15} /> Copy guidance</button><button className="btn-primary-custom" onClick={() => { markReviewed(selected); setSelected(null) }}><Check size={15} /> Mark reviewed</button></div></div>}
      </Modal>
    </>
  )
}
