import test from 'node:test'
import assert from 'node:assert/strict'
import { serializeScan } from '../src/services/scanRepository.js'

test('scan serialization preserves informational counts and risk classification', () => {
  const scan = serializeScan({
    id: 21,
    target_url: 'https://authorized.example.test',
    scan_type: 'passive',
    scan_mode: 'zap-passive',
    scan_status: 'completed',
    total_vulnerabilities: 2,
    critical_count: 0,
    high_count: 0,
    medium_count: 0,
    low_count: 0,
    informational_count: 2,
    security_score: 100,
    started_at: new Date('2026-03-20T12:00:00.000Z'),
    completed_at: new Date('2026-03-20T12:01:00.000Z'),
  })

  assert.equal(scan.risk, 'Informational')
  assert.equal(scan.severityCounts.Informational, 2)
})
