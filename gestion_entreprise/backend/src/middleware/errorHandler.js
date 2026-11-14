import { env } from '../config/env.js'

export function notFound(_req, res) {
  res.status(404).json({ message: 'Route introuvable.' })
}

// Format de réponse d'erreur : { message } — lu par apiErrorMessage() côté React.
export function errorHandler(error, _req, res, _next) {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Corps de requête JSON invalide.' })
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Requête trop volumineuse.' })
  }
  if (error.status) {
    return res.status(error.status).json({ message: error.message, ...error.extra })
  }

  console.error(error)
  res.status(500).json({
    message: 'Erreur interne du serveur.',
    ...(env.isProd ? {} : { detail: error.message }),
  })
}
