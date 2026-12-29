import { Router } from 'express'
import { createScan, deleteScan, getScan, getScanVulnerabilities, listScans, scanCreationLimit } from '../controllers/scanController.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = Router()
router.use(requireAuth)
router.post('/', scanCreationLimit, asyncHandler(createScan))
router.get('/', asyncHandler(listScans))
router.get('/:id/vulnerabilities', asyncHandler(getScanVulnerabilities))
router.get('/:id', asyncHandler(getScan))
router.delete('/:id', asyncHandler(deleteScan))

export default router
