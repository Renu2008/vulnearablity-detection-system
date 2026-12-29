import dns from 'node:dns/promises'
import net from 'node:net'
import { HttpError } from '../middleware/httpError.js'

const blockedHostnames = new Set(['localhost', 'metadata.google.internal', 'metadata'])

function normalizeHostname(hostname) {
  return hostname.replace(/^\[|\]$/g, '').toLowerCase().replace(/\.$/, '')
}

function isPrivateIPv4(address) {
  const parts = address.split('.').map(Number)
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return true
  const [a, b, c] = parts
  return a === 0 || a === 10 || a === 127
    || (a === 100 && b >= 64 && b <= 127)
    || (a === 168 && b === 63 && c === 129 && parts[3] === 16)
    || (a === 169 && b === 254)
    || (a === 172 && b >= 16 && b <= 31)
    || (a === 192 && (b === 0 || b === 168))
    || (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100)))
    || (a === 203 && b === 0 && c === 113)
    || a >= 224
}

function isPrivateIPv6(address) {
  let value = address.toLowerCase().split('%')[0]
  const dottedIPv4 = value.match(/(\d{1,3}(?:\.\d{1,3}){3})$/)
  if (dottedIPv4) {
    const [a, b, c, d] = dottedIPv4[1].split('.').map(Number)
    const mappedTail = `${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`
    value = `${value.slice(0, -dottedIPv4[1].length)}${mappedTail}`
  }

  const halves = value.split('::')
  if (halves.length > 2) return true
  const left = halves[0] ? halves[0].split(':') : []
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : []
  const missing = 8 - left.length - right.length
  if ((halves.length === 1 && missing !== 0) || missing < 0) return true
  const words = [...left, ...Array(missing).fill('0'), ...right].map((word) => Number.parseInt(word, 16))
  if (words.length !== 8 || words.some((word) => !Number.isInteger(word) || word < 0 || word > 0xffff)) return true

  const mappedAddress = words.slice(0, 5).every((word) => word === 0) && words[5] === 0xffff
  if (mappedAddress) {
    return isPrivateIPv4(`${words[6] >> 8}.${words[6] & 255}.${words[7] >> 8}.${words[7] & 255}`)
  }

  const unspecified = words.every((word) => word === 0)
  const loopback = words.slice(0, 7).every((word) => word === 0) && words[7] === 1
  const uniqueLocal = (words[0] & 0xfe00) === 0xfc00
  const linkLocal = (words[0] & 0xffc0) === 0xfe80
  const multicast = (words[0] & 0xff00) === 0xff00
  const ipv4Compatible = words.slice(0, 6).every((word) => word === 0)
  const notGlobalUnicast = (words[0] & 0xe000) !== 0x2000
  const documentation = words[0] === 0x2001 && words[1] === 0x0db8
  const benchmarking = words[0] === 0x2001 && words[1] === 0x0002
  return unspecified || loopback || uniqueLocal || linkLocal || multicast || ipv4Compatible || notGlobalUnicast || documentation || benchmarking
}

function isPrivateAddress(address) {
  const version = net.isIP(address)
  if (version === 4) return isPrivateIPv4(address)
  if (version === 6) return isPrivateIPv6(address)
  return true
}

function configuredHosts() {
  return (process.env.AUTHORIZED_SCAN_HOSTS || '')
    .split(',')
    .map((host) => normalizeHostname(host.trim()))
    .filter(Boolean)
}

export async function validateScanTarget(targetValue, { requireAllowlist = false } = {}) {
  if (typeof targetValue !== 'string' || targetValue.length > 2048) {
    throw new HttpError(400, 'Target URL must be a valid HTTP or HTTPS URL.')
  }

  let target
  try {
    target = new URL(targetValue)
  } catch {
    throw new HttpError(400, 'Target URL must be a valid HTTP or HTTPS URL.')
  }

  const hostname = normalizeHostname(target.hostname)
  if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password || target.hash) {
    throw new HttpError(400, 'Only HTTP or HTTPS URLs without credentials or fragments are accepted.')
  }
  const expectedPort = target.protocol === 'https:' ? '443' : '80'
  if (target.port && target.port !== expectedPort) {
    throw new HttpError(400, 'Only the standard HTTP and HTTPS ports are accepted.')
  }
  if (!hostname || blockedHostnames.has(hostname) || hostname.endsWith('.localhost') || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new HttpError(400, 'Local, internal, and metadata targets are blocked.')
  }

  const allowlisted = configuredHosts().includes(hostname)
  if (requireAllowlist && !allowlisted) {
    throw new HttpError(403, 'This host is not in the server-configured authorized scan allowlist.')
  }

  const privateTargetsExplicitlyAllowed = process.env.NODE_ENV === 'development'
    && process.env.ALLOW_PRIVATE_TARGETS === 'true'
    && allowlisted
  const literalAddress = net.isIP(hostname) ? [hostname] : []
  let resolvedAddresses = literalAddress
  if (requireAllowlist && !literalAddress.length) {
    try {
      resolvedAddresses = (await dns.lookup(hostname, { all: true, verbatim: true })).map(({ address }) => address)
    } catch {
      throw new HttpError(400, 'Target hostname could not be resolved.')
    }
    if (!resolvedAddresses.length) throw new HttpError(400, 'Target hostname has no address records.')
  }

  if (!privateTargetsExplicitlyAllowed && resolvedAddresses.some(isPrivateAddress)) {
    throw new HttpError(400, 'Targets resolving to loopback, private, link-local, reserved, or metadata addresses are blocked.')
  }

  target.hash = ''
  return { url: target.toString(), hostname, allowlisted, resolvedAddresses }
}
