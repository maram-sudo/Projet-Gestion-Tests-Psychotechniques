import { query, withTransaction } from '../config/db.js'

const SELECT_TEST = `
  SELECT t.id, t.titre, t.description, t.duree, t.categorie,
         t.score_minimum AS "scoreMinimum", t.voir_score AS "voirScore", t.statut,
         to_char(t.created_at, 'YYYY-MM-DD') AS "createdAt",
         COALESCE(
           array_agg(tq.question_id::text ORDER BY tq.position)
             FILTER (WHERE tq.question_id IS NOT NULL),
           ARRAY[]::text[]
         ) AS "questionIds"
    FROM tests t
    LEFT JOIN test_questions tq ON tq.test_id = t.id`

const GROUP = 'GROUP BY t.id'

// `db` = pool (query) ou client de transaction.
export async function getTest(entrepriseId, id, db = { query }) {
  const { rows } = await db.query(
    `${SELECT_TEST} WHERE t.entreprise_id = $1 AND t.id = $2 ${GROUP}`,
    [entrepriseId, id],
  )
  return rows[0] ?? null
}

export async function listTests(entrepriseId) {
  const { rows } = await query(
    `${SELECT_TEST} WHERE t.entreprise_id = $1 ${GROUP} ORDER BY t.created_at DESC, t.id`,
    [entrepriseId],
  )
  return rows
}

