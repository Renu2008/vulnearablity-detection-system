import test from 'node:test'
import assert from 'node:assert/strict'
import { validateScanTarget } from '../src/services/targetAuthorization.js'
import { parseScanId } from '../src/services/scanId.js'

test('demo URL validation does not resolve or contact an external hostname', async () => {
  const target = await validateScanTarget('https://app.example.test/path')
  assert.equal(target.url, 'https://app.example.test/path')
  assert.equal(target.resolvedAddresses.length, 0)
})

test('only HTTP and HTTPS target URLs are accepted', async () => {
  await assert.rejects(validateScanTarget('file:///etc/passwd'), { status: 400 })
  await assert.rejects(validateScanTarget('javascript:alert(1)'), { status: 400 })
})

test('local and private IP targets are blocked by default', async () => {
  await assert.rejects(validateScanTarget('http://localhost'), { status: 400 })
  await assert.rejects(validateScanTarget('http://127.0.0.1'), { status: 400 })
  await assert.rejects(validateScanTarget('http://169.254.169.254'), { status: 400 })
  await assert.rejects(validateScanTarget('http://168.63.129.16'), { status: 400 })
  await assert.rejects(validateScanTarget('http://[::1]'), { status: 400 })
  await assert.rejects(validateScanTarget('http://[fe80::1]'), { status: 400 })
  await assert.rejects(validateScanTarget('http://[::ffff:7f00:1]'), { status: 400 })
  await assert.rejects(validateScanTarget('http://[2001:db8::1]'), { status: 400 })
})

test('real scanner mode requires an exact server-side host allowlist', async () => {
  const original = process.env.AUTHORIZED_SCAN_HOSTS
  process.env.AUTHORIZED_SCAN_HOSTS = 'authorized.example.test'
  try {
    await assert.rejects(
      validateScanTarget('https://not-authorized.example.test', { requireAllowlist: true }),
      { status: 403 },
    )
  } finally {
    if (original === undefined) delete process.env.AUTHORIZED_SCAN_HOSTS
    else process.env.AUTHORIZED_SCAN_HOSTS = original
  }
})

test('private lab targets require development mode, explicit opt-in, and exact allowlisting', async () => {
  const original = {
    hosts: process.env.AUTHORIZED_SCAN_HOSTS,
    nodeEnv: process.env.NODE_ENV,
    allowPrivate: process.env.ALLOW_PRIVATE_TARGETS,
  }
  process.env.AUTHORIZED_SCAN_HOSTS = '127.0.0.1'
  process.env.NODE_ENV = 'development'
  process.env.ALLOW_PRIVATE_TARGETS = 'true'
  try {
    const target = await validateScanTarget('http://127.0.0.1', { requireAllowlist: true })
    assert.equal(target.allowlisted, true)
    process.env.ALLOW_PRIVATE_TARGETS = 'false'
    await assert.rejects(validateScanTarget('http://127.0.0.1', { requireAllowlist: true }), { status: 400 })
  } finally {
    if (original.hosts === undefined) delete process.env.AUTHORIZED_SCAN_HOSTS
    else process.env.AUTHORIZED_SCAN_HOSTS = original.hosts
    if (original.nodeEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = original.nodeEnv
    if (original.allowPrivate === undefined) delete process.env.ALLOW_PRIVATE_TARGETS
    else process.env.ALLOW_PRIVATE_TARGETS = original.allowPrivate
  }
})

test('scan IDs accept numeric and SCN-prefixed forms only', () => {
  assert.equal(parseScanId('SCN-25'), 25)
  assert.equal(parseScanId('25'), 25)
  assert.throws(() => parseScanId('latest'), { status: 400 })
})
