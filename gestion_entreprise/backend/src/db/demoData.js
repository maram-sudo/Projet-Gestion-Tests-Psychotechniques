export const DEMO_KEY = 'PSY-2026'

export const DEMO_ENTREPRISE = {
  id: 'e0000000-0000-4000-8000-000000000001',
  nom: 'Entreprise (RH)',
}

const QUESTION_ID = (index) =>
  `a0000000-0000-4000-8000-${String(index).padStart(12, '0')}`

const TEST_ID = (index) =>
  `b0000000-0000-4000-8000-${String(index).padStart(12, '0')}`

const INVITATION_ID = (index) =>
  `c0000000-0000-4000-8000-${String(index).padStart(12, '0')}`

const RESULT_ID = (index) =>
  `d0000000-0000-4000-8000-${String(index).padStart(12, '0')}`

export const DEMO_QUESTIONS = [
  {
    id: QUESTION_ID(1),
    enonce:
      'Face à un imprévu de dernière minute au travail, quelle est votre réaction la plus fréquente ?',
    options: [
      'Je prends un instant pour analyser la situation avant d’agir',
      'Je demande immédiatement de l’aide à un collègue',
      'Je continue selon le plan initial quoi qu’il arrive',
      'Je reporte la décision à plus tard',
    ],
    correctIndex: 0,
    points: 2,
  },
  {
    id: QUESTION_ID(2),
    enonce: 'Comment préférez-vous travailler au quotidien ?',
    options: [
      'En équipe, avec des échanges fréquents',
      'Seul, avec un objectif clair',
      'En autonomie complète, sans cadre',
      'Selon les consignes strictes du responsable',
    ],
    correctIndex: 0,
    points: 2,
  },
  {
    id: QUESTION_ID(3),
    enonce: 'Quel est votre principal moteur de motivation ?',
    options: [
      'La reconnaissance de mon travail',
      'La rémunération',
      'La stabilité du poste',
      'La compétition entre collègues',
    ],
    correctIndex: 0,
    points: 2,
  },
  {
    id: QUESTION_ID(4),
    enonce: 'Quelle suite logique complète la série : 2, 6, 12, 20, 30, ... ?',
    options: ['36', '40', '42', '38'],
    correctIndex: 2,
    points: 3,
  },
  {
    id: QUESTION_ID(5),
    enonce:
      'Si 5 machines produisent 5 pièces en 5 minutes, combien de temps faut-il à 100 machines pour produire 100 pièces ?',
    options: ['1 minute', '5 minutes', '20 minutes', '100 minutes'],
    correctIndex: 1,
    points: 3,
  },
  {
    id: QUESTION_ID(6),
    enonce: 'Lors d’un pic de charge, quelle attitude adoptez-vous ?',
    options: [
      'Je priorise les tâches et je communique sur les délais',
      'Je travaille plus vite sans prévenir personne',
      'Je laisse les tâches les moins urgentes de côté sans le dire',
      'J’attends que la situation se calme',
    ],
    correctIndex: 0,
    points: 2,
  },
  {
    id: QUESTION_ID(7),
    enonce:
      'Une collègue est en difficulté sur une tâche importante. Que faites-vous ?',
    options: [
      'Je propose mon aide et je vérifie ce dont elle a besoin',
      'J’informe immédiatement la hiérarchie',
      'Je termine mon travail, ce n’est pas mon rôle',
      'Je reprends sa tâche à sa place sans lui demander',
    ],
    correctIndex: 0,
    points: 2,
  },
  {
    id: QUESTION_ID(8),
    enonce: 'Comment gérez-vous une critique constructive sur votre travail ?',
    options: [
      'Je reformule pour comprendre et j’identifie une action concrète',
      'Je me justifie avant tout',
      'Je prends note sans jamais en reparler',
      'Je considère que la critique est injustifiée',
    ],
    correctIndex: 0,
    points: 2,
  },
  {
    id: QUESTION_ID(9),
    enonce: 'Un train parcourt 120 km en 2 heures. Quelle est sa vitesse moyenne ?',
    options: ['50 km/h', '60 km/h', '70 km/h', '80 km/h'],
    correctIndex: 1,
    points: 2,
  },
]

