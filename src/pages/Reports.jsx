import { useMemo, useRef, useState } from 'react'
import { Download, Eye, FileText, Printer, Search } from 'lucide-react'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { toast } from 'react-toastify'
import PageHeader from '../components/PageHeader'
import SeverityBadge from '../components/SeverityBadge'
import Modal from '../components/Modal'
import { PageControls } from '../components/DataTable'
import { reports, severityColors, vulnerabilities } from '../data/mockData'

const severityLevels = ['Critical', 'High', 'Medium', 'Low']
const severityRank = { Critical: 0, High: 1, Medium: 2, Low: 3 }

function getReportFindings(report) {
  const hostname = new URL(report.url).hostname
  return vulnerabilities.filter((finding) => new URL(finding.url).hostname === hostname)
}

function getReportSummary(report) {
  const findings = getReportFindings(report)
  const counts = Object.fromEntries(severityLevels.map((severity) => [
    severity,
    findings.filter((finding) => finding.severity === severity).length,
  ]))
  const risk = findings.length
    ? findings.reduce((highest, finding) => severityRank[finding.severity] < severityRank[highest] ? finding.severity : highest, 'Low')
    : 'Low'
  const score = Math.max(0, 100 - counts.Critical * 22 - counts.High * 14 - counts.Medium * 7 - counts.Low * 3)
  return { findings, counts, risk, score }
}

function drawReportBrand(pdf) {
  pdf.setFillColor(16, 29, 53)
  pdf.rect(0, 0, 297, 34, 'F')
  pdf.setDrawColor(255, 255, 255)
  pdf.setLineWidth(1.3)
  pdf.line(17, 8, 23, 10)
  pdf.line(23, 10, 23, 17)
  pdf.line(23, 17, 20, 22)
  pdf.line(20, 22, 17, 24)
  pdf.line(17, 24, 14, 22)
  pdf.line(14, 22, 11, 17)
  pdf.line(11, 17, 11, 10)
  pdf.line(11, 10, 17, 8)
  pdf.setTextColor(255, 255, 255)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(18)
  pdf.text('SecureScan', 29, 16)
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(8)
  pdf.setTextColor(190, 204, 229)
  pdf.text('WEB APPLICATION VULNERABILITY DETECTION REPORT', 29, 24)
}

function addPdfFooter(pdf) {
  const pageCount = pdf.internal.getNumberOfPages()
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page)
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    pdf.setDrawColor(222, 228, 238)
    pdf.setLineWidth(0.25)
    pdf.line(12, pageHeight - 13, pageWidth - 12, pageHeight - 13)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(7)
    pdf.setTextColor(119, 131, 151)
    pdf.text('SecureScan · Illustrative demo data · Not a real security scan', 12, pageHeight - 7)
    pdf.text(`Page ${page} of ${pageCount}`, pageWidth - 12, pageHeight - 7, { align: 'right' })
  }
}

