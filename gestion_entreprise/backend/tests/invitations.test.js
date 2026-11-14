process.env.LOGIN_MAX_ATTEMPTS = '1000'

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { boot, addEntreprise } from './helpers.js'

let ctx, A, B, pubA, draftA, pubB
const UNKNOWN = '00000000-0000-4000-8000-000000000000'
const KEY = /^PSY-[A-Z2-9]{4}-[A-Z2-9]{4}$/

const as = (who) => ({
  get: (p) => ctx.call('GET', p, { token: who.token }),
  post: (p, body) => ctx.call('POST', p, { token: who.token, body }),
  patch: (p, body) => ctx.call('PATCH', p, { token: who.token, body }),
  del: (p) => ctx.call('DELETE', p, { token: who.token }),
})
const a = () => as(A)
const b = () => as(B)

const iso = (offsetDays) => {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() + offsetDays)
  return d.toISOString().slice(0, 10)
}
const inv = (over = {}) => ({ nom: 'Sara El Amrani', email: 'Sara@Mail.com', testId: pubA, expiration: iso(7), ...over })
const create = (who, list) => as(who).post('/invitations', { invitations: list })

async function publishedTest(who, titre) {
  const t = (await as(who).post('/tests', { titre, duree: 10, scoreMinimum: 50 })).body
  const q = (await as(who).post('/questions', { enonce: 'Q ?', options: ['a', 'b'], correctIndex: 0, points: 1 })).body
  await as(who).post(`/tests/${t.id}/questions`, { questionIds: [q.id] })
  await as(who).patch(`/tests/${t.id}/statut`, { statut: 'publié' })
  return t.id
}

before(async () => {
  ctx = await boot()
  A = { token: ctx.token, id: ctx.entrepriseId }
  B = await addEntreprise(ctx)
  pubA = await publishedTest(A, 'Test publié A')
  pubB = await publishedTest(B, 'Test publié B')
  draftA = (await a().post('/tests', { titre: 'Brouillon A', duree: 10, scoreMinimum: 50 })).body.id
})
after(async () => { await ctx.close() })

test('routes protégées : 401 sans token', async () => {
  assert.equal((await ctx.call('GET', '/invitations')).status, 401)
  assert.equal((await ctx.call('POST', '/invitations', { body: {} })).status, 401)
  assert.equal((await ctx.call('PATCH', `/invitations/${UNKNOWN}`, { body: {} })).status, 401)
  assert.equal((await ctx.call('DELETE', `/invitations/${UNKNOWN}`)).status, 401)
})

test('POST /invitations (formulaire) : 201, liste d’1 invitation, clé PSY-XXXX-XXXX', async () => {
  const r = await create(A, [inv()])
  assert.equal(r.status, 201)
  assert.equal(r.body.length, 1)
  const i = r.body[0]
  assert.deepEqual(Object.keys(i).sort(), ['cle', 'createdAt', 'email', 'expiration', 'id', 'nom', 'statut', 'testId'])
  assert.match(i.cle, KEY)
  assert.equal(i.email, 'sara@mail.com') // normalisé en minuscules
  assert.equal(i.statut, 'Envoyée')
  assert.equal(i.testId, pubA)
  assert.equal(i.expiration, iso(7))
  assert.match(i.createdAt, /^\d{4}-\d{2}-\d{2}$/)
})

test('POST /invitations (import CSV) : 3 lignes, clés uniques, même ordre après rechargement', async () => {
  const list = ['Amine', 'Lina', 'Youssef'].map((nom, n) => inv({ nom, email: `${nom.toLowerCase()}@mail.com`, expiration: iso(n + 2) }))
  const r = await create(A, list)
  assert.equal(r.status, 201)
  assert.deepEqual(r.body.map((x) => x.nom), ['Amine', 'Lina', 'Youssef'])
  assert.equal(new Set(r.body.map((x) => x.cle)).size, 3)
  const listed = (await a().get('/invitations')).body.slice(0, 3)
  assert.deepEqual(listed.map((x) => x.id), r.body.map((x) => x.id))
})

