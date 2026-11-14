function asArray(value) {
  if (Array.isArray(value)) return value
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }
  return []
}

export function mapTest(row) {
  return {
    id: row.id,
    titre: row.titre,
    description: row.description,
    duree: row.duree,
    categorie: row.categorie,
    scoreMinimum: row.score_minimum,
    voirScore: row.voir_score,
    statut: row.statut,
    questionIds: asArray(row.question_ids),
    createdAt: row.created_at,
  }
}

export function mapQuestion(row) {
  return {
    id: row.id,
    enonce: row.enonce,
    options: asArray(row.options),
    correctIndex: row.correct_index,
    points: row.points,
  }
}

export function mapInvitation(row) {
  return {
    id: row.id,
    nom: row.nom,
    email: row.email,
    testId: row.test_id,
    cle: row.cle,
    expiration: row.expiration,
    statut: row.statut,
    createdAt: row.created_at,
  }
}

export function mapResult(row) {
  return {
    id: row.id,
    candidat: row.candidat,
    email: row.email,
    testId: row.test_id,
    date: row.date_resultat,
    score: row.score,
    answers: asArray(row.answers),
  }
}
