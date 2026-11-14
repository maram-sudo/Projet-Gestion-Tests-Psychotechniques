import { Router } from 'express'
import { pool } from '../db/pool.js'
import { getResult, listResults } from '../db/repository.js'
import { asyncHandler, HttpError } from '../utils/http.js'
import { requireUuid } from '../utils/validate.js'

const router = Router()

router.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(await listResults(pool, req.entreprise.id))
  }),
)

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = requireUuid(req.params.id, 'Le résultat')
    const result = await getResult(pool, req.entreprise.id, id)
    if (!result) throw new HttpError(404, 'Résultat introuvable.')
    res.json(result)
  }),
)

export default router