test('Validation : messages identiques à ceux du formulaire React', async () => {
  const cases = [
    [inv({ nom: '  ' }), 'Le nom du candidat est obligatoire.'],
    [{ ...inv(), nom: undefined }, 'Le nom du candidat est obligatoire.'],
    [inv({ email: '' }), 'L’adresse email est obligatoire.'],
    [inv({ email: 'pas-un-email' }), 'Saisissez une adresse email valide.'],
    [inv({ email: 'a@b' }), 'Saisissez une adresse email valide.'],
    [inv({ testId: 'abc' }), 'Sélectionnez un test publié.'],
    [{ ...inv(), testId: undefined }, 'Sélectionnez un test publié.'],
    [inv({ expiration: iso(-1) }), 'La date d’expiration ne peut pas être dans le passé.'],
    [inv({ expiration: '2026-02-30' }), 'La date d’expiration est invalide (format AAAA-MM-JJ).'],
    [inv({ expiration: '14/11/2026' }), 'La date d’expiration est invalide (format AAAA-MM-JJ).'],
    [inv({ expiration: iso(400) }), 'L’expiration ne peut pas dépasser 365 jours.'],
  ]
  for (const [item, message] of cases) {
    const r = await create(A, [item])
    assert.equal(r.status, 400, JSON.stringify(item))
    assert.equal(r.body.message, message)
  }
  assert.equal((await a().post('/invitations', {})).status, 400)
  assert.equal((await a().post('/invitations', { invitations: [] })).body.message, 'Aucune invitation à créer.')
  assert.equal((await a().post('/invitations', { invitations: 'x' })).status, 400)
  const big = await create(A, Array.from({ length: 501 }, () => inv()))
  assert.equal(big.status, 400)
})

test('Test non publié, inconnu ou d’une autre entreprise -> 400 « Sélectionnez un test publié. »', async () => {
  for (const testId of [draftA, UNKNOWN, pubB]) {
    const r = await create(A, [inv({ testId })])
    assert.equal(r.status, 400, testId)
    assert.equal(r.body.message, 'Sélectionnez un test publié.')
  }
})

test('Lot atomique : une ligne invalide -> rien n’est créé, message avec le n° de ligne', async () => {
  const before = (await a().get('/invitations')).body.length
  const r = await create(A, [inv({ nom: 'OK 1' }), inv({ nom: 'OK 2', email: 'ok2@mail.com' }), inv({ email: 'cassé' })])
  assert.equal(r.status, 400)
  assert.equal(r.body.message, 'Invitation n°3 : Saisissez une adresse email valide.')
  assert.equal(r.body.errors[0].champ, 'invitations.2.email')
  // 2 lignes valides + 1 test non publié -> rien non plus
  const r2 = await create(A, [inv({ email: 'x1@mail.com' }), inv({ email: 'x2@mail.com', testId: draftA })])
  assert.equal(r2.status, 400)
  assert.equal((await a().get('/invitations')).body.length, before)
})

test('Pas de « mass assignment » : cle, statut, entreprise_id fournis par le client sont ignorés', async () => {
  const r = await create(A, [{ ...inv({ email: 'mass@mail.com' }), cle: 'PSY-HACK-HACK', statut: 'Acceptée', entreprise_id: B.id, id: UNKNOWN }])
  assert.equal(r.status, 201)
  assert.notEqual(r.body[0].cle, 'PSY-HACK-HACK')
  assert.equal(r.body[0].statut, 'Envoyée')
  assert.equal((await b().get('/invitations')).body.length, 0)
})

test('GET /invitations : « Expirée » déduite de la date, « Acceptée » conservée', async () => {
  const mk = (nom, statut, expiration, cle) =>
    ctx.pool.query(
      `INSERT INTO invitations (entreprise_id, test_id, nom, email, cle, expiration, statut) VALUES ($1,$2,$3,'x@x.com',$4,$5,$6) RETURNING id`,
      [A.id, pubA, nom, cle, expiration, statut],
    )
  const expired = (await mk('Vieille', 'Envoyée', iso(-3), 'PSY-OLD1-OLD1')).rows[0].id
  const pending = (await mk('Vieille attente', 'En attente', iso(-3), 'PSY-OLD2-OLD2')).rows[0].id
  const accepted = (await mk('Acceptée tardive', 'Acceptée', iso(-3), 'PSY-OLD3-OLD3')).rows[0].id
  const list = (await a().get('/invitations')).body
  assert.equal(list.find((x) => x.id === expired).statut, 'Expirée')
  assert.equal(list.find((x) => x.id === pending).statut, 'Expirée')
  assert.equal(list.find((x) => x.id === accepted).statut, 'Acceptée')
  // aujourd'hui = encore valable
  const today = (await mk('Dernier jour', 'Envoyée', iso(0), 'PSY-TODY-TODY')).rows[0].id
  assert.equal((await a().get('/invitations')).body.find((x) => x.id === today).statut, 'Envoyée')
})

