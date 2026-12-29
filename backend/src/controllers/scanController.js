import { rateLimit } from 'express-rate-limit'
import { pool } from '../config/database.js'
import { HttpError } from '../middleware/httpError.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { createDemoFindings } from '../services/demoScanService.js'
import { validateScanTarget } from '../services/targetAuthorization.js'
import { runZapPassiveScan } from '../services/zapService.js'
import { getOwnedScan, parseScanId, serializeScan } from '../services/scanRepository.js'

const activeJobs = new Set()
const severityKeys = ['Critical', 'High', 'Medium', 'Low', 'Informational']
const supportedSeverities = severityKeys

export const scanCreationLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  keyGenerator: (request) => String(request.user.id),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Scan limit reached. Try again in an hour.' },
})

function summarizeFindings(findings) {
  const counts = Object.fromEntries(severityKeys.map((severity) => [
    severity,
    findings.filter((finding) => finding.severity === severity).length,
  ]))
  const score = Math.max(0, 100 - counts.Critical * 25 - counts.High * 15 - counts.Medium * 8 - counts.Low * 3)
  return { counts, score }
}

async function finishScan(scanId, targetUrl, scanMode) {
  activeJobs.add(scanId)
  try {
    await pool.execute('UPDATE scans SET scan_status = ? WHERE id = ?', ['scanning', scanId])
    const findings = scanMode === 'demo'
      ? createDemoFindings(targetUrl)
      : await runZapPassiveScan(targetUrl, scanId)
    const { counts, score } = summarizeFindings(findings)
    const connection = await pool.getConnection()
    try {
      await connection.beginTransaction()
      for (const finding of findings) {
        await connection.execute(
          `INSERT INTO vulnerabilities
            (scan_id, vulnerability_name, severity, affected_url, description, potential_impact, recommended_fix, detection_status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            scanId,
            String(finding.vulnerabilityName || 'Uncategorized finding').slice(0, 255),
            supportedSeverities.includes(finding.severity) ? finding.severity : 'Low',
            String(finding.affectedUrl || targetUrl).slice(0, 2048),
            String(finding.description || 'No description was returned.').slice(0, 10000),
            String(finding.potentialImpact || 'Review this finding and validate its impact.').slice(0, 10000),
            String(finding.recommendedFix || 'Review the finding and apply an appropriate remediation.').slice(0, 10000),
            String(finding.detectionStatus || 'Detected').slice(0, 80),
          ],
        )
      }
      await connection.execute(
        `UPDATE scans SET scan_status = 'completed', total_vulnerabilities = ?,
          critical_count = ?, high_count = ?, medium_count = ?, low_count = ?, informational_count = ?,
          security_score = ?, completed_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [
          findings.length, counts.Critical, counts.High, counts.Medium, counts.Low,
          counts.Informational, score, scanId,
        ],
      )
      await connection.commit()
    } catch (error) {
      await connection.rollback()
      throw error
    } finally {
      connection.release()
    }
  } catch (error) {
    console.error(`Scan ${scanId} failed:`, error)
    try {
      await pool.execute(
        "UPDATE scans SET scan_status = 'failed', completed_at = CURRENT_TIMESTAMP WHERE id = ?",
        [scanId],
      )
    } catch (updateError) {
      console.error(`Unable to persist failure for scan ${scanId}:`, updateError)
    }
  } finally {
    activeJobs.delete(scanId)
  }
}

export const createScan = asyncHandler(async (request, response) => {
  const { target_url: targetValue, scan_type: scanType, authorization_confirmed: authorizationConfirmed } = request.body || {}
  if (scanType === 'active') throw new HttpError(400, 'Active scans are disabled. Only passive or demo scans are supported.')
  if (scanType && scanType !== 'passive') throw new HttpError(400, 'scan_type must be passive.')
  if (authorizationConfirmed !== true) throw new HttpError(400, 'Confirm that you own or are authorized to assess this target.')

  const scanMode = process.env.SCAN_MODE === 'zap-passive' ? 'zap-passive' : 'demo'
  const target = await validateScanTarget(targetValue, { requireAllowlist: scanMode === 'zap-passive' })
  if (activeJobs.size >= 2) throw new HttpError(429, 'The scanner is busy. Try again shortly.')

  const reservation = Symbol('scan-reservation')
  activeJobs.add(reservation)
  let result
  try {
    const [insertResult] = await pool.execute(
      `INSERT INTO scans
        (user_id, target_url, scan_type, scan_mode, authorization_confirmed, scan_status)
       VALUES (?, ?, 'passive', ?, TRUE, 'queued')`,
      [request.user.id, target.url, scanMode],
    )
    result = insertResult
  } catch (error) {
    activeJobs.delete(reservation)
    throw error
  }
  activeJobs.delete(reservation)
  void finishScan(result.insertId, target.url, scanMode)
  return response.status(202).json({
    scanId: `SCN-${result.insertId}`,
    scanStatus: 'queued',
    status: 'Queued',
    scanMode,
    isDemo: scanMode === 'demo',
    message: scanMode === 'demo'
      ? 'Demo scan queued. The API will return clearly labeled sample findings; no target requests are made.'
      : 'Authorized passive ZAP scan queued. No active scan rules will be run.',
  })
})

export const listScans = asyncHandler(async (request, response) => {
  const requestedPage = Math.max(1, Number.parseInt(request.query.page, 10) || 1)
  const limit = Math.min(100, Math.max(1, Number.parseInt(request.query.limit, 10) || 10))
  const search = typeof request.query.search === 'string' ? request.query.search.trim().slice(0, 200) : ''
  const risk = ['Critical', 'High', 'Medium', 'Low', 'Informational'].includes(request.query.risk) ? request.query.risk : ''
  const status = ['queued', 'scanning', 'completed', 'failed'].includes(request.query.status) ? request.query.status : ''

  const filters = ['user_id = ?']
  const values = [request.user.id]
  if (search) {
    filters.push('(target_url LIKE ? OR CAST(id AS CHAR) LIKE ?)')
    values.push(`%${search}%`, `%${search.replace(/^SCN-/i, '')}%`)
  }
  if (risk) {
    const riskExpression = "CASE WHEN critical_count > 0 THEN 'Critical' WHEN high_count > 0 THEN 'High' WHEN medium_count > 0 THEN 'Medium' WHEN low_count > 0 THEN 'Low' WHEN informational_count > 0 THEN 'Informational' ELSE 'Low' END"
    filters.push(`${riskExpression} = ?`)
    values.push(risk)
  }
  if (status) {
    filters.push('scan_status = ?')
    values.push(status)
  }
  const where = filters.join(' AND ')
  const [[countResult]] = await pool.execute(`SELECT COUNT(*) AS total FROM scans WHERE ${where}`, values)
  const pages = Math.max(1, Math.ceil(countResult.total / limit))
  const page = Math.min(requestedPage, pages)
  const [rows] = await pool.execute(
    `SELECT * FROM scans WHERE ${where} ORDER BY started_at DESC, id DESC LIMIT ? OFFSET ?`,
    [...values, limit, (page - 1) * limit],
  )
  return response.json({
    scans: rows.map((row) => serializeScan(row)),
    pagination: { page, limit, total: countResult.total, pages },
  })
})

export const getScan = asyncHandler(async (request, response) => {
  return response.json({ scan: await getOwnedScan(request.user.id, request.params.id) })
})

export const getScanVulnerabilities = asyncHandler(async (request, response) => {
  const scan = await getOwnedScan(request.user.id, request.params.id)
  return response.json({ scan, vulnerabilities: scan.vulnerabilities })
})

export const deleteScan = asyncHandler(async (request, response) => {
  const id = parseScanId(request.params.id)
  const [rows] = await pool.execute(
    'SELECT scan_status FROM scans WHERE id = ? AND user_id = ? LIMIT 1',
    [id, request.user.id],
  )
  if (!rows[0]) throw new HttpError(404, 'Scan was not found.')
  if (['queued', 'scanning'].includes(rows[0].scan_status)) {
    throw new HttpError(409, 'A scan cannot be deleted while it is still running.')
  }
  const [result] = await pool.execute(
    "DELETE FROM scans WHERE id = ? AND user_id = ? AND scan_status IN ('completed', 'failed')",
    [id, request.user.id],
  )
  if (!result.affectedRows) throw new HttpError(404, 'Scan was not found.')
  return response.status(204).end()
})
