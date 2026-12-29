import { Router } from 'express'
import { getScanReport } from '../controllers/reportController.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = Router()
router.get('/:id/report', requireAuth, asyncHandler(getScanReport))

export default router
