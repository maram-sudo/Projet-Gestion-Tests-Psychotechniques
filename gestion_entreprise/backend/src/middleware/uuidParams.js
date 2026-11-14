import { AppError } from '../utils/appError.js'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Un identifiant mal formé = ressource inexistante (évite une erreur PostgreSQL 22P02).
export const uuidParams = (...names) => (req, _res, next) => {
  for (const name of names) {
    if (!UUID.test(req.params[name] ?? '')) return next(new AppError(404, 'Ressource introuvable.'))
  }
  next()
}
