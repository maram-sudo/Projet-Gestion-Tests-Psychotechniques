process.env.LOGIN_MAX_ATTEMPTS = '1000'

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { boot, addEntreprise } from './helpers.js'

let ctx, A, B
const q = (n = 1) => ({
  enonce: `Question ${n} ?`,
  options: ['Réponse A', 'Réponse B', 'Réponse C'],
  correctIndex: 1,
  points: 2,
})
const t = (over = {}) => ({ titre: 'Test X', description: 'Desc', duree: 20, categorie: 'Personnalité', scoreMinimum: 60, voirScore: true, ...over })

before(async () => {
  ctx = await boot()
  A = { token: ctx.token, id: ctx.entrepriseId }
  B = await addEntreprise(ctx)
})
after(async () => { await ctx.close() })

const as = (who) => ({
  get: (p) => ctx.call('GET', p, { token: who.token }),
  post: (p, body) => ctx.call('POST', p, { token: who.token, body }),
  put: (p, body) => ctx.call('PUT', p, { token: who.token, body }),
  patch: (p, body) => ctx.call('PATCH', p, { token: who.token, body }),
  del: (p) => ctx.call('DELETE', p, { token: who.token }),
})
const a = () => as(A)
const b = () => as(B)
const UNKNOWN = '00000000-0000-4000-8000-000000000000'

test('toutes les routes métier exigent un token (401)', async () => {
  for (const [m, p] of [
    ['GET', '/tests'], ['POST', '/tests'], ['PUT', `/tests/${UNKNOWN}`], ['DELETE', `/tests/${UNKNOWN}`],
    ['POST', `/tests/${UNKNOWN}/duplicate`], ['PATCH', `/tests/${UNKNOWN}/statut`],
    ['POST', `/tests/${UNKNOWN}/questions`], ['GET', '/questions'], ['POST', '/questions'],
    ['PUT', `/questions/${UNKNOWN}`], ['DELETE', `/questions/${UNKNOWN}`],
    ['GET', '/invitations'], ['GET', '/results'],
  ]) {
    const r = await ctx.call(m, p, m === 'GET' ? {} : { body: {} })
    assert.equal(r.status, 401, `${m} ${p}`)
  }
})

// ───────────────────────────── TESTS ─────────────────────────────
test('POST /tests : création -> 201, forme attendue par React, brouillon', async () => {
  const r = await a().post('/tests', t({ titre: '  Test de personnalité  ' }))
  assert.equal(r.status, 201)
  assert.equal(r.body.titre, 'Test de personnalité')
  assert.equal(r.body.statut, 'brouillon')
  assert.deepEqual(r.body.questionIds, [])
  assert.equal(r.body.scoreMinimum, 60)
  assert.equal(r.body.voirScore, true)
  assert.equal(r.body.duree, 20)
  assert.match(r.body.createdAt, /^\d{4}-\d{2}-\d{2}$/)
  assert.match(r.body.id, /^[0-9a-f-]{36}$/)
  assert.equal(r.body.entreprise_id, undefined)
})

test('POST /tests : valeurs par défaut (description, catégorie, voirScore)', async () => {
  const r = await a().post('/tests', { titre: 'Minimal', duree: 10, scoreMinimum: 0 })
  assert.equal(r.status, 201)
  assert.equal(r.body.description, '')
  assert.equal(r.body.categorie, 'Personnalité')
  assert.equal(r.body.voirScore, true)
  assert.equal(r.body.scoreMinimum, 0)
})

