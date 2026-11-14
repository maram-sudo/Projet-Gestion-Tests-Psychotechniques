import { HttpError } from './http.js'

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export const TEST_CATEGORIES = [
  'Personnalité',
  'Aptitudes cognitives',
  'Comportemental',
  'Émotionnel',
  'Autre',
]

export const TEST_STATUTS = ['publié', 'brouillon']
export const INVITATION_STATUTS = ['Acceptée', 'Envoyée', 'En attente', 'Expirée']

export function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

export function addDaysISO(days) {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function requireString(value, field, { min = 1, max = 500 } = {}) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new HttpError(400, `${field} est obligatoire.`)
  }
  const text = value.trim()
  if (text.length < min) {
    throw new HttpError(400, `${field} doit contenir au moins ${min} caractères.`)
  }
  if (text.length > max) {
    throw new HttpError(400, `${field} ne doit pas dépasser ${max} caractères.`)
  }
  return text
}

export function optionalString(value, field, max = 2000) {
  if (value === undefined || value === null || value === '') return ''
  if (typeof value !== 'string') {
    throw new HttpError(400, `${field} doit être un texte valide.`)
  }
  const text = value.trim()
  if (text.length > max) {
    throw new HttpError(400, `${field} ne doit pas dépasser ${max} caractères.`)
  }
  return text
}

export function requireInt(value, field, min, max) {
  const number =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^-?\d+$/.test(value.trim())
        ? Number(value)
        : Number.NaN

  if (!Number.isInteger(number)) {
    throw new HttpError(400, `${field} doit être un nombre entier.`)
  }
  if (number < min || number > max) {
    throw new HttpError(
      400,
      `${field} doit être compris entre ${min} et ${max}.`,
    )
  }
  return number
}

export function requireBoolean(value, field, fallback) {
  if (value === undefined) return fallback
  if (typeof value !== 'boolean') {
    throw new HttpError(400, `${field} doit être vrai ou faux.`)
  }
  return value
}

export function requireEnum(value, field, allowed) {
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw new HttpError(
      400,
      `${field} doit être l’une des valeurs suivantes : ${allowed.join(', ')}.`,
    )
  }
  return value
}

export function requireUuid(value, field) {
  if (typeof value !== 'string' || !UUID_RE.test(value)) {
    throw new HttpError(400, `${field} est invalide.`)
  }
  return value
}

export function requireUuidList(value, field, { min = 1, max = 100 } = {}) {
  if (!Array.isArray(value) || value.length < min) {
    throw new HttpError(400, `${field} doit contenir au moins ${min} élément(s).`)
  }
  if (value.length > max) {
    throw new HttpError(400, `${field} ne doit pas dépasser ${max} élément(s).`)
  }
  return [...new Set(value.map((item) => requireUuid(item, field)))]
}

export function requireEmail(value, field = 'L’adresse email') {
  const email = requireString(value, field, { max: 200 }).toLowerCase()
  if (!EMAIL_RE.test(email)) {
    throw new HttpError(400, `${field} est invalide.`)
  }
  return email
}

export function requireDate(value, field, { minToday = false } = {}) {
  if (
    typeof value !== 'string' ||
    !DATE_RE.test(value) ||
    Number.isNaN(new Date(`${value}T00:00:00Z`).getTime())
  ) {
    throw new HttpError(400, `${field} doit être au format AAAA-MM-JJ.`)
  }
  if (minToday && value < todayISO()) {
    throw new HttpError(400, `${field} doit être une date future.`)
  }
  return value
}

export function validateCleEntreprise(value) {
  const cle = requireString(value, 'La clé entreprise', { min: 4, max: 64 })
  return cle.toUpperCase()
}

export function validateTestPayload(body) {
  return {
    titre: requireString(body?.titre, 'Le titre', { max: 160 }),
    description: optionalString(body?.description, 'La description', 2000),
    duree: requireInt(body?.duree, 'La durée', 1, 600),
    categorie: requireEnum(body?.categorie, 'La catégorie', TEST_CATEGORIES),
    scoreMinimum: requireInt(
      body?.scoreMinimum,
      'Le score minimum',
      0,
      100,
    ),
    voirScore: requireBoolean(body?.voirScore, 'L’option « voir le score »', true),
  }
}

export function validateTestStatut(value) {
  return requireEnum(value, 'Le statut', TEST_STATUTS)
}

export function validateQuestionPayload(body) {
  if (!Array.isArray(body?.options)) {
    throw new HttpError(400, 'Les options de réponse sont obligatoires.')
  }
  if (body.options.length < 2 || body.options.length > 8) {
    throw new HttpError(
      400,
      'Une question doit contenir entre 2 et 8 options de réponse.',
    )
  }
  const options = body.options.map((option) =>
    requireString(option, 'Chaque option', { max: 300 }),
  )
  const correctIndex = requireInt(
    body?.correctIndex,
    'La réponse correcte',
    0,
    options.length - 1,
  )
  const points = requireInt(body?.points, 'Le nombre de points', 1, 20)
  return {
    enonce: requireString(body?.enonce, 'L’énoncé', { max: 2000 }),
    options,
    correctIndex,
    points,
  }
}

export function validateInvitationsPayload(body) {
  const rawList = Array.isArray(body)
    ? body
    : Array.isArray(body?.invitations)
      ? body.invitations
      : body && typeof body === 'object'
        ? [body]
        : null

  if (!rawList) {
    throw new HttpError(
      400,
      'Le corps de la requête doit contenir au moins une invitation.',
    )
  }
  if (rawList.length === 0) {
    throw new HttpError(400, 'Aucune invitation à générer.')
  }
  if (rawList.length > 500) {
    throw new HttpError(
      400,
      'Un import est limité à 500 invitations par requête.',
    )
  }

  return rawList.map((item, index) => {
    try {
      const expiration =
        item?.expiration === undefined ||
        item?.expiration === null ||
        item?.expiration === ''
          ? addDaysISO(7)
          : requireDate(item.expiration, 'La date d’expiration', {
              minToday: true,
            })
      return {
        nom: requireString(item?.nom, 'Le nom du candidat', { max: 160 }),
        email: requireEmail(item?.email),
        testId: requireUuid(item?.testId, 'Le test'),
        expiration,
      }
    } catch (error) {
      if (error instanceof HttpError) {
        throw new HttpError(400, `Invitation ${index + 1} : ${error.message}`)
      }
      throw error
    }
  })
}

export function validateInvitationStatut(value) {
  return requireEnum(value, 'Le statut', INVITATION_STATUTS)
}
