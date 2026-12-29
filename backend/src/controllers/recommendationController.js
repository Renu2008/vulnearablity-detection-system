import { pool } from '../config/database.js'
import { asyncHandler } from '../middleware/asyncHandler.js'

const recommendationCatalog = [
  {
    key: /sql injection|sql query|database injection/i,
    name: 'SQL Injection Prevention',
    severity: 'Critical',
    description: 'Prevent untrusted input from changing the structure of database queries.',
    fix: 'Use parameterized queries, validate input with allowlists, and restrict database account privileges.',
  },
  {
    key: /cross.site scripting|\bxss\b/i,
    name: 'Cross-Site Scripting Prevention',
    severity: 'High',
    description: 'Ensure user-provided data is safe to render in every browser context.',
    fix: 'Apply context-aware output encoding, sanitize permitted HTML, and add a Content Security Policy.',
  },
  {
    key: /tls|https|transport security/i,
    name: 'HTTPS Configuration',
    severity: 'High',
    description: 'Protect data in transit with current TLS settings and consistent HTTPS usage.',
    fix: 'Redirect HTTP to HTTPS, enable current TLS versions, and review certificate renewal and cipher configuration.',
  },
  {
    key: /security header|content.security.policy|clickjacking/i,
    name: 'Security Headers',
    severity: 'Medium',
    description: 'Use browser security headers as defense in depth.',
    fix: 'Set a tested Content-Security-Policy, X-Content-Type-Options, Referrer-Policy, and frame-ancestors policy.',
  },
  {
    key: /authentication|login|password|session management/i,
    name: 'Authentication Security',
    severity: 'High',
    description: 'Reduce the chance of unauthorized account access and session misuse.',
    fix: 'Use MFA, rate-limit authentication attempts, securely hash passwords, and rotate sessions after sign-in.',
  },
  {
    key: /cookie/i,
    name: 'Secure Cookie Configuration',
    severity: 'Medium',
    description: 'Limit how session cookies are exposed and transmitted.',
    fix: 'Set Secure, HttpOnly, and an appropriate SameSite attribute. Use risk-appropriate session lifetimes.',
  },
]

export const getRecommendations = asyncHandler(async (request, response) => {
  const [rows] = await pool.execute(
    `SELECT DISTINCT v.vulnerability_name
     FROM vulnerabilities v
     INNER JOIN scans s ON s.id = v.scan_id
     WHERE s.user_id = ? AND s.scan_status = 'completed'`,
    [request.user.id],
  )
  const findingNames = rows.map((row) => row.vulnerability_name)
  const recommendations = recommendationCatalog
    .filter((recommendation) => findingNames.some((name) => recommendation.key.test(name)))
    .map(({ key, ...recommendation }) => recommendation)
  return response.json({ recommendations })
})