export async function createTest(entrepriseId, d) {
  const { rows } = await query(
    `INSERT INTO tests (entreprise_id, titre, description, duree, categorie, score_minimum, voir_score)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [entrepriseId, d.titre, d.description, d.duree, d.categorie, d.scoreMinimum, d.voirScore],
  )
  return getTest(entrepriseId, rows[0].id)
}

const FIELD_TO_COLUMN = {
  titre: 'titre',
  description: 'description',
  duree: 'duree',
  categorie: 'categorie',
  scoreMinimum: 'score_minimum',
  voirScore: 'voir_score',
}

// Mise à jour partielle : seules les clés autorisées (liste blanche) atteignent le SQL.
export async function updateTest(entrepriseId, id, patch) {
  const sets = []
  const values = [entrepriseId, id]
  for (const [field, column] of Object.entries(FIELD_TO_COLUMN)) {
    if (patch[field] !== undefined) {
      values.push(patch[field])
      sets.push(`${column} = $${values.length}`)
    }
  }
  if (sets.length) {
    const { rowCount } = await query(
      `UPDATE tests SET ${sets.join(', ')}, updated_at = now() WHERE entreprise_id = $1 AND id = $2`,
      values,
    )
    if (!rowCount) return null
  }
  return getTest(entrepriseId, id)
}

export async function deleteTest(entrepriseId, id) {
  const { rowCount } = await query('DELETE FROM tests WHERE entreprise_id = $1 AND id = $2', [
    entrepriseId,
    id,
  ])
  return rowCount > 0
}

export async function duplicateTest(entrepriseId, id) {
  return withTransaction(async (db) => {
    const source = await getTest(entrepriseId, id, db)
    if (!source) return null
    const { rows } = await db.query(
      `INSERT INTO tests (entreprise_id, titre, description, duree, categorie, score_minimum, voir_score, statut)
       VALUES ($1, left($2 || ' (copie)', 200), $3, $4, $5, $6, $7, 'brouillon') RETURNING id`,
      [entrepriseId, source.titre, source.description, source.duree, source.categorie, source.scoreMinimum, source.voirScore],
    )
    await db.query(
      `INSERT INTO test_questions (test_id, question_id, position)
       SELECT $1, question_id, position FROM test_questions WHERE test_id = $2`,
      [rows[0].id, id],
    )
    return getTest(entrepriseId, rows[0].id, db)
  })
}

export async function setStatus(entrepriseId, id, statut) {
  const { rowCount } = await query(
    'UPDATE tests SET statut = $3, updated_at = now() WHERE entreprise_id = $1 AND id = $2',
    [entrepriseId, id, statut],
  )
  return rowCount ? getTest(entrepriseId, id) : null
}

// --- Association test <-> questions -----------------------------------------

// Ajoute (à la fin, dans l'ordre reçu) les questions pas encore présentes.
// Renvoie { test } ou { missing: true } si une question n'est pas accessible.
export async function addQuestions(entrepriseId, testId, questionIds) {
  return withTransaction(async (db) => {
    const locked = await db.query(
      'SELECT id FROM tests WHERE entreprise_id = $1 AND id = $2 FOR UPDATE',
      [entrepriseId, testId],
    )
    if (!locked.rowCount) return null

    const unique = [...new Set(questionIds)]
    const visible = await db.query(
      `SELECT id::text FROM questions
        WHERE id = ANY($1::uuid[]) AND (entreprise_id = $2 OR entreprise_id IS NULL)`,
      [unique, entrepriseId],
    )
    if (visible.rowCount !== unique.length) return { missing: true }

    const { rows } = await db.query(
      'SELECT COALESCE(MAX(position), -1) + 1 AS next FROM test_questions WHERE test_id = $1',
      [testId],
    )
    let position = rows[0].next
    for (const questionId of unique) {
      const done = await db.query(
        `INSERT INTO test_questions (test_id, question_id, position) VALUES ($1,$2,$3)
         ON CONFLICT (test_id, question_id) DO NOTHING`,
        [testId, questionId, position],
      )
      if (done.rowCount) position += 1
    }
    return { test: await getTest(entrepriseId, testId, db) }
  })
}

async function reindex(db, testId) {
  await db.query(
    `UPDATE test_questions tq SET position = r.rn
       FROM (SELECT question_id, row_number() OVER (ORDER BY position) - 1 AS rn
               FROM test_questions WHERE test_id = $1) r
      WHERE tq.test_id = $1 AND tq.question_id = r.question_id`,
    [testId],
  )
}

export async function removeQuestion(entrepriseId, testId, questionId) {
  return withTransaction(async (db) => {
    const locked = await db.query(
      'SELECT id FROM tests WHERE entreprise_id = $1 AND id = $2 FOR UPDATE',
      [entrepriseId, testId],
    )
    if (!locked.rowCount) return { notFound: 'test' }
    const del = await db.query(
      'DELETE FROM test_questions WHERE test_id = $1 AND question_id = $2',
      [testId, questionId],
    )
    if (!del.rowCount) return { notFound: 'association' }
    await reindex(db, testId)
    return { test: await getTest(entrepriseId, testId, db) }
  })
}

// direction : -1 = monter d'un rang, 1 = descendre. Sur un bord : sans effet.
export async function moveQuestion(entrepriseId, testId, questionId, direction) {
  return withTransaction(async (db) => {
    const locked = await db.query(
      'SELECT id FROM tests WHERE entreprise_id = $1 AND id = $2 FOR UPDATE',
      [entrepriseId, testId],
    )
    if (!locked.rowCount) return { notFound: 'test' }

    await reindex(db, testId)
    const { rows } = await db.query(
      'SELECT question_id::text AS id, position FROM test_questions WHERE test_id = $1 ORDER BY position',
      [testId],
    )
    const index = rows.findIndex((row) => row.id === questionId)
    if (index === -1) return { notFound: 'association' }

    const target = index + direction
    if (target >= 0 && target < rows.length) {
      // Les positions sont échangées ; la contrainte UNIQUE est différée jusqu'au COMMIT.
      await db.query(
        `UPDATE test_questions
            SET position = CASE question_id WHEN $2::uuid THEN $4::int WHEN $3::uuid THEN $5::int END
          WHERE test_id = $1 AND question_id IN ($2::uuid, $3::uuid)`,
        [testId, rows[index].id, rows[target].id, rows[target].position, rows[index].position],
      )
    }
    return { test: await getTest(entrepriseId, testId, db) }
  })
}
