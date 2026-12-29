import { useEffect, useState } from 'react'
import { Download, Eye, FileOutput, List, Printer, Search, Trash2 } from 'lucide-react'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import PageHeader from '../components/PageHeader'
import SeverityBadge from '../components/SeverityBadge'
import Modal from '../components/Modal'
import { PageControls } from '../components/DataTable'
import { severityColors } from '../data/mockData'
import { getSeverityCounts, severityLevels } from '../data/severity'
import { scanApi } from '../api/client'

function drawReportHeader(pdf) {
  pdf.setFillColor(16, 29, 53)
  pdf.rect(0, 0, 297, 34, 'F')
  pdf.setDrawColor(255, 255, 255)
  pdf.setLineWidth(1.2)
  pdf.line(17, 8, 23, 10)
  pdf.line(23, 10, 23, 17)
  pdf.line(23, 17, 20, 22)
  pdf.line(20, 22, 17, 24)
  pdf.line(17, 24, 14, 22)
  pdf.line(14, 22, 11, 17)
  pdf.line(11, 17, 11, 10)
  pdf.line(11, 10, 17, 8)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(18)
  pdf.setTextColor(255, 255, 255)
  pdf.text('SecureScan', 29, 16)
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(8)
  pdf.setTextColor(190, 204, 229)
  pdf.text('WEB APPLICATION VULNERABILITY DETECTION REPORT', 29, 24)
}

function drawReportFooter(pdf, isDemo) {
  const totalPages = pdf.internal.getNumberOfPages()
  for (let page = 1; page <= totalPages; page += 1) {
    pdf.setPage(page)
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    pdf.setDrawColor(222, 228, 238)
    pdf.line(12, pageHeight - 13, pageWidth - 12, pageHeight - 13)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(7)
    pdf.setTextColor(119, 131, 151)
    pdf.text(isDemo ? 'SecureScan · Demo data only · Not a real security assessment' : 'SecureScan · Authorized passive scan report', 12, pageHeight - 7)
    pdf.text(`Page ${page} of ${totalPages}`, pageWidth - 12, pageHeight - 7, { align: 'right' })
  }
}

function applySeverityTextColor(data) {
  if (data.section !== 'body' || data.column.index !== 1) return
  const hex = severityColors[data.cell.raw]
  if (!hex) return
  data.cell.styles.textColor = hex.match(/[a-f\d]{2}/gi).map((part) => Number.parseInt(part, 16))
  data.cell.styles.fontStyle = 'bold'
}

