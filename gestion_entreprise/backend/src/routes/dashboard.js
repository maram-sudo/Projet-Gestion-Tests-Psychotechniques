import { Router } from 'express'
import { pool } from '../db/pool.js'
import { getDashboardStats } from '../db/repository.js'
import { asyncHandler } from '../utils/http.js'

const router = Router()

router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    res.json(await getDashboardStats(pool, req.entreprise.id))
  }),
)

export default router
