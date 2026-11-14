import pg from 'pg'
import { config } from '../config.js'

// Les colonnes DATE sont renvoyées telles quelles (YYYY-MM-DD), sans décalage horaire.
pg.types.setTypeParser(1082, (value) => value)

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30000,
})

pool.on('error', (error) => {
  console.error('Erreur inattendue du pool PostgreSQL :', error)
})

export async function withTransaction(callback) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await callback(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
