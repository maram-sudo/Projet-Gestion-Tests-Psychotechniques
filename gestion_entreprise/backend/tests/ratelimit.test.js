process.env.LOGIN_MAX_ATTEMPTS = '3'

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { boot } from './helpers.js'

let ctx
before(async () => { ctx = await boot() })
after(async () => { await ctx.close() })

test('rate limit : la 4e tentative de login est bloquée (429)', async () => {
  const statuses = []
  for (let i = 0; i < 4; i += 1) {
    statuses.push((await ctx.call('POST', '/auth/login', { body: { cle: 'MAUVAISE-CLE' } })).status)
  }
  assert.deepEqual(statuses, [401, 401, 401, 429])
  const r = await ctx.call('POST', '/auth/login', { body: { cle: ctx.cle } })
  assert.equal(r.status, 429)
  assert.equal(r.body.message, 'Trop de tentatives. Réessayez dans quelques minutes.')
})