test('PATCH /invitations/:id : renvoi, refus si acceptée (409) ou expirée (400)', async () => {
  const created = (await create(A, [inv({ email: 'renvoi@mail.com' })])).body[0]
  await ctx.pool.query(`UPDATE invitations SET statut = 'En attente' WHERE id = $1`, [created.id])
  const r = await a().patch(`/invitations/${created.id}`, { statut: 'Envoyée' })
  assert.equal(r.status, 200)
  assert.equal(r.body.statut, 'Envoyée')
  assert.equal(r.body.cle, created.cle)

  // mass assignment sur PATCH : seuls statut compte
  const r2 = await a().patch(`/invitations/${created.id}`, { statut: 'En attente', cle: 'PSY-ZZZZ-ZZZZ', nom: 'Piraté', testId: pubB })
  assert.equal(r2.status, 200)
  assert.equal(r2.body.cle, created.cle)
  assert.equal(r2.body.nom, created.nom)
  assert.equal(r2.body.testId, pubA)

  assert.equal((await a().patch(`/invitations/${created.id}`, { statut: 'Acceptée' })).status, 400)
  assert.equal((await a().patch(`/invitations/${created.id}`, { statut: 'Expirée' })).status, 400)
  assert.equal((await a().patch(`/invitations/${created.id}`, {})).status, 400)

  await ctx.pool.query(`UPDATE invitations SET statut = 'Acceptée' WHERE id = $1`, [created.id])
  const acc = await a().patch(`/invitations/${created.id}`, { statut: 'Envoyée' })
  assert.equal(acc.status, 409)
  assert.equal(acc.body.message, 'Cette invitation a déjà été acceptée.')

  await ctx.pool.query(`UPDATE invitations SET statut = 'Envoyée', expiration = $2 WHERE id = $1`, [created.id, iso(-2)])
  const exp = await a().patch(`/invitations/${created.id}`, { statut: 'Envoyée' })
  assert.equal(exp.status, 400)
  assert.equal(exp.body.message, 'Invitation expirée : générez une nouvelle invitation pour ce candidat.')

  assert.equal((await a().patch(`/invitations/${UNKNOWN}`, { statut: 'Envoyée' })).status, 404)
  assert.equal((await a().patch('/invitations/pas-un-uuid', { statut: 'Envoyée' })).status, 404)
})

test('DELETE /invitations/:id : 204 puis 404 ; le résultat lié est conservé', async () => {
  const created = (await create(A, [inv({ email: 'suppr@mail.com' })])).body[0]
  const res = await ctx.pool.query(
    `INSERT INTO results (entreprise_id, test_id, invitation_id, candidat, email, score) VALUES ($1,$2,$3,'S','suppr@mail.com',80) RETURNING id`,
    [A.id, pubA, created.id],
  )
  assert.equal((await a().del(`/invitations/${created.id}`)).status, 204)
  assert.equal((await a().del(`/invitations/${created.id}`)).status, 404)
  assert.equal((await a().del('/invitations/1%20OR%201=1')).status, 404)
  const kept = await ctx.pool.query('SELECT invitation_id FROM results WHERE id = $1', [res.rows[0].id])
  assert.equal(kept.rowCount, 1)
  assert.equal(kept.rows[0].invitation_id, null)
})

test('Isolation : B ne voit, ne renvoie ni ne supprime les invitations de A', async () => {
  const mine = (await create(A, [inv({ email: 'prive@mail.com' })])).body[0]
  assert.equal((await b().get('/invitations')).body.some((x) => x.id === mine.id), false)
  assert.equal((await b().patch(`/invitations/${mine.id}`, { statut: 'Envoyée' })).status, 404)
  assert.equal((await b().del(`/invitations/${mine.id}`)).status, 404)
  assert.equal((await a().get('/invitations')).body.some((x) => x.id === mine.id), true)
  // B peut inviter sur son propre test publié
  const ok = await create(B, [inv({ testId: pubB })])
  assert.equal(ok.status, 201)
})

test('Supprimer un test supprime ses invitations (cascade, comme le Front)', async () => {
  const t = await publishedTest(A, 'Test à supprimer')
  const created = (await create(A, [inv({ testId: t, email: 'casc@mail.com' })])).body[0]
  assert.equal((await a().del(`/tests/${t}`)).status, 204)
  assert.equal((await a().get('/invitations')).body.some((x) => x.id === created.id), false)
})

test('Génération de clés : format valide et unicité (2000 tirages)', async () => {
  const { generateCandidateKey } = await import('../src/utils/keys.js')
  const keys = new Set()
  for (let n = 0; n < 2000; n += 1) {
    const k = generateCandidateKey()
    assert.match(k, KEY)
    keys.add(k)
  }
  assert.equal(keys.size, 2000)
})