test('POST /tests : validations (messages identiques au formulaire React)', async () => {
  const cases = [
    [t({ titre: '   ' }), 'Le titre du test est obligatoire.'],
    [{ ...t(), titre: undefined }, 'Le titre du test est obligatoire.'],
    [t({ duree: 0 }), 'Indiquez une durée valide en minutes.'],
    [t({ duree: -5 }), 'Indiquez une durée valide en minutes.'],
    [t({ duree: 12.5 }), 'Indiquez une durée valide en minutes.'],
    [t({ duree: '20' }), 'Indiquez une durée valide en minutes.'],
    [t({ duree: 5000 }), 'La durée ne peut pas dépasser 1440 minutes.'],
    [t({ scoreMinimum: 101 }), 'Le score doit être compris entre 0 et 100.'],
    [t({ scoreMinimum: -1 }), 'Le score doit être compris entre 0 et 100.'],
    [{ ...t(), scoreMinimum: undefined }, 'Le score doit être compris entre 0 et 100.'],
    [t({ categorie: 'Inconnue' }), 'Catégorie invalide.'],
    [t({ titre: 'x'.repeat(201) }), 'Le titre est trop long (200 caractères maximum).'],
  ]
  for (const [body, message] of cases) {
    const r = await a().post('/tests', body)
    assert.equal(r.status, 400, JSON.stringify(body))
    assert.equal(r.body.message, message)
  }
})

test('POST /tests : pas de « mass assignment » (statut, entreprise_id, id ignorés)', async () => {
  const r = await a().post('/tests', t({ statut: 'publié', entreprise_id: B.id, id: UNKNOWN, entrepriseId: B.id }))
  assert.equal(r.status, 201)
  assert.equal(r.body.statut, 'brouillon')
  assert.notEqual(r.body.id, UNKNOWN)
  assert.equal((await b().get('/tests')).body.some((x) => x.id === r.body.id), false)
})

test('GET /tests : plus récent d’abord, uniquement ceux de mon entreprise', async () => {
  const mine = await a().get('/tests')
  assert.equal(mine.status, 200)
  assert.ok(mine.body.length >= 3)
  assert.equal((await b().get('/tests')).body.length, 0)
  const dates = mine.body.map((x) => x.createdAt)
  assert.deepEqual(dates, [...dates].sort().reverse())
})

test('PUT /tests/:id : mise à jour partielle et complète', async () => {
  const { body: created } = await a().post('/tests', t({ titre: 'Avant' }))
  const full = await a().put(`/tests/${created.id}`, t({ titre: 'Après', duree: 45, categorie: 'Émotionnel', scoreMinimum: 80, voirScore: false }))
  assert.equal(full.status, 200)
  assert.deepEqual(
    [full.body.titre, full.body.duree, full.body.categorie, full.body.scoreMinimum, full.body.voirScore],
    ['Après', 45, 'Émotionnel', 80, false],
  )
  const partial = await a().put(`/tests/${created.id}`, { duree: 10 })
  assert.equal(partial.body.duree, 10)
  assert.equal(partial.body.titre, 'Après') // inchangé
  assert.equal((await a().put(`/tests/${created.id}`, { scoreMinimum: 150 })).status, 400)
  // le statut ne se change pas par PUT
  assert.equal((await a().put(`/tests/${created.id}`, { statut: 'publié' })).body.statut, 'brouillon')
})

test('PUT/DELETE/PATCH : id inconnu ou mal formé -> 404', async () => {
  assert.equal((await a().put(`/tests/${UNKNOWN}`, t())).status, 404)
  assert.equal((await a().put('/tests/pas-un-uuid', t())).status, 404)
  assert.equal((await a().del('/tests/1%27%20OR%201=1')).status, 404)
  assert.equal((await a().post(`/tests/${UNKNOWN}/duplicate`)).status, 404)
  assert.equal((await a().patch(`/tests/${UNKNOWN}/statut`, { statut: 'publié' })).status, 404)
})

