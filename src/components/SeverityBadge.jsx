export default function SeverityBadge({ severity }) {
  const tone = (severity || 'unknown').toLowerCase()
  return <span className={`severity-badge severity-${tone}`}>{severity}</span>
}
