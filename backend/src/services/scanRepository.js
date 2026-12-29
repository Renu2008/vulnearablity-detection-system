import { pool } from '../config/database.js'
import { HttpError } from '../middleware/httpError.js'
import { parseScanId } from './scanId.js'
export { parseScanId } from './scanId.js'

function formatDate(value) {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export function serializeFinding(row) {
  return {
    id: String(row.id),
    vulnerabilityName: row.vulnerability_name,
    name: row.vulnerability_name,
    severity: row.severity,
    affectedUrl: row.affected_url,
    url: row.affected_url,
    description: row.description,
    potentialImpact: row.potential_impact,
    impact: row.potential_impact,
    recommendedFix: row.recommended_fix,
    fix: row.recommended_fix,
    detectionStatus: row.detection_status,
  }
}

export function serializeScan(row, vulnerabilities = []) {
  const risk = row.critical_count > 0 ? 'Critical'
    : row.high_count > 0 ? 'High'
      : row.medium_count > 0 ? 'Medium'
      : row.low_count > 0 ? 'Low'
        : row.informational_count > 0 ? 'Informational' : 'Low'
  const scanDate = formatDate(row.started_at)
  return {
    id: String(row.id),
    scanId: `SCN-${row.id}`,
    targetUrl: row.target_url,
    url: row.target_url,
    websiteUrl: row.target_url,
    scanDate,
    date: scanDate ? new Date(scanDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }) : 'Date unavailable',
    scanType: row.scan_type,
    type: row.scan_type,
    scanStatus: row.scan_status,
    status: row.scan_status.charAt(0).toUpperCase() + row.scan_status.slice(1),
    scanMode: row.scan_mode,
    isDemo: row.scan_mode === 'demo',
    totalVulnerabilities: row.total_vulnerabilities,
    severityCounts: {
      Critical: row.critical_count,
      High: row.high_count,
      Medium: row.medium_count,
      Low: row.low_count,
      Informational: row.informational_count,
    },
    risk,
    securityScore: row.security_score,
    startedAt: scanDate,
    completedAt: formatDate(row.completed_at),
    vulnerabilities,
  }
}

export async function getOwnedScan(userId, scanId, { includeVulnerabilities = true } = {}) {
  const id = parseScanId(scanId)
  const [scans] = await pool.execute(
    'SELECT * FROM scans WHERE id = ? AND user_id = ? LIMIT 1',
    [id, userId],
  )
  if (!scans[0]) throw new HttpError(404, 'Scan was not found.')

  let findings = []
  if (includeVulnerabilities) {
    const [rows] = await pool.execute(
      "SELECT id, vulnerability_name, severity, affected_url, description, potential_impact, recommended_fix, detection_status FROM vulnerabilities WHERE scan_id = ? ORDER BY FIELD(severity, 'Critical', 'High', 'Medium', 'Low', 'Informational'), id ASC",
      [id],
    )
    findings = rows.map(serializeFinding)
  }
  return serializeScan(scans[0], findings)
}

export { pool }
