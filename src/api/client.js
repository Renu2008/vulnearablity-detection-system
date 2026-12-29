const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')
const TOKEN_KEY = 'securescan_token'

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

export function hasSession() {
  return Boolean(localStorage.getItem(TOKEN_KEY))
}

export function saveSession({ token, user }) {
  if (!token || !user) throw new TypeError('Authentication response is missing its token or user.')
  localStorage.setItem(TOKEN_KEY, token)
  saveUser(user)
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem('securescan_auth')
  localStorage.removeItem('securescan_email')
  localStorage.removeItem('securescan_name')
  localStorage.removeItem('securescan_selected_scan_id')
  window.dispatchEvent(new Event('securescan:session-expired'))
}

export function saveUser(user) {
  if (user.fullName) localStorage.setItem('securescan_name', user.fullName)
  if (user.email) localStorage.setItem('securescan_email', user.email)
  window.dispatchEvent(new Event('securescan:user-updated'))
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {})
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let body = options.body
  if (body !== undefined && !(body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(body)
  }

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers, body })
  const payload = response.status === 204 ? null : await response.json().catch(() => null)
  if (response.status === 401 && token) clearSession()
  if (!response.ok) {
    throw new ApiError(payload?.error || `The API request failed (${response.status}).`, response.status)
  }
  return payload
}

export const authApi = {
  register: (input) => apiRequest('/auth/register', { method: 'POST', body: input }),
  login: (input) => apiRequest('/auth/login', { method: 'POST', body: input }),
  profile: () => apiRequest('/auth/profile'),
  updateProfile: (input) => apiRequest('/auth/profile', { method: 'PUT', body: input }),
}

export const scanApi = {
  create: (input) => apiRequest('/scans', { method: 'POST', body: input }),
  list: (query = {}) => {
    const params = new URLSearchParams(Object.entries(query).filter(([, value]) => value !== '' && value !== undefined && value !== null))
    return apiRequest(`/scans${params.size ? `?${params}` : ''}`)
  },
  get: (id) => apiRequest(`/scans/${encodeURIComponent(id)}`),
  vulnerabilities: (id) => apiRequest(`/scans/${encodeURIComponent(id)}/vulnerabilities`),
  report: (id) => apiRequest(`/scans/${encodeURIComponent(id)}/report`),
  remove: (id) => apiRequest(`/scans/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}

export const recommendationApi = {
  list: () => apiRequest('/recommendations'),
}

export const dashboardApi = {
  summary: () => apiRequest('/dashboard'),
}
