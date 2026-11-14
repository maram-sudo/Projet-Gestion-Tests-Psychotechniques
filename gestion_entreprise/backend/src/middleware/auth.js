import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { query } from '../config/db.js'
import { AppError } from '../utils/appError.js'

export async function requireAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || ''
    const [scheme, token] = header.split(' ')
    if (scheme !== 'Bearer' || !token) {
      throw new AppError(401, 'Authentification requise.')
    }

    let payload
    try {
      payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] })
    } catch {
      throw new AppError(401, 'Session expirée ou invalide. Reconnectez-vous.')
    }

    // Révocation : l'entreprise doit toujours exister et être active.
    const { rows } = await query(
      'SELECT id, nom FROM entreprises WHERE id = $1 AND actif = TRUE',
      [payload.sub],
    )
    if (!rows[0]) throw new AppError(401, 'Compte entreprise introuvable ou désactivé.')

    req.entreprise = rows[0] // { id, nom } : base du filtrage multi-entreprise
    next()
  } catch (error) {
    next(error)
  }
}
