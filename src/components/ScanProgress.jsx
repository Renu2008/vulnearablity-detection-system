import { Check, LoaderCircle } from 'lucide-react'

const demoStages = ['Creating demo record', 'Preparing labeled sample findings', 'Saving scan results', 'Finalizing scan history']
const passiveStages = ['Queueing authorized scan', 'Crawling in-scope pages', 'Analyzing passive responses', 'Saving scan findings']

export default function ScanProgress({ progress, status, isDemo = false }) {
  const stages = isDemo ? demoStages : passiveStages
  const current = Math.min(Math.floor(progress / 25), stages.length - 1)
  return (
    <div className="scan-progress-card">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div><h3 className="h6 mb-1">Scan progress</h3><span className="muted small">{status}</span></div>
        <strong className="progress-percent">{progress}%</strong>
      </div>
      <div className="progress app-progress" role="progressbar" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100">
        <div className="progress-bar" style={{ width: `${progress}%` }} />
      </div>
      <div className="scan-stages">
        {stages.map((stage, index) => (
          <div className={`scan-stage ${progress === 100 || index < current ? 'complete' : index === current ? 'current' : ''}`} key={stage}>
            <span className="stage-mark">{progress === 100 || index < current ? <Check size={13} /> : index === current ? <LoaderCircle size={13} className="spin" /> : index + 1}</span>
            <span>{stage}</span>
          </div>
        ))}
      </div>
      <p className="demo-note mt-3 mb-0">{isDemo ? 'Demo mode only — no requests are sent to the target website.' : 'Authorized passive scan — active probing is disabled.'}</p>
    </div>
  )
}
