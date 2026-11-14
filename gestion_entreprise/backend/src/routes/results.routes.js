import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { listResults } from '../services/results.service.js'

const router = Router()
router.use(requireAuth)
// Étape 6 : détail, filtres, export.
router.get('/', async (req, res) => res.json(await listResults(req.entreprise.id)))
export default router
