import { Router } from 'express'
import { getRecommendations } from '../controllers/recommendationController.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = Router()
router.get('/', requireAuth, asyncHandler(getRecommendations))

export default router