function downloadScanReport(scan) {
  const findings = scan.vulnerabilities
  const counts = getSeverityCounts(findings)
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  drawReportHeader(pdf)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(14)
  pdf.setTextColor(29, 43, 64)
  pdf.text('Web Application Vulnerability Detection Report', 12, 45)
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(8)
  pdf.setTextColor(96, 110, 132)
  pdf.text(`Scan ID: ${scan.scanId}`, 12, 52)
  pdf.text(`Target: ${scan.url}`, 12, 56, { maxWidth: 250 })

  autoTable(pdf, {
    startY: 64,
    head: [['Scan date', 'Scan type', 'Total findings', 'Risk level', 'Security score', 'Scan status']],
    body: [[scan.date, scan.type, String(findings.length), scan.risk, `${scan.securityScore}/100`, scan.status]],
    theme: 'grid',
    margin: { left: 12, right: 12, bottom: 18 },
    styles: { font: 'helvetica', fontSize: 8, cellPadding: 3, textColor: [48, 61, 81], lineColor: [224, 230, 239] },
    headStyles: { fillColor: [239, 243, 251], textColor: [71, 88, 117], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 48 }, 1: { cellWidth: 40 }, 2: { cellWidth: 43 }, 3: { cellWidth: 43 }, 4: { cellWidth: 43 }, 5: { cellWidth: 48 } },
  })

  const summaryY = (pdf.lastAutoTable?.finalY || 75) + 8
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(10)
  pdf.setTextColor(29, 43, 64)
  pdf.text('Vulnerability Summary', 12, summaryY)
  autoTable(pdf, {
    startY: summaryY + 3,
    head: [['Critical', 'High', 'Medium', 'Low', 'Informational']],
    body: [[String(counts.Critical), String(counts.High), String(counts.Medium), String(counts.Low), String(counts.Informational)]],
    theme: 'grid',
    margin: { left: 12, right: 130, bottom: 18 },
    styles: { font: 'helvetica', fontSize: 9, halign: 'center', cellPadding: 3, lineColor: [224, 230, 239] },
    headStyles: { fillColor: [239, 243, 251], textColor: [71, 88, 117], fontStyle: 'bold' },
    didParseCell(data) {
      if (data.section === 'head') {
        const hex = severityColors[data.cell.raw]
        if (hex) data.cell.styles.textColor = hex.match(/[a-f\d]{2}/gi).map((part) => Number.parseInt(part, 16))
      }
    },
  })

  const detailY = (pdf.lastAutoTable?.finalY || summaryY + 24) + 9
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(10)
  pdf.setTextColor(29, 43, 64)
  pdf.text('Vulnerability Details', 12, detailY)
  const detailRows = findings.length
    ? findings.map((finding) => [finding.name, finding.severity, finding.url, finding.description, finding.impact])
    : [['No findings returned', 'Low', scan.url, 'No findings are associated with this scan.', scan.isDemo ? 'This demo record is not a real security assessment.' : 'No matching passive scanner alerts were returned.']]
  autoTable(pdf, {
    startY: detailY + 3,
    head: [['Vulnerability', 'Severity', 'Affected URL', 'Description', 'Potential Impact']],
    body: detailRows,
    theme: 'grid',
    margin: { left: 12, right: 12, bottom: 18 },
    styles: { font: 'helvetica', fontSize: 7, cellPadding: 2.5, overflow: 'linebreak', valign: 'top', textColor: [48, 61, 81], lineColor: [224, 230, 239] },
    headStyles: { fillColor: [25, 42, 69], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 38 }, 1: { cellWidth: 20 }, 2: { cellWidth: 53 }, 3: { cellWidth: 75 }, 4: { cellWidth: 81 } },
    didParseCell: applySeverityTextColor,
  })

  const fixY = (pdf.lastAutoTable?.finalY || detailY + 28) + 9
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(10)
  pdf.setTextColor(29, 43, 64)
  pdf.text('Recommended Security Fixes', 12, fixY)
  autoTable(pdf, {
    startY: fixY + 3,
    head: [['Vulnerability', 'Severity', 'Recommended Fix']],
    body: findings.length
      ? findings.map((finding) => [finding.name, finding.severity, finding.fix])
      : [['No findings returned', 'Low', 'No finding-specific remediation is required based on this scan result.']],
    theme: 'grid',
    margin: { left: 12, right: 12, bottom: 18 },
    styles: { font: 'helvetica', fontSize: 8, cellPadding: 3, overflow: 'linebreak', valign: 'top', textColor: [48, 61, 81], lineColor: [224, 230, 239] },
    headStyles: { fillColor: [25, 42, 69], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 55 }, 1: { cellWidth: 25 }, 2: { cellWidth: 190 } },
    didParseCell: applySeverityTextColor,
  })
  drawReportFooter(pdf, scan.isDemo)
  pdf.save(`${scan.scanId.toLowerCase()}-vulnerability-report.pdf`)
}

function ScanSummary({ scan }) {
  const counts = scan.severityCounts || getSeverityCounts(scan.vulnerabilities)
  return (
    <>
      <div className="report-summary-grid">
        <div><span>Website URL</span><strong>{scan.url}</strong></div>
        <div><span>Scan date</span><strong>{scan.date}</strong></div>
        <div><span>Scan ID</span><strong>{scan.scanId}</strong></div>
        <div><span>Total vulnerabilities</span><strong>{scan.vulnerabilities.length}</strong></div>
        <div><span>Risk level</span><SeverityBadge severity={scan.risk} /></div>
        <div><span>Security score</span><strong>{scan.securityScore}/100</strong></div>
      </div>
      <div className="report-severity-summary">
        {severityLevels.map((severity) => <div key={severity}><SeverityBadge severity={severity} /><strong>{counts[severity]}</strong></div>)}
      </div>
    </>
  )
}

function FindingDetails({ findings }) {
  return findings.map((finding) => (
    <article className="report-finding" key={finding.id}>
      <div className="report-finding-heading"><div><span className="page-eyebrow">{finding.id}</span><h5>{finding.name}</h5></div><SeverityBadge severity={finding.severity} /></div>
      <div className="report-finding-field"><span>Affected URL</span><p>{finding.url}</p></div>
      <div className="report-finding-field"><span>Description</span><p>{finding.description}</p></div>
      <div className="report-finding-field"><span>Potential impact</span><p>{finding.impact}</p></div>
      <div className="report-finding-field report-fix"><span>Recommended fix</span><p>{finding.fix}</p></div>
    </article>
  ))
}

