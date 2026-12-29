import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { HttpError } from '../middleware/httpError.js'

const pythonClientPath = resolve(dirname(fileURLToPath(import.meta.url)), 'zap_client.py')

function assertLocalZapApi() {
  let zapUrl
  try {
    zapUrl = new URL(process.env.ZAP_API_URL || 'http://127.0.0.1:8080')
  } catch {
    throw new HttpError(500, 'ZAP_API_URL must be a valid local URL.')
  }
  const localHosts = new Set(['127.0.0.1', '::1', '[::1]', 'localhost'])
  if (zapUrl.protocol !== 'http:' || !localHosts.has(zapUrl.hostname.toLowerCase()) || zapUrl.username || zapUrl.password) {
    throw new HttpError(500, 'The ZAP API must be bound to localhost over HTTP.')
  }
}

function scannerEnvironment() {
  const childEnvironment = {}
  for (const name of ['PATH', 'Path', 'SystemRoot', 'WINDIR', 'PATHEXT', 'TEMP', 'TMP']) {
    if (process.env[name]) childEnvironment[name] = process.env[name]
  }
  childEnvironment.ZAP_API_URL = process.env.ZAP_API_URL || 'http://127.0.0.1:8080'
  childEnvironment.ZAP_API_KEY = process.env.ZAP_API_KEY
  return childEnvironment
}

export function runZapPassiveScan(targetUrl, scanId) {
  assertLocalZapApi()
  if (!process.env.ZAP_API_KEY) {
    throw new HttpError(500, 'ZAP_API_KEY must be configured before real passive scans can run.')
  }
  return new Promise((resolvePromise, rejectPromise) => {
    const python = process.env.PYTHON_BIN || (process.platform === 'win32' ? 'python' : 'python3')
    const child = spawn(python, [pythonClientPath], {
      env: scannerEnvironment(),
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    })
    let stdout = ''
    let stderr = ''
    child.stdout.setEncoding('utf8').on('data', (chunk) => { stdout += chunk })
    child.stderr.setEncoding('utf8').on('data', (chunk) => { stderr += chunk })
    child.on('error', (error) => {
      rejectPromise(new HttpError(503, `Python scanner could not start: ${error.message}`))
    })
    child.on('close', (code) => {
      if (code !== 0) {
        console.error('ZAP passive scanner failed:', stderr.trim().slice(0, 1000))
        return rejectPromise(new HttpError(502, 'The controlled ZAP passive scan failed. Check the backend scanner configuration.'))
      }
      try {
        const findings = JSON.parse(stdout)
        if (!Array.isArray(findings)) throw new TypeError('ZAP returned an invalid findings payload.')
        return resolvePromise(findings)
      } catch {
        return rejectPromise(new HttpError(502, 'The ZAP passive scan returned an invalid response.'))
      }
    })
    child.stdin.end(JSON.stringify({ targetUrl, scanId }))
  })
}
