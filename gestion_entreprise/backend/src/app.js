import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'
import authRoutes from './routes/auth.routes.js'
import testsRoutes from './routes/tests.routes.js'
import questionsRoutes from './routes/questions.routes.js'
import invitationsRoutes from './routes/invitations.routes.js'
import resultsRoutes from './routes/results.routes.js'

export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(
    cors({
      origin(origin, callback) {
        // Pas d'origine = Postman / curl : autorisé. Sinon, liste blanche.
        if (!origin || env.clientOrigins.includes(origin)) return callback(null, true)
        callback(null, false)
      },
    }),
  )
  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
  app.use('/api/auth', authRoutes)
  app.use('/api/tests', testsRoutes)
  app.use('/api/questions', questionsRoutes)
  app.use('/api/invitations', invitationsRoutes)
  app.use('/api/results', resultsRoutes) // lecture seule pour l'instant
  // À venir : /api/dashboard, /api/demo/reset

  app.use(notFound)
  app.use(errorHandler)
  return app
}
