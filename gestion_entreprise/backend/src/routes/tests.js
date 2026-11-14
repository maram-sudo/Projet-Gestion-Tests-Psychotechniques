import { Router } from 'express'
import { pool, withTransaction } from '../db/pool.js'
import { getTest, listTests } from '../db/repository.js'
import { asyncHandler, HttpError } from '../utils/http.js'
import {
  requireUuid,
  requireUuidList,
  validateTestPayload,
  validateTestStatut,
} from '../utils/validate.js'

const router = Router()

router.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(await listTests(pool, req.entreprise.id))
  }),
)

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const payload = validateTestPayload(req.body)

    const { rows } = await pool.query(
      `INSERT INTO tests
         (entreprise_id, titre, description, duree, categorie,
          score_minimum, voir_score, statut, sort_index, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'brouillon',
         (SELECT COALESCE(MIN(sort_index), 1) - 1
          FROM tests WHERE entreprise_id = $1),
         CURRENT_DATE)
       RETURNING id`,
      [
        req.entreprise.id,
        payload.titre,
        payload.description,
        payload.duree,
        payload.categorie,
        payload.scoreMinimum,
        payload.voirScore,
      ],
    )

    const test = await getTest(pool, req.entreprise.id, rows[0].id)
    res.status(201).json(test)
  }),
)

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = requireUuid(req.params.id, 'Le test')
    const test = await getTest(pool, req.entreprise.id, id)
    if (!test) throw new HttpError(404, 'Test introuvable.')
    res.json(test)
  }),
)

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = requireUuid(req.params.id, 'Le test')
    const payload = validateTestPayload(req.body)

    const { rowCount } = await pool.query(
      `UPDATE tests
       SET titre = $3, description = $4, duree = $5, categorie = $6,
           score_minimum = $7, voir_score = $8, updated_at = now()
       WHERE id = $1 AND entreprise_id = $2`,
      [
        id,
        req.entreprise.id,
        payload.titre,
        payload.description,
        payload.duree,
        payload.categorie,
        payload.scoreMinimum,
        payload.voirScore,
      ],
    )

    if (!rowCount) throw new HttpError(404, 'Test introuvable.')
    res.json(await getTest(pool, req.entreprise.id, id))
  }),
)

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = requireUuid(req.params.id, 'Le test')
    const { rowCount } = await pool.query(
      'DELETE FROM tests WHERE id = $1 AND entreprise_id = $2',
      [id, req.entreprise.id],
    )
    if (!rowCount) throw new HttpError(404, 'Test introuvable.')
    res.status(204).end()
  }),
)

router.patch(
  '/:id/statut',
  asyncHandler(async (req, res) => {
    const id = requireUuid(req.params.id, 'Le test')
    const statut = validateTestStatut(req.body?.statut)

    const test = await getTest(pool, req.entreprise.id, id)
    if (!test) throw new HttpError(404, 'Test introuvable.')

    if (statut === 'publié') {
      const { rows } = await pool.query(
        'SELECT count(*)::int AS total FROM test_questions WHERE test_id = $1',
        [id],
      )
      if (rows[0].total === 0) {
        throw new HttpError(
          400,
          'Ajoutez au moins une question à ce test avant de le publier.',
        )
      }
    }

    await pool.query(
      'UPDATE tests SET statut = $3, updated_at = now() WHERE id = $1 AND entreprise_id = $2',
      [id, req.entreprise.id, statut],
    )

    res.json(await getTest(pool, req.entreprise.id, id))
  }),
)

router.post(
  '/:id/duplicate',
  asyncHandler(async (req, res) => {
    const id = requireUuid(req.params.id, 'Le test')

    const copy = await withTransaction(async (client) => {
      const source = await getTest(client, req.entreprise.id, id)
      if (!source) throw new HttpError(404, 'Test introuvable.')

      const { rows } = await client.query(
        `SELECT
           (SELECT sort_index FROM tests WHERE id = $1) AS source_sort,
           (SELECT MIN(sort_index) FROM tests
            WHERE entreprise_id = $2
              AND sort_index > (SELECT sort_index FROM tests WHERE id = $1))
             AS next_sort`,
        [id, req.entreprise.id],
      )

      const sourceSort = Number(rows[0].source_sort)
      const nextSort = rows[0].next_sort
      const sortIndex = nextSort
        ? (sourceSort + Number(nextSort)) / 2
        : sourceSort + 1

      const titre = `${source.titre.slice(0, 152)} (copie)`

      const inserted = await client.query(
        `INSERT INTO tests
           (entreprise_id, titre, description, duree, categorie,
            score_minimum, voir_score, statut, sort_index, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'brouillon', $8, CURRENT_DATE)
         RETURNING id`,
        [
          req.entreprise.id,
          titre,
          source.description,
          source.duree,
          source.categorie,
          source.scoreMinimum,
          source.voirScore,
          sortIndex,
        ],
      )

      await client.query(
        `INSERT INTO test_questions (test_id, question_id, position)
         SELECT $1, question_id, position
         FROM test_questions WHERE test_id = $2`,
        [inserted.rows[0].id, id],
      )

      return getTest(client, req.entreprise.id, inserted.rows[0].id)
    })

    res.status(201).json(copy)
  }),
)

