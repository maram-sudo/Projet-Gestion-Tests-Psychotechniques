import { Router } from 'express'
import { pool } from '../db/pool.js'
import { getQuestion, listQuestions } from '../db/repository.js'
import { asyncHandler, HttpError } from '../utils/http.js'
import { requireUuid, validateQuestionPayload } from '../utils/validate.js'

const router = Router()

router.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(await listQuestions(pool, req.entreprise.id))
  }),
)

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const payload = validateQuestionPayload(req.body)

    const { rows } = await pool.query(
      `INSERT INTO questions
         (entreprise_id, enonce, options, correct_index, points,
          sort_index, created_at)
       VALUES ($1, $2, $3::jsonb, $4, $5,
         (SELECT COALESCE(MIN(sort_index), 1) - 1
          FROM questions WHERE entreprise_id = $1),
         CURRENT_DATE)
       RETURNING id`,
      [
        req.entreprise.id,
        payload.enonce,
        JSON.stringify(payload.options),
        payload.correctIndex,
        payload.points,
      ],
    )

    const question = await getQuestion(pool, req.entreprise.id, rows[0].id)
    res.status(201).json(question)
  }),
)

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = requireUuid(req.params.id, 'La question')
    const question = await getQuestion(pool, req.entreprise.id, id)
    if (!question) throw new HttpError(404, 'Question introuvable.')
    res.json(question)
  }),
)

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = requireUuid(req.params.id, 'La question')
    const payload = validateQuestionPayload(req.body)

    const { rowCount } = await pool.query(
      `UPDATE questions
       SET enonce = $3, options = $4::jsonb, correct_index = $5,
           points = $6, updated_at = now()
       WHERE id = $1 AND entreprise_id = $2`,
      [
        id,
        req.entreprise.id,
        payload.enonce,
        JSON.stringify(payload.options),
        payload.correctIndex,
        payload.points,
      ],
    )

    if (!rowCount) throw new HttpError(404, 'Question introuvable.')
    res.json(await getQuestion(pool, req.entreprise.id, id))
  }),
)

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = requireUuid(req.params.id, 'La question')
    const { rowCount } = await pool.query(
      'DELETE FROM questions WHERE id = $1 AND entreprise_id = $2',
      [id, req.entreprise.id],
    )
    if (!rowCount) throw new HttpError(404, 'Question introuvable.')
    res.status(204).end()
  }),
)

export default router
