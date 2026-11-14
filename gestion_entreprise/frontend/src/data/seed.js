export const SESSION_KEY = 'psytech.session'
export const DATA_KEY = 'psytech.data.v1'
export const STORAGE_VERSION = 1
export const DEMO_KEY = 'PSY-2026'
export const ENTREPRISE = 'Entreprise (RH)'

export function buildSeed() {
  const questions = [
    {
      id: 'q1',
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
      id: 'q2',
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
      id: 'q3',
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
      id: 'q4',
      enonce: 'Quelle suite logique complète la série : 2, 6, 12, 20, 30, ... ?',
      options: ['36', '40', '42', '38'],
      correctIndex: 2,
      points: 3,
    },
    {
      id: 'q5',
      enonce:
        'Si 5 machines produisent 5 pièces en 5 minutes, combien de temps faut-il à 100 machines pour produire 100 pièces ?',
      options: ['1 minute', '5 minutes', '20 minutes', '100 minutes'],
      correctIndex: 1,
      points: 3,
    },
    {
      id: 'q6',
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
      id: 'q7',
      enonce: 'Une collègue est en difficulté sur une tâche importante. Que faites-vous ?',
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
      id: 'q8',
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
      id: 'q9',
      enonce:
        'Un train parcourt 120 km en 2 heures. Quelle est sa vitesse moyenne ?',
      options: ['50 km/h', '60 km/h', '70 km/h', '80 km/h'],
      correctIndex: 1,
      points: 2,
    },
  ]

  const tests = [
    {
      id: 't1',
      titre: 'Test de personnalité',
      description:
        'Évaluation des traits de personnalité et des modes de collaboration en environnement professionnel.',
      duree: 20,
      categorie: 'Personnalité',
      scoreMinimum: 60,
      voirScore: true,
      statut: 'publié',
      questionIds: ['q1', 'q2', 'q3'],
      createdAt: '2026-10-12',
    },
    {
      id: 't2',
      titre: 'Test de logique',
      description:
        'Raisonnement logique et numérique appliqué à la résolution de problèmes.',
      duree: 30,
      categorie: 'Aptitudes cognitives',
      scoreMinimum: 70,
      voirScore: false,
      statut: 'publié',
      questionIds: ['q4', 'q5', 'q9'],
      createdAt: '2026-10-18',
    },
    {
      id: 't3',
      titre: 'Test de gestion du stress',
      description:
        'Évaluation de la résistance au stress et de la capacité à prioriser sous pression.',
      duree: 15,
      categorie: 'Comportemental',
      scoreMinimum: 50,
      voirScore: true,
      statut: 'brouillon',
      questionIds: ['q6'],
      createdAt: '2026-10-25',
    },
    {
      id: 't4',
      titre: 'Test d’intelligence émotionnelle',
      description:
        'Capacité à reconnaître, comprendre et réguler ses émotions et celles des autres.',
      duree: 25,
      categorie: 'Émotionnel',
      scoreMinimum: 65,
      voirScore: true,
      statut: 'publié',
      questionIds: ['q7', 'q8'],
      createdAt: '2026-11-02',
    },
  ]

  const invitations = [
    {
      id: 'i1',
      nom: 'Amine Benali',
      email: 'amine.benali@mail.com',
      testId: 't2',
      expiration: '2026-11-17',
      statut: 'Acceptée',
      cle: 'PSY-7K2M-Q9TA',
      createdAt: '2026-11-03',
    },
    {
      id: 'i2',
      nom: 'Sara El Amrani',
      email: 'sara.elamrani@mail.com',
      testId: 't1',
      expiration: '2026-11-14',
      statut: 'Envoyée',
      cle: 'PSY-3X8P-LM2D',
      createdAt: '2026-11-04',
    },
    {
      id: 'i3',
      nom: 'Youssef Haddad',
      email: 'youssef.haddad@mail.com',
      testId: 't2',
      expiration: '2026-11-12',
      statut: 'En attente',
      cle: 'PSY-5B1N-RT6K',
      createdAt: '2026-11-05',
    },
    {
      id: 'i4',
      nom: 'Lina Cherkaoui',
      email: 'lina.cherkaoui@mail.com',
      testId: 't4',
      expiration: '2026-11-05',
      statut: 'Expirée',
      cle: 'PSY-9C4V-HN3S',
      createdAt: '2026-10-29',
    },
    {
      id: 'i5',
      nom: 'Mehdi Alaoui',
      email: 'mehdi.alaoui@mail.com',
      testId: 't1',
      expiration: '2026-11-20',
      statut: 'Acceptée',
      cle: 'PSY-2D6J-WY8F',
      createdAt: '2026-11-06',
    },
  ]

  const results = [
    {
      id: 'r1',
      candidat: 'Amine Benali',
      email: 'amine.benali@mail.com',
      testId: 't2',
      date: '2026-11-05',
      score: 75,
      answers: [
        { questionId: 'q4', answerIndex: 2, correct: true },
        { questionId: 'q5', answerIndex: 1, correct: true },
        { questionId: 'q9', answerIndex: 0, correct: false },
      ],
    },
    {
      id: 'r2',
      candidat: 'Sara El Amrani',
      email: 'sara.elamrani@mail.com',
      testId: 't1',
      date: '2026-11-04',
      score: 74,
      answers: [
        { questionId: 'q1', answerIndex: 0, correct: true },
        { questionId: 'q2', answerIndex: 2, correct: false },
        { questionId: 'q3', answerIndex: 0, correct: true },
      ],
    },
    {
      id: 'r3',
      candidat: 'Mehdi Alaoui',
      email: 'mehdi.alaoui@mail.com',
      testId: 't1',
      date: '2026-11-03',
      score: 58,
      answers: [
        { questionId: 'q1', answerIndex: 1, correct: false },
        { questionId: 'q2', answerIndex: 0, correct: true },
        { questionId: 'q3', answerIndex: 2, correct: false },
      ],
    },
    {
      id: 'r4',
      candidat: 'Lina Cherkaoui',
      email: 'lina.cherkaoui@mail.com',
      testId: 't4',
      date: '2026-11-02',
      score: 91,
      answers: [
        { questionId: 'q7', answerIndex: 0, correct: true },
        { questionId: 'q8', answerIndex: 0, correct: true },
      ],
    },
  ]

  return {
    version: STORAGE_VERSION,
    tests,
    questions,
    invitations,
    results,
  }
}
