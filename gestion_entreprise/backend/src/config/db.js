import pg from 'pg'
import { env } from './env.js'

// DATE (oid 1082) -> chaîne 'YYYY-MM-DD' (format attendu par le Front, comme seed.js)
pg.types.setTypeParser(1082, (value) => value)
// bigint (COUNT, SUM) -> nombre
pg.types.setTypeParser(20, (value) => Number(value))

// Fuseau de l'application : les dates « YYYY-MM-DD » (createdAt…) suivent le jour local.
const TZ = env.timezone
if (!/^[A-Za-z_\/+-]+$/.test(TZ)) throw new Error('APP_TIMEZONE invalide')

export const pool = new pg.Pool({
  connectionString: env.databaseUrl,
  max: 10,
  options: `-c timezone=${TZ}`, // fuseau de session : évite toute requête SET à la connexion
})

pool.on('error', (error) => {
  console.error('Erreur inattendue du pool PostgreSQL :', error.message)
})

export const query = (text, params) => pool.query(text, params)

// Exécute fn(client) dans une transaction (COMMIT, ou ROLLBACK si erreur).
export async function withTransaction(fn) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally {
    client.release()
  }
}
