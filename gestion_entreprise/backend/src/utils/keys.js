import crypto from 'node:crypto'
import { env } from '../config/env.js'

// Le Front envoie la clé en majuscules : on normalise de la même façon.
export const normalizeKey = (cle) => String(cle).trim().toUpperCase()

// Empreinte déterministe (HMAC + pepper) pour retrouver l'entreprise en O(1).
export const lookupHash = (cle) =>
  crypto.createHmac('sha256', env.keyPepper).update(normalizeKey(cle)).digest('hex')

// Clé candidat « PSY-XXXX-XXXX » (même format que le Front), alphabet sans caractères ambigus (0/O, 1/I).
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const block = () => Array.from({ length: 4 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('')
export const generateCandidateKey = () => `PSY-${block()}-${block()}`
