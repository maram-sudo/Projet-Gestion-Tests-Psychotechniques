import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { env } from '../config/env.js'
import { requireAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { login, loginSchema, me } from '../controllers/auth.controller.js'

const router = Router()

// Anti force brute sur la clé entreprise.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.loginMaxAttempts,
  skipSuccessfulRequests: true, // seuls les échecs comptent
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) =>
    res.status(429).json({ message: 'Trop de tentatives. Réessayez dans quelques minutes.' }),
})

router.post('/login', loginLimiter, validate(loginSchema), login)
router.get('/me', requireAuth, me)

export default router
