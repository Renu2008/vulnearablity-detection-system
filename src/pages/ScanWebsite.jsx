import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Globe2, Info, LockKeyhole, ScanLine, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import PageHeader from '../components/PageHeader'
import ScanProgress from '../components/ScanProgress'
import SeverityBadge from '../components/SeverityBadge'
import { scanApi } from '../api/client'

function validUrl(value) {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol)
      && url.hostname.includes('.')
      && !url.username
      && !url.password
  } catch {
    return false
  }
}

export default function ScanWebsite() {
  const [url, setUrl] = useState('')
  const [scanType, setScanType] = useState('passive')
  const [authorized, setAuthorized] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [running, setRunning] = useState(false)
  const [isDemo, setIsDemo] = useState(false)
  const [scanResult, setScanResult] = useState(null)
  const [recentScans, setRecentScans] = useState([])
  const cancelled = useRef(false)
  const navigate = useNavigate()
  useEffect(() => {
    cancelled.current = false
    scanApi.list({ limit: 3 }).then(({ scans }) => setRecentScans(scans))
      .catch((loadError) => toast.error(`Unable to load recent scans: ${loadError.message}`))
    return () => { cancelled.current = true }
  }, [])

  async function startScan(event) {
    event.preventDefault()
    const targetUrl = url.trim()
    if (!validUrl(targetUrl)) {
      setError('Enter a valid HTTP or HTTPS website URL (for example, https://example.com).')
      return
    }
    if (!authorized) {
      setError('Confirm that you own this website or have permission to assess it.')
      return
    }
    if (running) return
    setError('')
    setProgress(0)
    setRunning(true)
    setIsDemo(false)
    setScanResult(null)
    toast.info('Submitting your authorized scan request to SecureScan.')
    try {
      const queued = await scanApi.create({
        target_url: targetUrl,
        scan_type: scanType,
        authorization_confirmed: true,
      })
      setIsDemo(Boolean(queued.isDemo))
      if (queued.isDemo) toast.info('Demo mode is enabled on the server; sample findings will be clearly labeled.')
      let currentProgress = 10
      setProgress(currentProgress)

      for (let attempt = 0; attempt < 420 && !cancelled.current; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 1000))
        const { scan } = await scanApi.get(queued.scanId)
        if (scan.scanStatus === 'completed') {
          setScanResult(scan)
          setProgress(100)
          localStorage.setItem('securescan_selected_scan_id', scan.scanId)
          setRecentScans((await scanApi.list({ limit: 3 })).scans)
          toast.success(scan.isDemo ? 'Demo scan complete. Sample findings are saved in Scan History.' : 'Passive scan complete.')
          return
        }
        if (scan.scanStatus === 'failed') {
          throw new Error('The scan failed. Check scanner configuration or server logs and try again.')
        }
        currentProgress = Math.min(92, currentProgress + (scan.scanStatus === 'scanning' ? 3 : 1))
        setProgress(currentProgress)
      }
      if (!cancelled.current) throw new Error('The scan is taking longer than expected. Check Scan History for its latest status.')
    } catch (scanError) {
      if (!cancelled.current) {
        setError(scanError.message)
        toast.error(scanError.message)
      }
    } finally {
      if (!cancelled.current) setRunning(false)
    }
  }

  function viewResults() {
    if (!scanResult) return
    localStorage.setItem('securescan_selected_scan_id', scanResult.scanId)
    navigate('/vulnerabilities', { state: { scanId: scanResult.scanId } })
  }

  return (
    <>
      <PageHeader eyebrow="SCANNING" title="Scan a website" description="Submit an authorized passive scan, or use the server's clearly labeled demo mode." />
      <div className="scan-layout">
        <section className="panel scan-form-panel">
          <div className="scan-panel-icon"><ScanLine size={20} /></div>
          <h2>Configure your scan</h2>
          <p>Only scan websites you own or are explicitly authorized to assess.</p>
          <form onSubmit={startScan} noValidate>
            <label className="field-label" htmlFor="target-url">Website URL</label>
            <div className={`target-input ${error ? 'input-error' : ''}`}><Globe2 size={18} /><input id="target-url" type="url" placeholder="https://example.com" value={url} onChange={(event) => { setUrl(event.target.value); setError('') }} disabled={running} /><span className="https-indicator"><LockKeyhole size={12} /> URL only</span></div>
            {error && <small className="field-error">{error}</small>}
            <label className="field-label mt-4" htmlFor="scan-type">Scan type</label>
            <select id="scan-type" className="form-select app-select" value={scanType} onChange={(event) => setScanType(event.target.value)} disabled={running}><option value="passive">Passive scan</option><option value="active" disabled>Active scan (disabled)</option></select>
            <div className="scan-type-description"><ShieldCheck size={17} /><span><strong>Passive scan</strong> — active probing is disabled. Real ZAP scans require server allowlisting.</span></div>
            <label className="authorization-confirmation"><input type="checkbox" checked={authorized} onChange={(event) => { setAuthorized(event.target.checked); setError('') }} disabled={running} /><span>I own this website or have permission to assess it.</span></label>
            <button type="submit" className="btn-primary-custom scan-submit" disabled={running || !authorized}><ScanLine size={17} /> {running ? 'Scanning…' : 'Scan Website'}</button>
          </form>
          <div className="scan-disclaimer"><Info size={16} /><p><strong>Controlled scanning:</strong> The default server mode returns demo findings without contacting the target. Real ZAP mode is passive-only and rejects targets outside the server's exact allowlist.</p></div>
        </section>
        <div className="scan-side-column">
          {running || progress === 100 ? <ScanProgress progress={progress} status={running ? 'Waiting for authorized scan results' : 'Scan complete'} isDemo={isDemo} /> : (
            <div className="scan-empty-card"><div className="scan-empty-graphic"><span /><i /><ShieldCheck size={35} /></div><h3>Ready when you are</h3><p>Progress and status are retrieved from the SecureScan API.</p><div className="empty-meta"><span><i /> Passive mode only</span><span>Server controlled</span></div></div>
          )}
          <div className="panel recent-scan-panel"><div className="panel-heading"><div><h2>Recent scans</h2><p>Latest activity in your account</p></div></div>{recentScans.map((scan) => <div className="recent-scan-row" key={scan.scanId}><span className="recent-scan-icon"><Globe2 size={15} /></span><div><strong>{scan.url.replace(/^https?:\/\//, '')}</strong><small>{scan.date} · {scan.type} · {scan.status}</small></div><span className="recent-findings">{scan.totalVulnerabilities}</span></div>)}{!recentScans.length && <p className="text-muted px-3 pb-3 mb-0">No scans have been run yet.</p>}</div>
        </div>
      </div>

      {scanResult && <section className="panel table-panel scan-result-panel">
        <div className="panel-heading"><div><span className="page-eyebrow">{scanResult.isDemo ? 'DEMO RESULTS' : 'PASSIVE SCAN RESULTS'}</span><h2>Vulnerabilities found</h2><p>{scanResult.isDemo ? 'Illustrative sample results only; no requests were sent to the target website.' : 'Findings returned by the authorized passive ZAP scan.'}</p></div><button className="btn-outline-custom" onClick={viewResults}>View vulnerability results <ArrowRight size={15} /></button></div>
        <div className="scan-result-summary">
          <div className="scan-result-target"><span className="page-eyebrow">TARGET WEBSITE URL</span><strong>{scanResult.url}</strong><small>Scan ID {scanResult.scanId} · {scanResult.date} · {scanResult.type} scan</small></div>
          <div className="scan-result-total"><strong>{scanResult.totalVulnerabilities}</strong><span>Total vulnerabilities</span><SeverityBadge severity={scanResult.risk} /></div>
          <div className="scan-result-severities">{['Critical', 'High', 'Medium', 'Low', 'Informational'].map((level) => <div key={level}><SeverityBadge severity={level} /><strong>{scanResult.severityCounts[level]}</strong></div>)}</div>
        </div>
        <div className="table-responsive"><table className="table app-table align-middle mb-0 scan-findings-table"><thead><tr><th>Vulnerability name</th><th>Severity</th><th>Affected URL</th><th>Description</th><th>Potential impact</th><th>Detection status</th></tr></thead><tbody>
          {scanResult.vulnerabilities.map((finding) => <tr key={finding.id}><td><div className="table-primary-text">{finding.name}</div><div className="table-subtext">{finding.id}</div></td><td><SeverityBadge severity={finding.severity} /></td><td><span className="url-cell" title={finding.url}>{finding.url}</span></td><td><span className="description-cell">{finding.description}</span></td><td><span className="description-cell">{finding.impact}</span></td><td><span className="status-pill status-in-progress"><i />{finding.detectionStatus}</span></td></tr>)}
        </tbody></table></div>
      </section>}
    </>
  )
}
