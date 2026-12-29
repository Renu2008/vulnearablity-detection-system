export const severityLevels = ['Critical', 'High', 'Medium', 'Low', 'Informational']

export function getSeverityCounts(findings = []) {
  return Object.fromEntries(severityLevels.map((severity) => [
    severity,
    findings.filter((finding) => finding.severity === severity).length,
  ]))
}

export function getRiskLevel(findings = []) {
  const priority = { Critical: 0, High: 1, Medium: 2, Low: 3, Informational: 4 }
  return findings.reduce((highest, finding) => (
    priority[finding.severity] < priority[highest] ? finding.severity : highest
  ), 'Low')
}
