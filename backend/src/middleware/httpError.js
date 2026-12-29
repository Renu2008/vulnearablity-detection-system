export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function errorHandler(error, request, response, next) {
  if (response.headersSent) return next(error)

  if (error.code === 'ER_DUP_ENTRY') {
    return response.status(409).json({ error: 'An account with that email already exists.' })
  }

  const status = Number.isInteger(error.status) ? error.status : 500
  if (status >= 500) console.error('Request failed:', error)
  return response.status(status).json({
    error: status >= 500 ? 'An unexpected server error occurred.' : error.message,
  })
}
