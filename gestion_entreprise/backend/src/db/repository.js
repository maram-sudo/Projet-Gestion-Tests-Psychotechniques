import {
  mapInvitation,
  mapQuestion,
  mapResult,
  mapTest,
} from '../utils/mappers.js'

const TEST_SELECT = `
  SELECT
    t.id,
    t.titre,
    t.description,
    t.duree,
    t.categorie,
    t.score_minimum,
    t.voir_score,
    t.statut,
    t.created_at,
    COALESCE(
      (
        SELECT json_agg(tq.question_id ORDER BY tq.position)
        FROM test_questions tq
        WHERE tq.test_id = t.id
      ),
      '[]'::json
    ) AS question_ids
  FROM tests t
`

export async function listTests(db, entrepriseId) {
  const { rows } = await db.query(
    `${TEST_SELECT}
     WHERE t.entreprise_id = $1
     ORDER BY t.sort_index ASC, t.created_at ASC, t.titre ASC`,
    [entrepriseId],
  )
  return rows.map(mapTest)
}

export async function getTest(db, entrepriseId, testId) {
  const { rows } = await db.query(
    `${TEST_SELECT} WHERE t.entreprise_id = $1 AND t.id = $2`,
    [entrepriseId, testId],
  )
  return rows[0] ? mapTest(rows[0]) : null
}

export async function listQuestions(db, entrepriseId) {
  const { rows } = await db.query(
    `SELECT id, enonce, options, correct_index, points
     FROM questions
     WHERE entreprise_id = $1
     ORDER BY sort_index ASC, created_at ASC, enonce ASC`,
    [entrepriseId],
  )
  return rows.map(mapQuestion)
}

export async function getQuestion(db, entrepriseId, questionId) {
  const { rows } = await db.query(
    `SELECT id, enonce, options, correct_index, points
     FROM questions
     WHERE entreprise_id = $1 AND id = $2`,
    [entrepriseId, questionId],
  )
  return rows[0] ? mapQuestion(rows[0]) : null
}

export async function listInvitations(db, entrepriseId) {
  const { rows } = await db.query(
    `SELECT id, nom, email, test_id, cle, expiration, statut, created_at
     FROM invitations
     WHERE entreprise_id = $1
     ORDER BY sort_index ASC, created_at ASC, nom ASC`,
    [entrepriseId],
  )
  return rows.map(mapInvitation)
}

export async function getInvitation(db, entrepriseId, invitationId) {
  const { rows } = await db.query(
    `SELECT id, nom, email, test_id, cle, expiration, statut, created_at
     FROM invitations
     WHERE entreprise_id = $1 AND id = $2`,
    [entrepriseId, invitationId],
  )
  return rows[0] ? mapInvitation(rows[0]) : null
}

export async function listResults(db, entrepriseId) {
  const { rows } = await db.query(
    `SELECT id, candidat, email, test_id, date_resultat, score, answers
     FROM results
     WHERE entreprise_id = $1
     ORDER BY sort_index ASC, date_resultat DESC, candidat ASC`,
    [entrepriseId],
  )
  return rows.map(mapResult)
}

export async function getResult(db, entrepriseId, resultId) {
  const { rows } = await db.query(
    `SELECT id, candidat, email, test_id, date_resultat, score, answers
     FROM results
     WHERE entreprise_id = $1 AND id = $2`,
    [entrepriseId, resultId],
  )
  return rows[0] ? mapResult(rows[0]) : null
}

export async function getDashboardStats(db, entrepriseId) {
  const { rows } = await db.query(
    `SELECT
       (SELECT count(*) FROM tests WHERE entreprise_id = $1)::int AS total_tests,
       (SELECT count(*) FROM tests WHERE entreprise_id = $1 AND statut = 'publié')::int AS published_tests,
       (SELECT count(*) FROM invitations WHERE entreprise_id = $1)::int AS total_invitations,
       (SELECT count(*) FROM invitations WHERE entreprise_id = $1 AND statut = 'Acceptée')::int AS accepted_invitations,
       (SELECT count(*) FROM results WHERE entreprise_id = $1)::int AS total_results,
       (
         SELECT count(*)
         FROM results r
         JOIN tests t ON t.id = r.test_id
         WHERE r.entreprise_id = $1 AND r.score >= t.score_minimum
       )::int AS success_count`,
    [entrepriseId],
  )
  const stats = rows[0]
  return {
    totalTests: stats.total_tests,
    publishedTests: stats.published_tests,
    totalCandidates: stats.total_invitations,
    acceptedInvitations: stats.accepted_invitations,
    totalResults: stats.total_results,
    successCount: stats.success_count,
    successRate: stats.total_results
      ? Math.round((stats.success_count / stats.total_results) * 100)
      : 0,
  }
}