function generatePdf(report) {
  const summary = getReportSummary(report)
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const pageWidth = pdf.internal.pageSize.getWidth()
  drawReportBrand(pdf)
  pdf.setTextColor(29, 43, 64)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(15)
  pdf.text('Web Application Vulnerability Detection Report', 12, 45)
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(9)
  pdf.setTextColor(96, 110, 132)
  pdf.text(`Report ID: ${report.id}`, 12, 52)

  autoTable(pdf, {
    startY: 57,
    head: [['Target website', 'Scan date', 'Security score', 'Overall risk', 'Total vulnerabilities']],
    body: [[report.url, report.date, `${summary.score} / 100`, summary.risk, String(summary.findings.length)]],
    theme: 'grid',
    margin: { left: 12, right: 12, bottom: 18 },
    styles: { font: 'helvetica', fontSize: 8, cellPadding: 3.2, textColor: [48, 61, 81], lineColor: [224, 230, 239] },
    headStyles: { fillColor: [239, 243, 251], textColor: [71, 88, 117], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 82 }, 1: { cellWidth: 38 }, 2: { cellWidth: 32 }, 3: { cellWidth: 32 }, 4: { cellWidth: 40 } },
  })

  const summaryY = (pdf.lastAutoTable?.finalY || 75) + 8
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(10)
  pdf.setTextColor(29, 43, 64)
  pdf.text('Vulnerability Summary', 12, summaryY)
  autoTable(pdf, {
    startY: summaryY + 3,
    head: [['Critical', 'High', 'Medium', 'Low']],
    body: [[String(summary.counts.Critical), String(summary.counts.High), String(summary.counts.Medium), String(summary.counts.Low)]],
    theme: 'grid',
    margin: { left: 12, right: pageWidth - 156, bottom: 18 },
    styles: { font: 'helvetica', fontSize: 9, halign: 'center', cellPadding: 3, lineColor: [224, 230, 239] },
    headStyles: { fillColor: [239, 243, 251], textColor: [71, 88, 117], fontStyle: 'bold' },
    didParseCell(data) {
      if (data.section === 'head') {
        const rgb = severityColors[data.cell.raw]
        if (rgb) {
          const channels = rgb.match(/[a-f\d]{2}/gi).map((hex) => Number.parseInt(hex, 16))
          data.cell.styles.textColor = channels
        }
      }
    },
  })

  const detailsY = (pdf.lastAutoTable?.finalY || summaryY + 24) + 9
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(10)
  pdf.setTextColor(29, 43, 64)
  pdf.text('Detailed Vulnerability Findings', 12, detailsY)
  const detailRows = summary.findings.length
    ? summary.findings.map((finding) => [finding.name, finding.severity, finding.url, finding.description, finding.impact])
    : [['No sample vulnerabilities', 'Low', report.url, 'No matching detail records exist in the current mock dataset.', 'This demo report does not represent a real website assessment.']]
  autoTable(pdf, {
    startY: detailsY + 3,
    head: [['Vulnerability', 'Severity', 'Affected URL', 'Description', 'Potential Impact']],
    body: detailRows,
    theme: 'grid',
    margin: { left: 12, right: 12, bottom: 18 },
    styles: { font: 'helvetica', fontSize: 7, cellPadding: 2.5, overflow: 'linebreak', valign: 'top', textColor: [48, 61, 81], lineColor: [224, 230, 239] },
    headStyles: { fillColor: [25, 42, 69], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 37 }, 1: { cellWidth: 20 }, 2: { cellWidth: 51 }, 3: { cellWidth: 74 }, 4: { cellWidth: 85 } },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 1) {
        const rgb = severityColors[data.cell.raw]
        if (rgb) {
          const channels = rgb.match(/[a-f\d]{2}/gi).map((hex) => Number.parseInt(hex, 16))
          data.cell.styles.textColor = channels
          data.cell.styles.fontStyle = 'bold'
        }
      }
    },
  })

  pdf.addPage()
  drawReportBrand(pdf)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(13)
  pdf.setTextColor(29, 43, 64)
  pdf.text('Recommended Security Fixes', 12, 46)
  autoTable(pdf, {
    startY: 52,
    head: [['Vulnerability', 'Severity', 'Recommended Fix']],
    body: summary.findings.length
      ? summary.findings.map((finding) => [finding.name, finding.severity, finding.fix])
      : [['No sample findings', 'Low', 'Validate the target with an authorized assessment before taking remediation action.']],
    theme: 'grid',
    margin: { left: 12, right: 12, bottom: 18 },
    styles: { font: 'helvetica', fontSize: 8, cellPadding: 3.5, overflow: 'linebreak', valign: 'top', textColor: [48, 61, 81], lineColor: [224, 230, 239] },
    headStyles: { fillColor: [25, 42, 69], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 52 }, 1: { cellWidth: 25 }, 2: { cellWidth: 190 } },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 1) {
        const rgb = severityColors[data.cell.raw]
        if (rgb) {
          const channels = rgb.match(/[a-f\d]{2}/gi).map((hex) => Number.parseInt(hex, 16))
          data.cell.styles.textColor = channels
          data.cell.styles.fontStyle = 'bold'
        }
      }
    },
  })
  addPdfFooter(pdf)
  pdf.save(`${report.id.toLowerCase()}-vulnerability-report.pdf`)
}

