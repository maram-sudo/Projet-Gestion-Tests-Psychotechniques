import jwt from 'jsonwebtoken'
import { config } from '../config.js'

const ISSUER = 'psytech-pro'
const AUDIENCE = 'psytech-entreprise'

export function signEntrepriseToken(entreprise) {
  return jwt.sign({ nom: entreprise.nom }, config.jwtSecret, {
    subject: entreprise.id,
    expiresIn: config.jwtExpiresIn,
    algorithm: 'HS256',
    issuer: ISSUER,
    audience: AUDIENCE,
  })
}

export function verifyEntrepriseToken(token) {
  return jwt.verify(token, config.jwtSecret, {
    algorithms: ['HS256'],
    issuer: ISSUER,
    audience: AUDIENCE,
  })
}
