import { query } from '../config/db.js'

export async function listResults(entrepriseId) {
  const { rows } = await query(
    `SELECT r.id, r.candidat, r.email, r.test_id AS "testId",
            to_char(r.passed_at, 'YYYY-MM-DD') AS date, r.score,
            COALESCE(
              json_agg(json_build_object(
                'questionId', ra.question_id, 'answerIndex', ra.answer_index, 'correct', ra.correct
              ) ORDER BY ra.position) FILTER (WHERE ra.id IS NOT NULL),
              '[]'::json
            ) AS answers
       FROM results r
       LEFT JOIN result_answers ra ON ra.result_id = r.id
      WHERE r.entreprise_id = $1
      GROUP BY r.id
      ORDER BY r.passed_at DESC, r.id`,
    [entrepriseId],
  )
  return rows
}