export const DEMO_TESTS = [
  {
    id: TEST_ID(1),
    titre: 'Test de personnalité',
    description:
      'Évaluation des traits de personnalité et des modes de collaboration en environnement professionnel.',
    duree: 20,
    categorie: 'Personnalité',
    scoreMinimum: 60,
    voirScore: true,
    statut: 'publié',
    questionIds: [QUESTION_ID(1), QUESTION_ID(2), QUESTION_ID(3)],
    createdAt: '2026-10-12',
  },
  {
    id: TEST_ID(2),
    titre: 'Test de logique',
    description:
      'Raisonnement logique et numérique appliqué à la résolution de problèmes.',
    duree: 30,
    categorie: 'Aptitudes cognitives',
    scoreMinimum: 70,
    voirScore: false,
    statut: 'publié',
    questionIds: [QUESTION_ID(4), QUESTION_ID(5), QUESTION_ID(9)],
    createdAt: '2026-10-18',
  },
  {
    id: TEST_ID(3),
    titre: 'Test de gestion du stress',
    description:
      'Évaluation de la résistance au stress et de la capacité à prioriser sous pression.',
    duree: 15,
    categorie: 'Comportemental',
    scoreMinimum: 50,
    voirScore: true,
    statut: 'brouillon',
    questionIds: [QUESTION_ID(6)],
    createdAt: '2026-10-25',
  },
  {
    id: TEST_ID(4),
    titre: 'Test d’intelligence émotionnelle',
    description:
      'Capacité à reconnaître, comprendre et réguler ses émotions et celles des autres.',
    duree: 25,
    categorie: 'Émotionnel',
    scoreMinimum: 65,
    voirScore: true,
    statut: 'publié',
    questionIds: [QUESTION_ID(7), QUESTION_ID(8)],
    createdAt: '2026-11-02',
  },
]

export const DEMO_INVITATIONS = [
  {
    id: INVITATION_ID(1),
    nom: 'Amine Benali',
    email: 'amine.benali@mail.com',
    testId: TEST_ID(2),
    expiration: '2026-11-17',
    statut: 'Acceptée',
    cle: 'PSY-7K2M-Q9TA',
    createdAt: '2026-11-03',
  },
  {
    id: INVITATION_ID(2),
    nom: 'Sara El Amrani',
    email: 'sara.elamrani@mail.com',
    testId: TEST_ID(1),
    expiration: '2026-11-14',
    statut: 'Envoyée',
    cle: 'PSY-3X8P-LM2D',
    createdAt: '2026-11-04',
  },
  {
    id: INVITATION_ID(3),
    nom: 'Youssef Haddad',
    email: 'youssef.haddad@mail.com',
    testId: TEST_ID(2),
    expiration: '2026-11-12',
    statut: 'En attente',
    cle: 'PSY-5B1N-RT6K',
    createdAt: '2026-11-05',
  },
  {
    id: INVITATION_ID(4),
    nom: 'Lina Cherkaoui',
    email: 'lina.cherkaoui@mail.com',
    testId: TEST_ID(4),
    expiration: '2026-11-05',
    statut: 'Expirée',
    cle: 'PSY-9C4V-HN3S',
    createdAt: '2026-10-29',
  },
  {
    id: INVITATION_ID(5),
    nom: 'Mehdi Alaoui',
    email: 'mehdi.alaoui@mail.com',
    testId: TEST_ID(1),
    expiration: '2026-11-20',
    statut: 'Acceptée',
    cle: 'PSY-2D6J-WY8F',
    createdAt: '2026-11-06',
  },
]