function ReportPreview({ report, onDownload, onPrint }) {
  const summary = getReportSummary(report)
  return (
    <article className="print-report">
      <header className="report-preview-brand">
        <span className="brand-icon"><FileText size={18} /></span>
        <strong>SecureScan</strong>
        <span>DEMO REPORT</span>
      </header>
      <div className="report-preview-heading">
        <div><span className="page-eyebrow">WEB APPLICATION VULNERABILITY DETECTION REPORT</span><h3>{report.id}</h3></div>
        <div className="report-preview-actions no-print">
          <button type="button" className="btn-outline-custom" onClick={onPrint}><Printer size={15} /> Print</button>
          <button type="button" className="btn-primary-custom" onClick={() => onDownload(report)}><Download size={15} /> Download PDF</button>
        </div>
      </div>
      <div className="report-summary-grid">
        <div><span>Website URL</span><strong>{report.url}</strong></div>
        <div><span>Scan date</span><strong>{report.date}</strong></div>
        <div><span>Total vulnerabilities</span><strong>{summary.findings.length}</strong></div>
        <div><span>Overall risk</span><SeverityBadge severity={summary.risk} /></div>
        <div><span>Security score</span><strong>{summary.score} / 100</strong></div>
      </div>
      <section className="report-preview-section">
        <div className="report-section-heading"><h4>Vulnerability summary</h4><span>{summary.findings.length} sample findings</span></div>
        <div className="report-severity-summary">{severityLevels.map((severity) => <div key={severity}><SeverityBadge severity={severity} /><strong>{summary.counts[severity]}</strong></div>)}</div>
      </section>
      <section className="report-preview-section">
        <div className="report-section-heading"><h4>Detailed vulnerabilities</h4><span>Matching mock records only</span></div>
        {summary.findings.length ? <div className="report-detail-list">{summary.findings.map((finding) => <article className="report-finding" key={finding.id}>
          <div className="report-finding-heading"><div><span className="page-eyebrow">{finding.id}</span><h5>{finding.name}</h5></div><SeverityBadge severity={finding.severity} /></div>
          <div className="report-finding-field"><span>Affected URL</span><p>{finding.url}</p></div>
          <div className="report-finding-field"><span>Description</span><p>{finding.description}</p></div>
          <div className="report-finding-field"><span>Potential impact</span><p>{finding.impact}</p></div>
          <div className="report-finding-field report-fix"><span>Recommended fix</span><p>{finding.fix}</p></div>
        </article>)}</div> : <p className="report-empty-findings">No sample vulnerability details are associated with this website in the mock dataset.</p>}
      </section>
      <footer className="report-preview-footer">SecureScan · Frontend demo · Sample vulnerability data only — not a real scan.</footer>
    </article>
  )
}