function ReportPreview({ scan, onDownload }) {
  return (
    <article className="print-report">
      <header className="report-preview-brand"><span className="brand-icon"><FileOutput size={18} /></span><strong>SecureScan</strong><span>{scan.isDemo ? 'DEMO REPORT' : 'PASSIVE SCAN REPORT'}</span></header>
      <div className="report-preview-heading">
        <div><span className="page-eyebrow">WEB APPLICATION VULNERABILITY DETECTION REPORT</span><h3>{scan.scanId}</h3></div>
        <div className="report-preview-actions no-print">
          <button type="button" className="btn-outline-custom" onClick={() => window.print()}><Printer size={15} /> Print</button>
          <button type="button" className="btn-primary-custom" onClick={() => onDownload(scan)}><Download size={15} /> Download PDF</button>
        </div>
      </div>
      <ScanSummary scan={scan} />
      <section className="report-preview-section">
        <div className="report-section-heading"><h4>Vulnerability details</h4><span>{scan.vulnerabilities.length} findings</span></div>
        {scan.vulnerabilities.length
          ? <div className="report-detail-list"><FindingDetails findings={scan.vulnerabilities} /></div>
          : <p className="report-empty-findings">No sample vulnerability details are associated with this scan.</p>}
      </section>
      <footer className="report-preview-footer">{scan.isDemo ? 'SecureScan · Demo data only — not a real security assessment.' : 'SecureScan · Authorized passive scan results.'}</footer>
    </article>
  )
}

