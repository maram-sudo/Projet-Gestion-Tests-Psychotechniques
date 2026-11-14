import bcrypt from 'bcrypt'
import crypto from 'node:crypto'

// Démarre l'API sur un port libre et crée une entreprise de test isolée.
export async function boot() {
  const { createApp } = await import('../src/app.js')
  const { pool } = await import('../src/config/db.js')
  const { lookupHash } = await import('../src/utils/keys.js')

  const server = createApp().listen(0)
  const base = `http://127.0.0.1:${server.address().port}/api`

  const cle = `TEST-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
  const { rows } = await pool.query(
    'INSERT INTO entreprises (nom, cle_lookup, cle_hash) VALUES ($1,$2,$3) RETURNING id',
    ['Entreprise de test', lookupHash(cle), await bcrypt.hash(cle, 4)],
  )
  const entrepriseId = rows[0].id

  const call = async (method, path, { body, token, headers = {}, raw } = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: {
        ...(body !== undefined || raw !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: raw !== undefined ? raw : body !== undefined ? JSON.stringify(body) : undefined,
    })
    const text = await res.text()
    let json = null
    try { json = JSON.parse(text) } catch { /* pas du JSON */ }
    return { status: res.status, body: json, headers: res.headers }
  }

  const extraIds = []
  const close = async () => {
    await pool.query('DELETE FROM entreprises WHERE id = ANY($1::uuid[])', [[entrepriseId, ...extraIds]])
    await new Promise((resolve) => server.close(resolve))
    await pool.end()
  }

  const login = await call('POST', '/auth/login', { body: { cle } })
  return { call, cle, entrepriseId, pool, close, extraIds, token: login.body.token }
}

// Crée une entreprise supplémentaire (test d'isolation) et renvoie son token.
export async function addEntreprise(ctx, nom = 'Entreprise B') {
  const { lookupHash } = await import('../src/utils/keys.js')
  const cle = `TEST-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
  const { rows } = await ctx.pool.query(
    'INSERT INTO entreprises (nom, cle_lookup, cle_hash) VALUES ($1,$2,$3) RETURNING id',
    [nom, lookupHash(cle), await bcrypt.hash(cle, 4)],
  )
  ctx.extraIds.push(rows[0].id)
  const login = await ctx.call('POST', '/auth/login', { body: { cle } })
  return { id: rows[0].id, token: login.body.token }
}
