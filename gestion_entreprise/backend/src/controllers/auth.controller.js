import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { env } from '../config/env.js'
import { query } from '../config/db.js'
import { AppError } from '../utils/appError.js'
import { lookupHash, normalizeKey } from '../utils/keys.js'

export const loginSchema = z.object({
  cle: z
    .string({
      required_error: 'La clé entreprise est requise.',
      invalid_type_error: 'La clé entreprise doit être un texte.',
    })
    .trim()
    .min(1, 'La clé entreprise est requise.')
    .min(4, 'La clé entreprise doit contenir au moins 4 caractères.')
    .max(64, 'La clé entreprise est trop longue.'),
})

// Hash factice : on fait le même travail bcrypt même si la clé est inconnue,
// pour ne pas révéler par le temps de réponse si une clé existe.
const DUMMY_HASH = bcrypt.hashSync('psytech-dummy', env.bcryptRounds)

const INVALID_KEY = 'Clé entreprise invalide.'

export async function login(req, res) {
  const { cle } = req.body

  const { rows } = await query(
    'SELECT id, nom, email, cle_hash, actif FROM entreprises WHERE cle_lookup = $1',
    [lookupHash(cle)],
  )
  const entreprise = rows[0]

  const ok = await bcrypt.compare(normalizeKey(cle), entreprise?.cle_hash ?? DUMMY_HASH)
  if (!entreprise || !ok) throw new AppError(401, INVALID_KEY)
  if (!entreprise.actif) throw new AppError(403, 'Ce compte entreprise est désactivé.')

  const token = jwt.sign({ nom: entreprise.nom }, env.jwtSecret, {
    subject: entreprise.id,
    expiresIn: env.jwtExpiresIn,
    algorithm: 'HS256',
  })

  res.json({
    token,
    entreprise: { id: entreprise.id, nom: entreprise.nom, email: entreprise.email },
  })
}

export async function me(req, res) {
  res.json({ entreprise: req.entreprise })
}
