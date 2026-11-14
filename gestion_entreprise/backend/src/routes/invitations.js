import crypto from 'node:crypto'
import { Router } from 'express'
import { pool, withTransaction } from '../db/pool.js'
import { listInvitations } from '../db/repository.js'
import { asyncHandler, HttpError } from '../utils/http.js'
import { mapInvitation } from '../utils/mappers.js'
import {
  requireUuid,
  validateInvitationStatut,
  validateInvitationsPayload,
} from '../utils/validate.js'

const router = Router()

const KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function keyBlock() {
  let block = ''
  for (let index = 0; index < 4; index += 1) {
    block += KEY_ALPHABET[crypto.randomInt(KEY_ALPHABET.length)]
  }
  return block
}

function generateKey() {
  return `PSY-${keyBlock()}-${keyBlock()}`
}

async function uniqueKey(client) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const cle = generateKey()
    const { rowCount } = await client.query(
      'SELECT 1 FROM invitations WHERE cle = $1',
      [cle],
    )
    if (!rowCount) return cle
  }
  throw new HttpError(500, 'Impossible de générer une clé candidat unique.')
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(await listInvitations(pool, req.entreprise.id))
  }),
)

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const items = validateInvitationsPayload(req.body)

    const created = await withTransaction(async (client) => {
      const testIds = [...new Set(items.map((item) => item.testId))]
      const { rows: tests } = await client.query(
        `SELECT id FROM tests
         WHERE entreprise_id = $1 AND statut = 'publié'
           AND id = ANY($2::uuid[])`,
        [req.entreprise.id, testIds],
      )

      if (tests.length !== testIds.length) {
        throw new HttpError(
          400,
          'Un test sélectionné est introuvable ou n’est pas publié.',
        )
      }

      const { rows: sortRows } = await client.query(
        'SELECT COALESCE(MIN(sort_index), 1) AS min FROM invitations WHERE entreprise_id = $1',
        [req.entreprise.id],
      )
      const baseSort = Number(sortRows[0].min) - items.length

      const invitations = []
      for (const [index, item] of items.entries()) {
        const cle = await uniqueKey(client)
        const { rows } = await client.query(
          `INSERT INTO invitations
             (entreprise_id, test_id, nom, email, cle, expiration, statut,
              sort_index, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, 'Envoyée', $7, CURRENT_DATE)
           RETURNING id, nom, email, test_id, cle, expiration, statut,
                     created_at`,
          [
            req.entreprise.id,
            item.testId,
            item.nom,
            item.email,
            cle,
            item.expiration,
            baseSort + index + 1,
          ],
        )
        invitations.push(mapInvitation(rows[0]))
      }

      return invitations
    })

    res.status(201).json(created)
  }),
)

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = requireUuid(req.params.id, 'L’invitation')
    const statut = validateInvitationStatut(req.body?.statut)

    const { rows } = await pool.query(
      `UPDATE invitations
       SET statut = $3
       WHERE id = $1 AND entreprise_id = $2
       RETURNING id, nom, email, test_id, cle, expiration, statut, created_at`,
      [id, req.entreprise.id, statut],
    )

    if (!rows[0]) throw new HttpError(404, 'Invitation introuvable.')
    res.json(mapInvitation(rows[0]))
  }),
)

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = requireUuid(req.params.id, 'L’invitation')
    const { rowCount } = await pool.query(
      'DELETE FROM invitations WHERE id = $1 AND entreprise_id = $2',
      [id, req.entreprise.id],
    )
    if (!rowCount) throw new HttpError(404, 'Invitation introuvable.')
    res.status(204).end()
  }),
)

export default router