export const DEMO_RESULTS = [
  {
    id: RESULT_ID(1),
    candidat: 'Amine Benali',
    email: 'amine.benali@mail.com',
    testId: TEST_ID(2),
    date: '2026-11-05',
    score: 75,
    answers: [
      { questionId: QUESTION_ID(4), answerIndex: 2, correct: true },
      { questionId: QUESTION_ID(5), answerIndex: 1, correct: true },
      { questionId: QUESTION_ID(9), answerIndex: 0, correct: false },
    ],
  },
  {
    id: RESULT_ID(2),
    candidat: 'Sara El Amrani',
    email: 'sara.elamrani@mail.com',
    testId: TEST_ID(1),
    date: '2026-11-04',
    score: 74,
    answers: [
      { questionId: QUESTION_ID(1), answerIndex: 0, correct: true },
      { questionId: QUESTION_ID(2), answerIndex: 2, correct: false },
      { questionId: QUESTION_ID(3), answerIndex: 0, correct: true },
    ],
  },
  {
    id: RESULT_ID(3),
    candidat: 'Mehdi Alaoui',
    email: 'mehdi.alaoui@mail.com',
    testId: TEST_ID(1),
    date: '2026-11-03',
    score: 58,
    answers: [
      { questionId: QUESTION_ID(1), answerIndex: 1, correct: false },
      { questionId: QUESTION_ID(2), answerIndex: 0, correct: true },
      { questionId: QUESTION_ID(3), answerIndex: 2, correct: false },
    ],
  },
  {
    id: RESULT_ID(4),
    candidat: 'Lina Cherkaoui',
    email: 'lina.cherkaoui@mail.com',
    testId: TEST_ID(4),
    date: '2026-11-02',
    score: 91,
    answers: [
      { questionId: QUESTION_ID(7), answerIndex: 0, correct: true },
      { questionId: QUESTION_ID(8), answerIndex: 0, correct: true },
    ],
  },
]

export async function insertDemoData(client, entrepriseId) {
  await client.query('DELETE FROM results WHERE entreprise_id = $1', [
    entrepriseId,
  ])
  await client.query('DELETE FROM invitations WHERE entreprise_id = $1', [
    entrepriseId,
  ])
  await client.query('DELETE FROM tests WHERE entreprise_id = $1', [
    entrepriseId,
  ])
  await client.query('DELETE FROM questions WHERE entreprise_id = $1', [
    entrepriseId,
  ])

  for (const [index, question] of DEMO_QUESTIONS.entries()) {
    await client.query(
      `INSERT INTO questions
         (id, entreprise_id, enonce, options, correct_index, points, sort_index)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7)`,
      [
        question.id,
        entrepriseId,
        question.enonce,
        JSON.stringify(question.options),
        question.correctIndex,
        question.points,
        index + 1,
      ],
    )
  }

  for (const [index, test] of DEMO_TESTS.entries()) {
    await client.query(
      `INSERT INTO tests
         (id, entreprise_id, titre, description, duree, categorie,
          score_minimum, voir_score, statut, sort_index, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        test.id,
        entrepriseId,
        test.titre,
        test.description,
        test.duree,
        test.categorie,
        test.scoreMinimum,
        test.voirScore,
        test.statut,
        index + 1,
        test.createdAt,
      ],
    )

    for (const [position, questionId] of test.questionIds.entries()) {
      await client.query(
        `INSERT INTO test_questions (test_id, question_id, position)
         VALUES ($1, $2, $3)`,
        [test.id, questionId, position],
      )
    }
  }

  for (const [index, invitation] of DEMO_INVITATIONS.entries()) {
    await client.query(
      `INSERT INTO invitations
         (id, entreprise_id, test_id, nom, email, cle, expiration, statut,
          sort_index, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        invitation.id,
        entrepriseId,
        invitation.testId,
        invitation.nom,
        invitation.email,
        invitation.cle,
        invitation.expiration,
        invitation.statut,
        index + 1,
        invitation.createdAt,
      ],
    )
  }

  const invitationByEmail = new Map(
    DEMO_INVITATIONS.map((invitation) => [invitation.email, invitation.id]),
  )

  for (const [index, result] of DEMO_RESULTS.entries()) {
    await client.query(
      `INSERT INTO results
         (id, entreprise_id, test_id, invitation_id, candidat, email,
          date_resultat, score, answers, sort_index)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10)`,
      [
        result.id,
        entrepriseId,
        result.testId,
        invitationByEmail.get(result.email) ?? null,
        result.candidat,
        result.email,
        result.date,
        result.score,
        JSON.stringify(result.answers),
        index + 1,
      ],
    )
  }
}
