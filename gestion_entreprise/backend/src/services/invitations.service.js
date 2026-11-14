import { query, withTransaction } from '../config/db.js'
import { generateCandidateKey } from '../utils/keys.js'

// « Expirée » est déduite de la date (comme effectiveStatus côté React) : une invitation
// non acceptée dont la date est passée est renvoyée Expirée sans job de nettoyage.
const SELECT_INVITATION = `
  SELECT i.id, i.nom, i.email, i.test_id AS "testId", i.expiration,
         CASE WHEN i.statut <> 'Acceptée' AND i.expiration < CURRENT_DATE
              THEN 'Expirée' ELSE i.statut END AS statut,
         i.cle, to_char(i.created_at, 'YYYY-MM-DD') AS "createdAt"
    FROM invitations i`

export async function listInvitations(entrepriseId) {
  const { rows } = await query(
    `${SELECT_INVITATION} WHERE i.entreprise_id = $1 ORDER BY i.created_at DESC, i.id`,
    [entrepriseId],
  )
  return rows
}

export async function getInvitation(entrepriseId, id, db = { query }) {
  const { rows } = await db.query(
    `${SELECT_INVITATION} WHERE i.entreprise_id = $1 AND i.id = $2`,
    [entrepriseId, id],
  )
  return rows[0] ?? null
}

// Crée toutes les invitations ou aucune (transaction). Renvoie { created } ou { invalidTest: true }.
export async function createInvitations(entrepriseId, items) {
  return withTransaction(async (db) => {
    const testIds = [...new Set(items.map((item) => item.testId))]
    const { rows: published } = await db.query(
      `SELECT id::text FROM tests
        WHERE entreprise_id = $1 AND statut = 'publié' AND id = ANY($2::uuid[])`,
      [entrepriseId, testIds],
    )
    if (published.length !== testIds.length) return { invalidTest: true }

    // Insertion en ordre inverse : après rechargement (tri « plus récent d'abord »),
    // la liste a le même ordre que la réponse (= ordre du fichier CSV).
    const created = []
    for (const item of [...items].reverse()) {
      let id = null
      for (let attempt = 0; attempt < 8 && !id; attempt += 1) {
        const { rows } = await db.query(
          `INSERT INTO invitations (entreprise_id, test_id, nom, email, cle, expiration, statut, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,'Envoyée', clock_timestamp())
           ON CONFLICT (cle) DO NOTHING RETURNING id`,
          [entrepriseId, item.testId, item.nom, item.email, generateCandidateKey(), item.expiration],
        )
        id = rows[0]?.id ?? null
      }
      if (!id) throw new Error('Impossible de générer une clé unique.')
      created.push(await getInvitation(entrepriseId, id, db))
    }
    return { created: created.reverse() }
  })
}

export async function setStatus(entrepriseId, id, statut) {
  await query('UPDATE invitations SET statut = $3 WHERE entreprise_id = $1 AND id = $2', [
    entrepriseId,
    id,
    statut,
  ])
  return getInvitation(entrepriseId, id)
}

// Les résultats liés sont conservés (invitation_id passe à NULL).
export async function deleteInvitation(entrepriseId, id) {
  const { rowCount } = await query('DELETE FROM invitations WHERE entreprise_id = $1 AND id = $2', [
    entrepriseId,
    id,
  ])
  return rowCount > 0
}