router.post(
  '/:id/questions',
  asyncHandler(async (req, res) => {
    const testId = requireUuid(req.params.id, 'Le test')
    const questionIds = requireUuidList(req.body?.questionIds, 'Les questions', {
      min: 1,
      max: 100,
    })

    const test = await withTransaction(async (client) => {
      if (!(await getTest(client, req.entreprise.id, testId))) {
        throw new HttpError(404, 'Test introuvable.')
      }

      const { rows } = await client.query(
        `SELECT id FROM questions
         WHERE entreprise_id = $1 AND id = ANY($2::uuid[])`,
        [req.entreprise.id, questionIds],
      )
      if (rows.length !== questionIds.length) {
        throw new HttpError(400, 'Une ou plusieurs questions sont introuvables.')
      }

      const maxPosition = await client.query(
        'SELECT COALESCE(MAX(position), -1)::int AS max FROM test_questions WHERE test_id = $1',
        [testId],
      )
      let position = maxPosition.rows[0].max + 1

      for (const questionId of questionIds) {
        const inserted = await client.query(
          `INSERT INTO test_questions (test_id, question_id, position)
           VALUES ($1, $2, $3)
           ON CONFLICT (test_id, question_id) DO NOTHING
           RETURNING position`,
          [testId, questionId, position],
        )
        if (inserted.rowCount) position += 1
      }

      return getTest(client, req.entreprise.id, testId)
    })

    res.status(201).json(test)
  }),
)

router.delete(
  '/:id/questions/:questionId',
  asyncHandler(async (req, res) => {
    const testId = requireUuid(req.params.id, 'Le test')
    const questionId = requireUuid(req.params.questionId, 'La question')

    const test = await withTransaction(async (client) => {
      if (!(await getTest(client, req.entreprise.id, testId))) {
        throw new HttpError(404, 'Test introuvable.')
      }

      await client.query(
        'DELETE FROM test_questions WHERE test_id = $1 AND question_id = $2',
        [testId, questionId],
      )

      return getTest(client, req.entreprise.id, testId)
    })

    res.json(test)
  }),
)

router.patch(
  '/:id/questions/:questionId/move',
  asyncHandler(async (req, res) => {
    const testId = requireUuid(req.params.id, 'Le test')
    const questionId = requireUuid(req.params.questionId, 'La question')
    const direction = req.body?.direction

    if (direction !== -1 && direction !== 1) {
      throw new HttpError(400, 'La direction doit valoir -1 ou 1.')
    }

    const test = await withTransaction(async (client) => {
      const current = await getTest(client, req.entreprise.id, testId)
      if (!current) throw new HttpError(404, 'Test introuvable.')

      const index = current.questionIds.indexOf(questionId)
      if (index === -1) {
        throw new HttpError(404, 'Cette question n’est pas associée au test.')
      }

      const target = index + direction
      if (target < 0 || target >= current.questionIds.length) {
        throw new HttpError(400, 'Déplacement impossible.')
      }

      const otherId = current.questionIds[target]
      const { rows } = await client.query(
        `SELECT question_id, position FROM test_questions
         WHERE test_id = $1 AND question_id = ANY($2::uuid[])`,
        [testId, [questionId, otherId]],
      )
      const positions = new Map(
        rows.map((row) => [row.question_id, row.position]),
      )

      await client.query(
        'UPDATE test_questions SET position = $3 WHERE test_id = $1 AND question_id = $2',
        [testId, questionId, positions.get(otherId)],
      )
      await client.query(
        'UPDATE test_questions SET position = $3 WHERE test_id = $1 AND question_id = $2',
        [testId, otherId, positions.get(questionId)],
      )

      return getTest(client, req.entreprise.id, testId)
    })

    res.json(test)
  }),
)

export default router
