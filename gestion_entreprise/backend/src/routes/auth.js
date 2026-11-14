import crypto from 'node:crypto'
import { Router } from 'express'
import bcrypt from 'bcrypt'
import { rateLimit } from 'express-rate-limit'
import { config } from '../config.js'
import { pool } from '../db/pool.js'
import { requireAuth } from '../middleware/auth.js'
import { asyncHandler, HttpError } from '../utils/http.js'
import { validateCleEntreprise } from '../utils/validate.js'
import { signEntrepriseToken } from '../utils/tokens.js'

const router = Router()

const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message:
      'Trop de tentatives de connexion. Réessayez dans une minute.',
  },
})

router.post(
  '/login',
  loginLimiter,
  asyncHandler(async (req, res) => {
    const cle = validateCleEntreprise(req.body?.cle)
    const lookup = crypto.createHash('sha256').update(cle).digest('hex')

    const { rows } = await pool.query(
      `SELECT id, nom, cle_hash
       FROM entreprises
       WHERE cle_lookup = $1 AND actif = true`,
      [lookup],
    )
    const entreprise = rows[0]

    const isValid = entreprise
      ? await bcrypt.compare(cle, entreprise.cle_hash)
      : false

    if (!isValid) {
      throw new HttpError(401, 'Clé entreprise invalide.')
    }

    const token = signEntrepriseToken(entreprise)

    res.json({
      token,
      expiresIn: config.jwtExpiresIn,
      entreprise: { id: entreprise.id, nom: entreprise.nom },
    })
  }),
)

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({
      entreprise: { id: req.entreprise.id, nom: req.entreprise.nom },
    })
  }),
)

export default router
