
import { pool } from '../config/database.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { serializeFinding, serializeScan } from '../services/scanRepository.js'

export const getDashboardSummary = asyncHandler(async (request, response) => {
  const [summaryRows] = await pool.execute(
    `SELECT COUNT(DISTINCT target_url) AS websites_scanned,
      COALESCE(SUM(total_vulnerabilities), 0) AS total_vulnerabilities,
      COALESCE(SUM(critical_count), 0) AS critical_count,
      COALESCE(SUM(high_count), 0) AS high_count,
      COALESCE(SUM(medium_count), 0) AS medium_count,
      COALESCE(SUM(low_count), 0) AS low_count,
      COALESCE(SUM(informational_count), 0) AS informational_count
     FROM scans
     WHERE user_id = ? AND scan_status = 'completed'`,
    [request.user.id],
  )

  const [scanRows] = await pool.execute(
    'SELECT * FROM scans WHERE user_id = ? ORDER BY started_at DESC, id DESC LIMIT 5',
    [request.user.id],
  )

  const [findingRows] = await pool.execute(
    `SELECT v.*, s.id AS parent_scan_id, s.started_at AS scan_started_at
     FROM vulnerabilities v
     JOIN scans s ON s.id = v.scan_id
     WHERE s.user_id = ? AND s.scan_status = 'completed'
     ORDER BY v.created_at DESC, v.id DESC LIMIT 4`,
    [request.user.id],
  )

  const [activityRows] = await pool.execute(
    `SELECT DATE(started_at) AS scan_day,
      COUNT(*) AS scans,
      COALESCE(SUM(total_vulnerabilities), 0) AS findings
     FROM scans
     WHERE user_id = ? AND scan_status = 'completed'
       AND started_at >= DATE_SUB(CURDATE(), INTERVAL 89 DAY)
     GROUP BY DATE(started_at)
     ORDER BY scan_day`,
    [request.user.id],
  )

  const [typeRows] = await pool.execute(
    `SELECT vulnerability_name AS name, COUNT(*) AS count
     FROM vulnerabilities v
     JOIN scans s ON s.id = v.scan_id
     WHERE s.user_id = ? AND s.scan_status = 'completed'
     GROUP BY vulnerability_name
     ORDER BY count DESC, vulnerability_name ASC LIMIT 5`,
    [request.user.id],
  )

  const summary = summaryRows[0]

  return response.json({
    summary: {
      totalWebsitesScanned: summary.websites_scanned,
      totalVulnerabilities: summary.total_vulnerabilities,
      severityCounts: {
        Critical: summary.critical_count,
        High: summary.high_count,
        Medium: summary.medium_count,
        Low: summary.low_count,
        Informational: summary.informational_count,
      },
    },

    recentScans: scanRows.map((row) => serializeScan(row)),

    recentVulnerabilities: findingRows.map((row) => ({
      ...serializeFinding(row),
      scanId: `SCN-${row.parent_scan_id}`,
      scanDate: row.scan_started_at,
    })),

    scanActivity: activityRows.map((row) => ({
      day: row.scan_day,
      scans: row.scans,
      findings: row.findings,
    })),

    vulnerabilityTypes: typeRows,
  })
})