test('Questions d’un test : ajout, ordre, doublons, déplacement, retrait, publication', async () => {
  const test1 = (await a().post('/tests', t({ titre: 'Avec questions' }))).body
  const ids = []
  for (let i = 1; i <= 4; i += 1) ids.push((await a().post('/questions', q(i))).body.id)

  // publication impossible sans question
  const noQ = await a().patch(`/tests/${test1.id}/statut`, { statut: 'publié' })
  assert.equal(noQ.status, 400)
  assert.equal(noQ.body.message, 'Ajoutez au moins une question à ce test avant de le publier.')

  // ajout dans l'ordre reçu, doublons ignorés (idempotent)
  let r = await a().post(`/tests/${test1.id}/questions`, { questionIds: [ids[2], ids[0], ids[2]] })
  assert.equal(r.status, 200)
  assert.deepEqual(r.body.questionIds, [ids[2], ids[0]])
  r = await a().post(`/tests/${test1.id}/questions`, { questionIds: [ids[0], ids[1], ids[3]] })
  assert.deepEqual(r.body.questionIds, [ids[2], ids[0], ids[1], ids[3]])

  // déplacements
  r = await a().patch(`/tests/${test1.id}/questions/${ids[1]}/move`, { direction: -1 })
  assert.deepEqual(r.body.questionIds, [ids[2], ids[1], ids[0], ids[3]])
  r = await a().patch(`/tests/${test1.id}/questions/${ids[2]}/move`, { direction: 1 })
  assert.deepEqual(r.body.questionIds, [ids[1], ids[2], ids[0], ids[3]])
  r = await a().patch(`/tests/${test1.id}/questions/${ids[1]}/move`, { direction: -1 }) // déjà en tête
  assert.equal(r.status, 200)
  assert.deepEqual(r.body.questionIds, [ids[1], ids[2], ids[0], ids[3]])
  r = await a().patch(`/tests/${test1.id}/questions/${ids[3]}/move`, { direction: 1 }) // déjà en queue
  assert.deepEqual(r.body.questionIds, [ids[1], ids[2], ids[0], ids[3]])
  assert.equal((await a().patch(`/tests/${test1.id}/questions/${ids[3]}/move`, { direction: 2 })).status, 400)
  assert.equal((await a().patch(`/tests/${test1.id}/questions/${ids[3]}/move`, { direction: 'up' })).status, 400)

  // l'ordre est bien persisté
  const listed = (await a().get('/tests')).body.find((x) => x.id === test1.id)
  assert.deepEqual(listed.questionIds, [ids[1], ids[2], ids[0], ids[3]])

  // retrait
  r = await a().del(`/tests/${test1.id}/questions/${ids[2]}`)
  assert.deepEqual(r.body.questionIds, [ids[1], ids[0], ids[3]])
  r = await a().patch(`/tests/${test1.id}/questions/${ids[3]}/move`, { direction: -1 })
  assert.deepEqual(r.body.questionIds, [ids[1], ids[3], ids[0]]) // positions compactées, pas de trou
  assert.equal((await a().del(`/tests/${test1.id}/questions/${ids[2]}`)).status, 404) // plus associée
  assert.equal((await a().get('/questions')).body.some((x) => x.id === ids[2]), true) // reste dans la banque

  // publication / dépublication
  const pub = await a().patch(`/tests/${test1.id}/statut`, { statut: 'publié' })
  assert.equal(pub.status, 200)
  assert.equal(pub.body.statut, 'publié')
  assert.equal((await a().patch(`/tests/${test1.id}/statut`, { statut: 'brouillon' })).body.statut, 'brouillon')
  assert.equal((await a().patch(`/tests/${test1.id}/statut`, { statut: 'archivé' })).status, 400)
})

test('Association : question inconnue, d’une autre entreprise ou liste invalide -> 400', async () => {
  const test1 = (await a().post('/tests', t())).body
  const foreign = (await b().post('/questions', q(99))).body.id
  assert.equal((await a().post(`/tests/${test1.id}/questions`, { questionIds: [UNKNOWN] })).status, 400)
  assert.equal((await a().post(`/tests/${test1.id}/questions`, { questionIds: [foreign] })).status, 400)
  assert.equal((await a().post(`/tests/${test1.id}/questions`, { questionIds: [] })).status, 400)
  assert.equal((await a().post(`/tests/${test1.id}/questions`, { questionIds: ['abc'] })).status, 400)
  assert.equal((await a().post(`/tests/${test1.id}/questions`, {})).status, 400)
  // atomique : rien n'a été ajouté
  const mine = (await a().post('/questions', q(5))).body.id
  assert.equal((await a().post(`/tests/${test1.id}/questions`, { questionIds: [mine, foreign] })).status, 400)
  assert.deepEqual((await a().get('/tests')).body.find((x) => x.id === test1.id).questionIds, [])
})

