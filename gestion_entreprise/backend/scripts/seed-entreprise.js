// Crée (ou met à jour) l'entreprise de démonstration : clé PSY-2026 (affichée sur l'écran de login).
import bcrypt from 'bcrypt'
import { env } from '../src/config/env.js'
import { pool } from '../src/config/db.js'
import { lookupHash, normalizeKey } from '../src/utils/keys.js'

const nom = process.env.ENTREPRISE_NOM || 'Entreprise (RH)'
const cle = normalizeKey(process.env.ENTREPRISE_CLE || 'PSY-2026')

if (env.isProd && cle === 'PSY-2026') {
  console.error('✗ Refus : la clé de démonstration PSY-2026 est interdite en production.')
  process.exit(1)
}

const hash = await bcrypt.hash(cle, env.bcryptRounds)
const { rows } = await pool.query(
  `INSERT INTO entreprises (nom, cle_lookup, cle_hash)
   VALUES ($1, $2, $3)
   ON CONFLICT (cle_lookup) DO UPDATE SET nom = EXCLUDED.nom, actif = TRUE
   RETURNING id`,
  [nom, lookupHash(cle), hash],
)
console.log(`✓ Entreprise « ${nom} » prête (id ${rows[0].id}) — clé : ${cle}`)
await pool.end()
