import { query } from '../config/db.js'

const COLUMNS = `q.id, q.enonce, q.options, q.correct_index AS "correctIndex", q.points,
                 (q.entreprise_id IS NULL) AS "isGlobal"`

// Banque visible : questions de l'entreprise + banque du Super Administrateur (entreprise_id NULL).
export async function listQuestions(entrepriseId) {
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM questions q
     WHERE q.entreprise_id = $1 OR q.entreprise_id IS NULL
     ORDER BY q.created_at DESC, q.id`,
    [entrepriseId],
  )
  return rows
}

export async function getVisibleQuestion(entrepriseId, id) {
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM questions q
     WHERE q.id = $2 AND (q.entreprise_id = $1 OR q.entreprise_id IS NULL)`,
    [entrepriseId, id],
  )
  return rows[0] ?? null
}

export async function createQuestion(entrepriseId, { enonce, options, correctIndex, points }) {
  const { rows } = await query(
    `INSERT INTO questions (entreprise_id, enonce, options, correct_index, points)
     VALUES ($1, $2, $3::jsonb, $4, $5) RETURNING id`,
    [entrepriseId, enonce, JSON.stringify(options), correctIndex, points],
  )
  return getVisibleQuestion(entrepriseId, rows[0].id)
}

// Modifie uniquement une question de l'entreprise. Renvoie null si introuvable / non modifiable.
export async function updateQuestion(entrepriseId, id, { enonce, options, correctIndex, points }) {
  const { rowCount } = await query(
    `UPDATE questions
        SET enonce = $3, options = $4::jsonb, correct_index = $5, points = $6, updated_at = now()
      WHERE id = $2 AND entreprise_id = $1`,
    [entrepriseId, id, enonce, JSON.stringify(options), correctIndex, points],
  )
  return rowCount ? getVisibleQuestion(entrepriseId, id) : null
}

export async function deleteQuestion(entrepriseId, id) {
  const { rowCount } = await query(
    'DELETE FROM questions WHERE id = $2 AND entreprise_id = $1',
    [entrepriseId, id],
  )
  return rowCount > 0
}
