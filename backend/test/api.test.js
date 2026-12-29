import test from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { app } from '../src/app.js'

const secret = 'unit-test-secret-value-with-at-least-thirty-two-characters'

test('health is public and private scan routes require a bearer token', async () => {
  process.env.JWT_SECRET = secret
  const server = app.listen(0, '127.0.0.1')
  try {
    await new Promise((resolve) => server.once('listening', resolve))
    const base = `http://127.0.0.1:${server.address().port}`
    const health = await fetch(`${base}/api/health`)
    assert.equal(health.status, 200)
    assert.deepEqual(await health.json(), { status: 'ok' })

    const scans = await fetch(`${base}/api/scans`)
    assert.equal(scans.status, 401)
    const dashboard = await fetch(`${base}/api/dashboard`)
    assert.equal(dashboard.status, 401)
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  }
})

test('JWT auth rejects tokens with an invalid user identifier', async () => {
  process.env.JWT_SECRET = secret
  const token = jwt.sign({ email: 'test@example.test' }, secret, { subject: 'not-a-number' })
  const server = app.listen(0, '127.0.0.1')
  try {
    await new Promise((resolve) => server.once('listening', resolve))
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/scans`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    assert.equal(response.status, 401)
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  }
})

test('scan API rejects active scans and missing authorization before database access', async () => {
  process.env.JWT_SECRET = secret
  const token = jwt.sign({ email: 'test@example.test' }, secret, { subject: '1' })
  const server = app.listen(0, '127.0.0.1')
  try {
    await new Promise((resolve) => server.once('listening', resolve))
    const endpoint = `http://127.0.0.1:${server.address().port}/api/scans`
    const activeResponse = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target_url: 'https://app.example.test',
        scan_type: 'active',
        authorization_confirmed: true,
      }),
    })
    assert.equal(activeResponse.status, 400)
    assert.match((await activeResponse.json()).error, /Active scans are disabled/)

    const unconfirmedResponse = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target_url: 'https://app.example.test',
        scan_type: 'passive',
        authorization_confirmed: false,
      }),
    })
    assert.equal(unconfirmedResponse.status, 400)
    assert.match((await unconfirmedResponse.json()).error, /Confirm that you own/)
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  }
})

test('bcrypt stores a hash and verifies only the matching password', async () => {
  const hash = await bcrypt.hash('SecurePass!123', 4)
  assert.notEqual(hash, 'SecurePass!123')
  assert.equal(await bcrypt.compare('SecurePass!123', hash), true)
  assert.equal(await bcrypt.compare('wrong password', hash), false)
})
