import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { login, profile, register, updateProfile } from '../controllers/authController.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = Router()
const authAttempts = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Try again later.' },
})

router.post('/register', authAttempts, asyncHandler(register))
router.post('/login', authAttempts, asyncHandler(login))
router.get('/profile', requireAuth, asyncHandler(profile))
router.put('/profile', requireAuth, asyncHandler(updateProfile))

export default router
