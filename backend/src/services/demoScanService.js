const sampleFindings = [
  {
    vulnerabilityName: 'SQL Injection',
    severity: 'Critical',
    description: 'Sample finding: untrusted input may be used in a database query without adequate parameterization.',
    potentialImpact: 'If this condition existed in an application, data could be exposed or altered.',
    recommendedFix: 'Use parameterized queries, validate input with allowlists, and apply least-privilege database permissions.',
    path: '/api/products',
  },
  {
    vulnerabilityName: 'Cross-Site Scripting (XSS)',
    severity: 'High',
    description: 'Sample finding: user-controlled content may be rendered without context-aware output encoding.',
    potentialImpact: 'If present, this pattern could allow script injection into pages viewed by other users.',
    recommendedFix: 'Encode output for its HTML context, sanitize permitted rich text, and deploy a restrictive Content Security Policy.',
    path: '/search',
  },
  {
    vulnerabilityName: 'Missing Security Headers',
    severity: 'Medium',
    description: 'Sample finding: one or more recommended browser security headers were not observed.',
    potentialImpact: 'Browsers may not receive defense-in-depth instructions that reduce exposure to common web risks.',
    recommendedFix: 'Configure and test Content-Security-Policy, X-Content-Type-Options, and Referrer-Policy.',
    path: '/',
  },
  {
    vulnerabilityName: 'Insecure Cookie Configuration',
    severity: 'Medium',
    description: 'Sample finding: a session cookie may be missing one or more protective attributes.',
    potentialImpact: 'Session data may be more exposed to client-side scripts or insecure transport.',
    recommendedFix: 'Set Secure, HttpOnly, and an appropriate SameSite attribute on session cookies.',
    path: '/account',
  },
  {
    vulnerabilityName: 'Information Disclosure',
    severity: 'Low',
    description: 'Sample finding: a response may reveal implementation details that are not needed by users.',
    potentialImpact: 'Detailed errors may help an observer understand the application stack or structure.',
    recommendedFix: 'Return generic errors to clients and keep diagnostic details in access-controlled logs.',
    path: '/status',
  },
]

export function createDemoFindings(targetUrl) {
  const target = new URL(targetUrl)
  return sampleFindings.map((finding) => ({
    ...finding,
    affectedUrl: new URL(finding.path, target.origin).toString(),
    detectionStatus: 'Demo finding',
  }))
}
