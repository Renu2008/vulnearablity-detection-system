import { HttpError } from '../middleware/httpError.js'

export function parseScanId(value) {
  const match = String(value).match(/^(?:SCN-)?(\d+)$/)
  if (!match) throw new HttpError(400, 'Scan ID is invalid.')
  const id = Number(match[1])
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'Scan ID is invalid.')
  return id
}
