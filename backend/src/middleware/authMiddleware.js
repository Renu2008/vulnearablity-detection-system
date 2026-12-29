import jwt from 'jsonwebtoken'

export function requireAuth(request, response, next) {
  const authorization = request.get('authorization') || ''
  const [scheme, token] = authorization.split(' ')

  if (scheme !== 'Bearer' || !token) {
    return response.status(401).json({ error: 'A valid bearer token is required.' })
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    if (!payload.sub || !Number.isSafeInteger(Number(payload.sub))) {
      return response.status(401).json({ error: 'The authentication token is invalid.' })
    }
    request.user = { id: Number(payload.sub), email: payload.email }
    return next()
  } catch {
    return response.status(401).json({ error: 'The authentication token is invalid or expired.' })
  }
}
