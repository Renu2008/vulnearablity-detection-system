import { Router } from 'express'
import { getDashboardSummary } from '../controllers/dashboardController.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = Router()
router.get('/', requireAuth, getDashboardSummary)

export default router
