import { Router } from 'express'
import { pool, withTransaction } from '../db/pool.js'
import { insertDemoData } from '../db/demoData.js'
import {
  listInvitations,
  listQuestions,
  listResults,
  listTests,
} from '../db/repository.js'
import { asyncHandler } from '../utils/http.js'

const router = Router()

router.post(
  '/reset',
  asyncHandler(async (req, res) => {
    await withTransaction((client) =>
      insertDemoData(client, req.entreprise.id),
    )

    const [tests, questions, invitations, results] = await Promise.all([
      listTests(pool, req.entreprise.id),
      listQuestions(pool, req.entreprise.id),
      listInvitations(pool, req.entreprise.id),
      listResults(pool, req.entreprise.id),
    ])

    res.json({ tests, questions, invitations, results })
  }),
)

export default router
