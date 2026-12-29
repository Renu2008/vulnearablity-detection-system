export const severityColors = {
  Critical: '#e5484d',
  High: '#f08c32',
  Medium: '#d97706',
  Low: '#2ca878',
  Informational: '#4770a9',
}

export const dashboardStats = [
  { label: 'Websites scanned', value: '24', delta: '+3 this month', icon: 'globe', tone: 'blue' },
  { label: 'Total vulnerabilities', value: '87', delta: 'Across all scans', icon: 'bug', tone: 'violet' },
  { label: 'Critical issues', value: '8', delta: 'Requires attention', icon: 'shield', tone: 'red' },
  { label: 'High severity', value: '19', delta: 'Review recommended', icon: 'triangle', tone: 'orange' },
  { label: 'Medium severity', value: '35', delta: 'Across all scans', icon: 'activity', tone: 'amber' },
  { label: 'Low severity', value: '25', delta: 'Across all scans', icon: 'check', tone: 'green' },
]

export const severityData = [
  { name: 'Critical', value: 8, color: severityColors.Critical },
  { name: 'High', value: 19, color: severityColors.High },
  { name: 'Medium', value: 35, color: severityColors.Medium },
  { name: 'Low', value: 25, color: severityColors.Low },
]

export const scanActivity = [
  { day: 'Jun 01', scans: 4, findings: 18 },
  { day: 'Jun 05', scans: 7, findings: 24 },
  { day: 'Jun 09', scans: 5, findings: 16 },
  { day: 'Jun 13', scans: 9, findings: 31 },
  { day: 'Jun 17', scans: 6, findings: 22 },
  { day: 'Jun 21', scans: 11, findings: 35 },
  { day: 'Jun 25', scans: 8, findings: 27 },
]

export const vulnerabilityTypes = [
  { name: 'Injection', count: 18 },
  { name: 'XSS', count: 14 },
  { name: 'Security headers', count: 23 },
  { name: 'Cookie issues', count: 12 },
  { name: 'Disclosure', count: 20 },
]

export const vulnerabilities = [
  { id: 'VUL-2041', name: 'SQL Injection', severity: 'Critical', url: 'https://acme-shop.example/api/products', description: 'A database query may include untrusted input without adequate parameterization.', status: 'Open', impact: 'An attacker could access or alter data if this condition is present in a production application.', fix: 'Use parameterized queries or prepared statements. Validate input with allowlists and apply least-privilege database permissions.' },
  { id: 'VUL-2038', name: 'Cross-Site Scripting (XSS)', severity: 'High', url: 'https://acme-shop.example/search?q=', description: 'User-controlled content may be rendered in a browser without context-aware output encoding.', status: 'Open', impact: 'This pattern could allow script injection into pages viewed by other users.', fix: 'Encode output for its HTML context, sanitize rich text with a maintained library, and deploy a restrictive Content Security Policy.' },
  { id: 'VUL-2034', name: 'Missing Security Headers', severity: 'Medium', url: 'https://acme-shop.example/', description: 'One or more recommended browser security headers were not observed in the demo scan.', status: 'In progress', impact: 'Browsers may not receive defense-in-depth instructions that reduce exposure to common web attacks.', fix: 'Configure and test headers such as Content-Security-Policy, X-Content-Type-Options, and Referrer-Policy.' },
  { id: 'VUL-2029', name: 'Insecure Cookie Configuration', severity: 'Medium', url: 'https://acme-shop.example/account', description: 'A session cookie appears to be missing one or more protective attributes.', status: 'Open', impact: 'Session data may be more exposed to client-side scripts or insecure transport.', fix: 'Set Secure, HttpOnly, and an appropriate SameSite attribute on session cookies. Avoid storing secrets in client-side storage.' },
  { id: 'VUL-2023', name: 'Information Disclosure', severity: 'Low', url: 'https://acme-shop.example/status', description: 'A response may reveal implementation details that are not needed by users.', status: 'Resolved', impact: 'Detailed errors can help an observer understand the application stack or internal structure.', fix: 'Return generic errors to clients and keep diagnostic details in access-controlled server logs.' },
  { id: 'VUL-2018', name: 'Outdated TLS Configuration', severity: 'High', url: 'https://portal.northstar.example/', description: 'The demo record indicates legacy transport settings should be reviewed.', status: 'Open', impact: 'Older protocol and cipher choices can weaken confidentiality and integrity protections.', fix: 'Use current TLS versions and approved cipher suites. Verify changes with your organization’s standard configuration tests.' },
  { id: 'VUL-2012', name: 'Verbose Error Messages', severity: 'Low', url: 'https://docs.orbit.example/login', description: 'A demo response included an overly detailed error message.', status: 'In progress', impact: 'Detailed errors may reveal information useful for mapping application behavior.', fix: 'Show consistent, user-safe errors and record detailed diagnostic context in protected logs.' },
]

export const recentScans = [
  { id: 'SCN-2024', url: 'https://acme-shop.example', date: 'Jun 25, 2025', type: 'Active', findings: 12, risk: 'High', status: 'Completed' },
  { id: 'SCN-2023', url: 'https://portal.northstar.example', date: 'Jun 24, 2025', type: 'Passive', findings: 6, risk: 'Medium', status: 'Completed' },
  { id: 'SCN-2022', url: 'https://docs.orbit.example', date: 'Jun 22, 2025', type: 'Active', findings: 3, risk: 'Low', status: 'Completed' },
  { id: 'SCN-2021', url: 'https://app.greenfield.example', date: 'Jun 20, 2025', type: 'Passive', findings: 9, risk: 'High', status: 'Completed' },
]

export const recommendations = [
  { name: 'SQL Injection Prevention', severity: 'Critical', description: 'Prevent untrusted input from changing the structure of database queries.', fix: 'Use parameterized queries, validate input with allowlists, and restrict database account privileges.' },
  { name: 'Cross-Site Scripting Prevention', severity: 'High', description: 'Ensure user-provided data is safe to render in every browser context.', fix: 'Apply context-aware output encoding, sanitize permitted HTML, and add a Content Security Policy.' },
  { name: 'HTTPS Configuration', severity: 'High', description: 'Protect data in transit with current TLS settings and consistent HTTPS usage.', fix: 'Redirect HTTP to HTTPS, enable current TLS versions, and review certificate renewal and cipher configuration.' },
  { name: 'Security Headers', severity: 'Medium', description: 'Use browser security headers as defense in depth.', fix: 'Set a tested Content-Security-Policy, X-Content-Type-Options, Referrer-Policy, and frame-ancestors policy.' },
  { name: 'Authentication Security', severity: 'High', description: 'Reduce the chance of unauthorized account access.', fix: 'Use MFA, rate-limit authentication attempts, securely hash passwords, and rotate sessions after sign-in.' },
  { name: 'Secure Cookie Configuration', severity: 'Medium', description: 'Limit how session cookies are exposed and transmitted.', fix: 'Set Secure, HttpOnly, and an appropriate SameSite attribute. Use short, risk-appropriate session lifetimes.' },
]

export const reports = recentScans.map((scan, index) => ({
  id: `RPT-${3108 - index}`,
  url: scan.url,
  date: scan.date,
  findings: scan.findings,
  risk: scan.risk,
  status: 'Ready',
}))

export const chartTooltipStyle = {
  border: '1px solid #e8edf4',
  borderRadius: '10px',
  boxShadow: '0 8px 24px rgba(20, 36, 64, .1)',
}
