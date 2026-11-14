import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { pool } from '../src/config/db.js'

const file = fileURLToPath(new URL('../db/schema.sql', import.meta.url))
await pool.query(fs.readFileSync(file, 'utf8'))
console.log('✓ Schéma appliqué')
await pool.end()