export default function Reports() {
  const [query, setQuery] = useState('')
  const [severity, setSeverity] = useState('All severities')
  const [website, setWebsite] = useState('All websites')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const printTimer = useRef(null)
  const reportRows = useMemo(() => reports.map((report) => ({ ...report, ...getReportSummary(report) })), [])
  const websiteOptions = [...new Set(reports.map((report) => report.url))]
  const filtered = useMemo(() => reportRows.filter((report) =>
    `${report.id} ${report.url}`.toLowerCase().includes(query.toLowerCase())
    && (website === 'All websites' || report.url === website)
    && (severity === 'All severities' || report.findings.some((finding) => finding.severity === severity)),
  ), [reportRows, query, severity, website])
  const pages = Math.max(1, Math.ceil(filtered.length / 5))
  const rows = filtered.slice((page - 1) * 5, page * 5)

  function resetPage(update) {
    update()
    setPage(1)
  }

  function download(report) {
    try {
      generatePdf(report)
      toast.success(`PDF report ${report.id} downloaded.`)
    } catch (error) {
      console.error('Unable to generate SecureScan PDF report.', error)
      toast.error('The PDF could not be generated. Please try again.')
    }
  }

  function print(report) {
    setSelected(report)
    window.clearTimeout(printTimer.current)
    printTimer.current = window.setTimeout(() => window.print(), 150)
  }

  return (
    <>
      <PageHeader eyebrow="REPORT GENERATION" title="Security reports" description="Generate, review, and print vulnerability reports from your demo scan data." />
      <div className="demo-banner"><span className="demo-banner-icon"><FileText size={16} /></span><span><strong>Mock data notice</strong> — reports contain the matching sample vulnerability records only, not verified scan results.</span></div>
      <section className="panel report-summary-panel">
        <div className="panel-heading"><div><h2>Report summary</h2><p>Overview of findings included in the available demo reports</p></div><span className="report-total"><FileText size={15} /> {reportRows.length} reports</span></div>
        <div className="report-overview-grid">
          <div><span>Matching sample findings</span><strong>{reportRows.reduce((total, report) => total + report.findings.length, 0)}</strong></div>
          {severityLevels.map((level) => <div key={level}><SeverityBadge severity={level} /><strong>{reportRows.reduce((total, report) => total + report.counts[level], 0)}</strong></div>)}
        </div>
      </section>
      <section className="panel table-panel reports-panel">
        <div className="panel-heading"><div><h2>Generated reports</h2><p>Open a report to review its summary and individual findings</p></div><span className="report-total">{filtered.length} matching</span></div>
        <div className="filter-toolbar">
          <label className="table-search"><Search size={16} /><input placeholder="Search report ID or website…" value={query} onChange={(event) => resetPage(() => setQuery(event.target.value))} /></label>
          <select className="form-select app-select filter-select" aria-label="Filter reports by severity" value={severity} onChange={(event) => resetPage(() => setSeverity(event.target.value))}>
            <option>All severities</option>{severityLevels.map((level) => <option key={level}>{level}</option>)}
          </select>
          <select className="form-select app-select filter-select website-filter" aria-label="Filter reports by website URL" value={website} onChange={(event) => resetPage(() => setWebsite(event.target.value))}>
            <option>All websites</option>{websiteOptions.map((url) => <option key={url} value={url}>{url}</option>)}
          </select>
        </div>
        <div className="table-responsive"><table className="table app-table align-middle mb-0"><thead><tr><th>Report ID</th><th>Website URL</th><th>Scan date</th><th>Vulnerabilities</th><th>Overall risk</th><th>Score</th><th>Actions</th></tr></thead><tbody>
          {rows.map((report) => <tr key={report.id}>
            <td><div className="report-id-cell"><span><FileText size={16} /></span><strong>{report.id}</strong></div></td>
            <td><span className="url-cell" title={report.url}>{report.url}</span></td>
            <td>{report.date}</td>
            <td><strong>{report.findings.length}</strong><span className="report-severity-inline">{severityLevels.map((level) => report.counts[level] > 0 && <span key={level} className={`severity-count severity-count-${level.toLowerCase()}`} title={`${level}: ${report.counts[level]}`}>{report.counts[level]} {level[0]}</span>)}</span></td>
            <td><SeverityBadge severity={report.risk} /></td>
            <td><strong>{report.score}</strong><span className="score-out-of"> / 100</span></td>
            <td><div className="row-actions">
              <button type="button" title="View report" aria-label={`View report ${report.id}`} onClick={() => setSelected(report)}><Eye size={16} /></button>
              <button type="button" title="Download PDF" aria-label={`Download PDF ${report.id}`} onClick={() => download(report)}><Download size={16} /></button>
              <button type="button" title="Print report" aria-label={`Print report ${report.id}`} onClick={() => print(report)}><Printer size={16} /></button>
            </div></td>
          </tr>)}
          {!rows.length && <tr><td className="empty-state" colSpan="7">No reports match your search and filters.</td></tr>}
        </tbody></table></div>
        <PageControls page={page} pages={pages} total={filtered.length} onChange={setPage} />
      </section>
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Report preview" size="report-modal">
        {selected && <ReportPreview report={selected} onDownload={download} onPrint={() => window.print()} />}
      </Modal>
    </>
  )
}