test('POST /tests/:id/duplicate : copie en brouillon avec les mêmes questions', async () => {
  const src = (await a().post('/tests', t({ titre: 'Source', scoreMinimum: 70, voirScore: false }))).body
  const ids = [(await a().post('/questions', q(1))).body.id, (await a().post('/questions', q(2))).body.id]
  await a().post(`/tests/${src.id}/questions`, { questionIds: [ids[1], ids[0]] })
  await a().patch(`/tests/${src.id}/statut`, { statut: 'publié' })

  const r = await a().post(`/tests/${src.id}/duplicate`)
  assert.equal(r.status, 201)
  assert.notEqual(r.body.id, src.id)
  assert.equal(r.body.titre, 'Source (copie)')
  assert.equal(r.body.statut, 'brouillon')
  assert.equal(r.body.scoreMinimum, 70)
  assert.equal(r.body.voirScore, false)
  assert.deepEqual(r.body.questionIds, [ids[1], ids[0]])
  // la copie est indépendante
  await a().del(`/tests/${r.body.id}/questions/${ids[1]}`)
  assert.equal((await a().get('/tests')).body.find((x) => x.id === src.id).questionIds.length, 2)
})

test('DELETE /tests/:id : 204, puis 404 ; cascade invitations et résultats', async () => {
  const tt = (await a().post('/tests', t({ titre: 'À supprimer' }))).body
  const inv = await ctx.pool.query(
    `INSERT INTO invitations (entreprise_id, test_id, nom, email, cle, expiration) VALUES ($1,$2,'N','n@n.com',$3,'2026-12-31') RETURNING id`,
    [A.id, tt.id, `K-${Date.now()}`],
  )
  await ctx.pool.query(`INSERT INTO results (entreprise_id, test_id, invitation_id, candidat, email, score) VALUES ($1,$2,$3,'N','n@n.com',50)`, [A.id, tt.id, inv.rows[0].id])
  assert.equal((await a().del(`/tests/${tt.id}`)).status, 204)
  assert.equal((await a().del(`/tests/${tt.id}`)).status, 404)
  const left = await ctx.pool.query('SELECT (SELECT count(*)::int FROM invitations WHERE test_id=$1) i, (SELECT count(*)::int FROM results WHERE test_id=$1) r', [tt.id])
  assert.deepEqual(left.rows[0], { i: 0, r: 0 })
})

test('Isolation multi-entreprise : B ne peut ni lire ni modifier les tests de A', async () => {
  const mine = (await a().post('/tests', t({ titre: 'Secret de A' }))).body
  const qa = (await a().post('/questions', q(7))).body.id
  assert.equal((await b().put(`/tests/${mine.id}`, t({ titre: 'Piraté' }))).status, 404)
  assert.equal((await b().del(`/tests/${mine.id}`)).status, 404)
  assert.equal((await b().post(`/tests/${mine.id}/duplicate`)).status, 404)
  assert.equal((await b().patch(`/tests/${mine.id}/statut`, { statut: 'brouillon' })).status, 404)
  assert.equal((await b().post(`/tests/${mine.id}/questions`, { questionIds: [qa] })).status, 404)
  assert.equal((await b().del(`/tests/${mine.id}/questions/${qa}`)).status, 404)
  assert.equal((await b().patch(`/tests/${mine.id}/questions/${qa}/move`, { direction: 1 })).status, 404)
  assert.equal((await b().put(`/questions/${qa}`, q(1))).status, 404)
  assert.equal((await b().del(`/questions/${qa}`)).status, 404)
  assert.equal((await b().get('/questions')).body.some((x) => x.id === qa), false)
  assert.equal((await a().get('/tests')).body.find((x) => x.id === mine.id).titre, 'Secret de A')
})

