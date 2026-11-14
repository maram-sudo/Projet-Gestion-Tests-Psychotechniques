process.env.LOGIN_MAX_ATTEMPTS = '1000' // le test du rate-limit est dans un autre fichier

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import { boot } from './helpers.js'

let ctx
before(async () => { ctx = await boot() })
after(async () => { await ctx.close() })

test('GET /health répond ok', async () => {
  const r = await ctx.call('GET', '/health')
  assert.equal(r.status, 200)
  assert.equal(r.body.status, 'ok')
})

test('login : clé valide -> 200, token JWT et entreprise, sans fuite de hash', async () => {
  const r = await ctx.call('POST', '/auth/login', { body: { cle: ctx.cle } })
  assert.equal(r.status, 200)
  assert.ok(r.body.token.split('.').length === 3)
  assert.equal(r.body.entreprise.nom, 'Entreprise de test')
  assert.equal(r.body.entreprise.id, ctx.entrepriseId)
  assert.ok(!JSON.stringify(r.body).includes('hash'))
  const payload = jwt.decode(r.body.token)
  assert.equal(payload.sub, ctx.entrepriseId)
  assert.ok(payload.exp > payload.iat)
})

test('login : clé en minuscules et avec espaces acceptée (normalisation)', async () => {
  const r = await ctx.call('POST', '/auth/login', { body: { cle: `  ${ctx.cle.toLowerCase()} ` } })
  assert.equal(r.status, 200)
})

test('login : clé inconnue -> 401 avec message', async () => {
  const r = await ctx.call('POST', '/auth/login', { body: { cle: 'PSY-INCONNUE' } })
  assert.equal(r.status, 401)
  assert.equal(r.body.message, 'Clé entreprise invalide.')
})

test('login : validation -> 400', async () => {
  const cases = [
    [{}, 'La clé entreprise est requise.'],
    [{ cle: '' }, 'La clé entreprise est requise.'],
    [{ cle: 'abc' }, 'La clé entreprise doit contenir au moins 4 caractères.'],
    [{ cle: 12345 }, 'La clé entreprise doit être un texte.'],
    [{ cle: 'x'.repeat(65) }, 'La clé entreprise est trop longue.'],
  ]
  for (const [body, message] of cases) {
    const r = await ctx.call('POST', '/auth/login', { body })
    assert.equal(r.status, 400, JSON.stringify(body))
    assert.equal(r.body.message, message)
  }
})

test('login : JSON invalide -> 400', async () => {
  const r = await ctx.call('POST', '/auth/login', { raw: '{pas du json' })
  assert.equal(r.status, 400)
  assert.equal(r.body.message, 'Corps de requête JSON invalide.')
})

test('login : injection SQL dans la clé -> simple 401, pas d’erreur serveur', async () => {
  const r = await ctx.call('POST', '/auth/login', { body: { cle: "' OR '1'='1' --" } })
  assert.equal(r.status, 401)
})

test('login : compte désactivé -> 403', async () => {
  await ctx.pool.query('UPDATE entreprises SET actif = FALSE WHERE id = $1', [ctx.entrepriseId])
  const r = await ctx.call('POST', '/auth/login', { body: { cle: ctx.cle } })
  assert.equal(r.status, 403)
  await ctx.pool.query('UPDATE entreprises SET actif = TRUE WHERE id = $1', [ctx.entrepriseId])
})

test('/auth/me : sans token, token bidon, mauvaise signature, expiré -> 401', async () => {
  assert.equal((await ctx.call('GET', '/auth/me')).status, 401)
  assert.equal((await ctx.call('GET', '/auth/me', { token: 'abc.def.ghi' })).status, 401)

  const forged = jwt.sign({}, 'autre-secret-pirate-0123456789-0123456789', { subject: ctx.entrepriseId })
  assert.equal((await ctx.call('GET', '/auth/me', { token: forged })).status, 401)

  const expired = jwt.sign({}, process.env.JWT_SECRET, { subject: ctx.entrepriseId, expiresIn: -10 })
  const r = await ctx.call('GET', '/auth/me', { token: expired })
  assert.equal(r.status, 401)
  assert.equal(r.body.message, 'Session expirée ou invalide. Reconnectez-vous.')

  // alg=none refusé
  const none = Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url') + '.' +
    Buffer.from(JSON.stringify({ sub: ctx.entrepriseId })).toString('base64url') + '.'
  assert.equal((await ctx.call('GET', '/auth/me', { token: none })).status, 401)
})

test('/auth/me : token valide -> 200 ; compte désactivé ensuite -> 401 (révocation)', async () => {
  const login = await ctx.call('POST', '/auth/login', { body: { cle: ctx.cle } })
  const ok = await ctx.call('GET', '/auth/me', { token: login.body.token })
  assert.equal(ok.status, 200)
  assert.equal(ok.body.entreprise.id, ctx.entrepriseId)

  await ctx.pool.query('UPDATE entreprises SET actif = FALSE WHERE id = $1', [ctx.entrepriseId])
  assert.equal((await ctx.call('GET', '/auth/me', { token: login.body.token })).status, 401)
  await ctx.pool.query('UPDATE entreprises SET actif = TRUE WHERE id = $1', [ctx.entrepriseId])
})

test('CORS : origine React autorisée, origine inconnue refusée', async () => {
  const good = await ctx.call('GET', '/health', { headers: { Origin: 'http://localhost:5173' } })
  assert.equal(good.headers.get('access-control-allow-origin'), 'http://localhost:5173')
  const bad = await ctx.call('GET', '/health', { headers: { Origin: 'http://evil.example' } })
  assert.equal(bad.headers.get('access-control-allow-origin'), null)
})

test('sécurité : en-têtes helmet présents, x-powered-by absent, 404 JSON', async () => {
  const r = await ctx.call('GET', '/health')
  assert.equal(r.headers.get('x-powered-by'), null)
  assert.ok(r.headers.get('x-content-type-options'))
  const nf = await ctx.call('GET', '/nimporte')
  assert.equal(nf.status, 404)
  assert.equal(nf.body.message, 'Route introuvable.')
})
