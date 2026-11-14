import { env } from './config/env.js'
import { pool } from './config/db.js'
import { createApp } from './app.js'

try {
  await pool.query('SELECT 1')
  console.log('✓ PostgreSQL connecté')
} catch (error) {
  console.error('✗ Connexion PostgreSQL impossible :', error.message)
  console.error('  Vérifiez DATABASE_URL (port 5434 ?) et que le service est démarré.')
  process.exit(1)
}

createApp().listen(env.port, () => {
  console.log(`✓ API PsyTech Pro sur http://localhost:${env.port}/api`)
})