// ─────────────────────────── QUESTIONS ───────────────────────────
test('POST /questions : création -> 201 ; validations', async () => {
  const r = await a().post('/questions', { enonce: '  Quelle est la capitale ?  ', options: [' Tunis ', 'Sfax'], correctIndex: 0, points: 3 })
  assert.equal(r.status, 201)
  assert.deepEqual(
    { enonce: r.body.enonce, options: r.body.options, correctIndex: r.body.correctIndex, points: r.body.points },
    { enonce: 'Quelle est la capitale ?', options: ['Tunis', 'Sfax'], correctIndex: 0, points: 3 },
  )

  const bad = [
    [{ ...q(), enonce: '  ' }, 'L’énoncé de la question est obligatoire.'],
    [{ ...q(), options: ['Seule'] }, 'Une question doit avoir au moins 2 options.'],
    [{ ...q(), options: Array.from({ length: 9 }, (_, i) => `o${i}`) }, 'Une question ne peut pas avoir plus de 8 options.'],
    [{ ...q(), options: ['A', '  ', 'C'] }, 'Complétez toutes les options de réponse.'],
    [{ ...q(), options: 'A,B' }, 'Les options doivent être une liste.'],
    [{ ...q(), correctIndex: 3 }, 'La bonne réponse doit correspondre à une option.'],
    [{ ...q(), correctIndex: -1 }, 'Indiquez la bonne réponse.'],
    [{ ...q(), points: 0 }, 'Le nombre de points doit être supérieur à 0.'],
    [{ ...q(), points: 21 }, 'Le nombre de points ne peut pas dépasser 20.'],
    [{ ...q(), points: '2' }, 'Le nombre de points doit être supérieur à 0.'],
  ]
  for (const [body, message] of bad) {
    const x = await a().post('/questions', body)
    assert.equal(x.status, 400, JSON.stringify(body))
    assert.equal(x.body.message, message)
  }
  const eight = await a().post('/questions', { ...q(), options: Array.from({ length: 8 }, (_, i) => `o${i}`), correctIndex: 7 })
  assert.equal(eight.status, 201) // 8 options = maximum autorisé
})

test('Questions : texte hostile stocké tel quel (SQL paramétré), pas d’exécution', async () => {
  const evil = "x'); DROP TABLE questions; --"
  const r = await a().post('/questions', { ...q(), enonce: evil })
  assert.equal(r.status, 201)
  assert.equal(r.body.enonce, evil)
  assert.equal((await a().get('/questions')).status, 200)
})

test('PUT /questions/:id : remplacement ; GET reflète le changement', async () => {
  const created = (await a().post('/questions', q(1))).body
  const r = await a().put(`/questions/${created.id}`, { enonce: 'Modifiée ?', options: ['Oui', 'Non'], correctIndex: 1, points: 5 })
  assert.equal(r.status, 200)
  assert.equal(r.body.enonce, 'Modifiée ?')
  assert.deepEqual(r.body.options, ['Oui', 'Non'])
  const listed = (await a().get('/questions')).body.find((x) => x.id === created.id)
  assert.equal(listed.points, 5)
  assert.equal((await a().put(`/questions/${created.id}`, { ...q(), correctIndex: 9 })).status, 400)
  assert.equal((await a().put(`/questions/${UNKNOWN}`, q())).status, 404)
})