export default function ScanHistory() {
  const [scans, setScans] = useState([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('All statuses')
  const [risk, setRisk] = useState('All risks')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [selectedScan, setSelectedScan] = useState(null)
  const [selectedReport, setSelectedReport] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    setLoading(true)
    setLoadError('')
    scanApi.list({
      page,
      limit: 5,
      search: query.trim(),
      risk: risk === 'All risks' ? '' : risk,
      status: status === 'All statuses' ? '' : status.toLowerCase(),
    }).then(({ scans: records, pagination: resultPagination }) => {
      if (!active) return
      setScans(records)
      setPagination(resultPagination)
      if (page > resultPagination.pages) setPage(resultPagination.pages)
    }).catch((error) => {
      if (active) setLoadError(error.message)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [page, query, status, risk, refreshKey])

  function viewVulnerabilities(scan) {
    localStorage.setItem('securescan_selected_scan_id', scan.scanId)
    navigate('/vulnerabilities', { state: { scanId: scan.scanId } })
  }

  async function loadReport(scan) {
    try {
      const { report } = await scanApi.report(scan.scanId)
      return report.scan
    } catch (error) {
      toast.error(`Unable to retrieve the report: ${error.message}`)
      return null
    }
  }

  async function generateReport(scan) {
    const reportScan = await loadReport(scan)
    if (!reportScan) return
    setSelectedReport(reportScan)
    toast.success(`Report generated for ${scan.scanId}.`)
  }

  async function downloadReport(scan) {
    try {
      const { report } = await scanApi.report(scan.scanId)
      downloadScanReport(report.scan)
      toast.success(`PDF report for ${scan.scanId} downloaded.`)
    } catch (error) {
      console.error(`Unable to download a report for ${scan.scanId}.`, error)
      toast.error(`The PDF could not be generated: ${error.message}`)
    }
  }

  async function viewDetails(scan) {
    try {
      const { scan: details } = await scanApi.get(scan.scanId)
      setSelectedScan(details)
    } catch (error) {
      toast.error(`Unable to load scan details: ${error.message}`)
    }
  }

  async function deleteScan(scan) {
    if (!window.confirm(`Delete scan ${scan.scanId} and its vulnerability details?`)) return
    try {
      await scanApi.remove(scan.scanId)
      toast.success(`Scan ${scan.scanId} deleted.`)
      setRefreshKey((key) => key + 1)
    } catch (error) {
      toast.error(`Unable to delete scan: ${error.message}`)
    }
  }
  return (
    <>
      <PageHeader eyebrow="ACTIVITY" title="Scan history" description="Review account scans and generate scan-specific reports." />
      <div className="demo-banner"><span className="demo-banner-icon"><Search size={16} /></span><span><strong>Account records</strong> — history and findings are retrieved from the SecureScan API. Demo-mode scans are labeled in their reports.</span></div>
      <section className="panel table-panel history-panel">
        <div className="panel-heading"><div><h2>Scan records</h2><p>{pagination.total} scan records</p></div></div>
        <div className="filter-toolbar">
          <label className="table-search"><Search size={16} /><input placeholder="Search by website URL or scan ID…" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} /></label>
          <select className="form-select app-select filter-select" aria-label="Filter by scan status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}><option>All statuses</option><option value="Queued">Queued</option><option value="Scanning">Scanning</option><option value="Completed">Completed</option><option value="Failed">Failed</option></select>
          <select className="form-select app-select filter-select" aria-label="Filter by risk" value={risk} onChange={(event) => { setRisk(event.target.value); setPage(1) }}><option>All risks</option>{severityLevels.map((level) => <option key={level}>{level}</option>)}</select>
        </div>
        <div className="table-responsive"><table className="table app-table align-middle mb-0 scan-history-table"><thead><tr><th>Scan ID</th><th>Website URL</th><th>Scan date</th><th>Scan type</th><th>Total vulnerabilities</th><th>Critical</th><th>High</th><th>Medium</th><th>Low</th><th>Informational</th><th>Risk level</th><th>Scan status</th><th>Actions</th></tr></thead><tbody>
          {scans.map((scan) => {
            const counts = scan.severityCounts
            const completed = scan.scanStatus === 'completed'
            const running = ['queued', 'scanning'].includes(scan.scanStatus)
            return <tr key={scan.scanId}>
              <td><span className="table-primary-text">{scan.scanId}</span></td>
              <td><span className="url-cell" title={scan.url}>{scan.url}</span></td>
              <td>{scan.date}</td>
              <td>{scan.type}</td>
              <td><strong>{scan.totalVulnerabilities}</strong></td>
              {severityLevels.map((level) => <td key={level}><span className={`severity-count severity-count-${level.toLowerCase()}`}>{counts[level]}</span></td>)}
              <td><SeverityBadge severity={scan.risk} /></td>
              <td><span className={`status-pill status-${scan.scanStatus === 'completed' ? 'completed' : scan.scanStatus === 'failed' ? 'failed' : 'in-progress'}`}><i />{scan.status}</span></td>
              <td><div className="row-actions history-row-actions">
                <button type="button" title="View scan details" aria-label={`View details for ${scan.scanId}`} onClick={() => viewDetails(scan)}><Eye size={16} /></button>
                <button type="button" title="View vulnerabilities" aria-label={`View vulnerabilities for ${scan.scanId}`} onClick={() => viewVulnerabilities(scan)} disabled={!completed}><List size={16} /></button>
                <button type="button" title="Generate report" aria-label={`Generate report for ${scan.scanId}`} onClick={() => generateReport(scan)} disabled={!completed}><FileOutput size={16} /></button>
                <button type="button" title="View report" aria-label={`View report for ${scan.scanId}`} onClick={() => generateReport(scan)} disabled={!completed}><FileOutput size={16} /></button>
                <button type="button" title="Download PDF report" aria-label={`Download report for ${scan.scanId}`} onClick={() => downloadReport(scan)} disabled={!completed}><Download size={16} /></button>
                <button type="button" title="Delete scan" aria-label={`Delete scan ${scan.scanId}`} onClick={() => deleteScan(scan)} disabled={running}><Trash2 size={16} /></button>
              </div></td>
            </tr>
          })}
          {!loading && !scans.length && <tr><td className="empty-state" colSpan="13">{loadError || 'No scan history matches your search and filters.'}</td></tr>}
          {loading && <tr><td className="empty-state" colSpan="13">Loading scans…</td></tr>}
        </tbody></table></div>
        <PageControls page={page} pages={pagination.pages} total={pagination.total} onChange={setPage} />
      </section>

      <Modal open={!!selectedScan} onClose={() => setSelectedScan(null)} title="Scan details" size="report-modal">
        {selectedScan && <div className="scan-detail-modal">
          <div className="report-preview-heading"><div><span className="page-eyebrow">{selectedScan.status.toUpperCase()} {selectedScan.isDemo ? 'DEMO SCAN' : 'PASSIVE SCAN'}</span><h3>{selectedScan.scanId}</h3></div><SeverityBadge severity={selectedScan.risk} /></div>
          <ScanSummary scan={selectedScan} />
          <section className="report-preview-section">
            <div className="report-section-heading"><h4>Vulnerability details</h4><span>{selectedScan.vulnerabilities.length} findings</span></div>
            {selectedScan.vulnerabilities.length
              ? <div className="report-detail-list"><FindingDetails findings={selectedScan.vulnerabilities} /></div>
              : <p className="report-empty-findings">{selectedScan.scanStatus === 'completed' ? 'No vulnerability details are associated with this scan.' : 'Findings will be available after this scan completes.'}</p>}
          </section>
          <p className="demo-note mt-3 mb-0">{selectedScan.isDemo ? 'These are clearly labeled demo results and are not a real scan.' : 'These results are from an authorized passive scan. Validate findings before remediation.'}</p>
        </div>}
      </Modal>

      <Modal open={!!selectedReport} onClose={() => setSelectedReport(null)} title="Scan report preview" size="report-modal">
        {selectedReport && <ReportPreview scan={selectedReport} onDownload={downloadReport} />}
      </Modal>
    </>
  )
}