test('DELETE /questions/:id : retirée des tests, historique des résultats conservé', async () => {
  const tt = (await a().post('/tests', t({ titre: 'Avec Q supprimable' }))).body
  const [q1, q2] = [(await a().post('/questions', q(1))).body.id, (await a().post('/questions', q(2))).body.id]
  await a().post(`/tests/${tt.id}/questions`, { questionIds: [q1, q2] })
  const res = await ctx.pool.query(`INSERT INTO results (entreprise_id, test_id, candidat, email, score) VALUES ($1,$2,'C','c@c.com',50) RETURNING id`, [A.id, tt.id])
  await ctx.pool.query(`INSERT INTO result_answers (result_id, question_id, position, answer_index, correct) VALUES ($1,$2,0,1,true)`, [res.rows[0].id, q1])

  assert.equal((await a().del(`/questions/${q1}`)).status, 204)
  assert.equal((await a().del(`/questions/${q1}`)).status, 404)
  assert.deepEqual((await a().get('/tests')).body.find((x) => x.id === tt.id).questionIds, [q2])
  // le résultat existe toujours ; sa réponse pointe vers une question supprimée (null)
  const results = (await a().get('/results')).body
  const r = results.find((x) => x.id === res.rows[0].id)
  assert.equal(r.answers.length, 1)
  assert.equal(r.answers[0].questionId, null)
})

test('Banque du Super Administrateur : visible et utilisable, jamais modifiable', async () => {
  const g = await ctx.pool.query(
    `INSERT INTO questions (entreprise_id, enonce, options, correct_index, points) VALUES (NULL, 'Question globale', '["a","b"]', 0, 1) RETURNING id`,
  )
  const gid = g.rows[0].id
  try {
    const listed = (await a().get('/questions')).body.find((x) => x.id === gid)
    assert.ok(listed)
    assert.equal(listed.isGlobal, true)
    assert.ok((await b().get('/questions')).body.some((x) => x.id === gid))

    const put = await a().put(`/questions/${gid}`, q())
    assert.equal(put.status, 403)
    assert.match(put.body.message, /lecture seule/)
    assert.equal((await a().del(`/questions/${gid}`)).status, 403)

    const tt = (await a().post('/tests', t())).body
    const att = await a().post(`/tests/${tt.id}/questions`, { questionIds: [gid] })
    assert.deepEqual(att.body.questionIds, [gid])
  } finally {
    await ctx.pool.query('DELETE FROM questions WHERE id = $1', [gid])
  }
})

// ────────────────── Lectures seules : invitations / résultats ──────────────────
test('GET /invitations et /results : forme attendue par React, isolées par entreprise', async () => {
  const tt = (await a().post('/tests', t({ titre: 'Pour lectures' }))).body
  const qid = (await a().post('/questions', q(1))).body.id
  await a().post(`/tests/${tt.id}/questions`, { questionIds: [qid] })
  const inv = await ctx.pool.query(
    `INSERT INTO invitations (entreprise_id, test_id, nom, email, cle, expiration, statut) VALUES ($1,$2,'Sara','sara@mail.com',$3,'2026-11-20','Envoyée') RETURNING id`,
    [A.id, tt.id, `PSY-${Date.now()}`],
  )
  const res = await ctx.pool.query(`INSERT INTO results (entreprise_id, test_id, invitation_id, candidat, email, score) VALUES ($1,$2,$3,'Sara','sara@mail.com',74) RETURNING id`, [A.id, tt.id, inv.rows[0].id])
  await ctx.pool.query(`INSERT INTO result_answers (result_id, question_id, position, answer_index, correct) VALUES ($1,$2,0,1,true)`, [res.rows[0].id, qid])

  const invs = (await a().get('/invitations')).body
  const i = invs.find((x) => x.id === inv.rows[0].id)
  assert.deepEqual(Object.keys(i).sort(), ['cle', 'createdAt', 'email', 'expiration', 'id', 'nom', 'statut', 'testId'])
  assert.equal(i.expiration, '2026-11-20')
  assert.equal(i.testId, tt.id)

  const rs = (await a().get('/results')).body
  const r = rs.find((x) => x.id === res.rows[0].id)
  assert.deepEqual(Object.keys(r).sort(), ['answers', 'candidat', 'date', 'email', 'id', 'score', 'testId'])
  assert.match(r.date, /^\d{4}-\d{2}-\d{2}$/)
  assert.deepEqual(r.answers, [{ questionId: qid, answerIndex: 1, correct: true }])

  assert.equal((await b().get('/invitations')).body.length, 0)
  assert.equal((await b().get('/results')).body.length, 0)
})
