import { z } from 'zod'
import { AppError } from '../utils/appError.js'
import { addDaysISO, isRealDate, todayISO } from '../utils/dates.js'
import * as invitations from '../services/invitations.service.js'

const MSG_EMAIL = 'Saisissez une adresse email valide.'
const MAX_BATCH = 500
const MAX_DAYS = 365

const item = z.object({
  nom: z
    .string({ required_error: 'Le nom du candidat est obligatoire.', invalid_type_error: 'Le nom du candidat est obligatoire.' })
    .trim()
    .min(1, 'Le nom du candidat est obligatoire.')
    .max(200, 'Le nom du candidat est trop long (200 caractères maximum).'),
  email: z
    .string({ required_error: 'L’adresse email est obligatoire.', invalid_type_error: MSG_EMAIL })
    .trim()
    .toLowerCase()
    .min(1, 'L’adresse email est obligatoire.')
    .max(254, MSG_EMAIL)
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, MSG_EMAIL), // même règle que isEmail() du Front
  testId: z
    .string({ required_error: 'Sélectionnez un test publié.', invalid_type_error: 'Sélectionnez un test publié.' })
    .uuid('Sélectionnez un test publié.'),
  expiration: z
    .string({ required_error: 'La date d’expiration est obligatoire.', invalid_type_error: 'La date d’expiration est invalide.' })
    .refine(isRealDate, 'La date d’expiration est invalide (format AAAA-MM-JJ).')
    .refine((d) => d >= todayISO(), 'La date d’expiration ne peut pas être dans le passé.')
    .refine((d) => d <= addDaysISO(todayISO(), MAX_DAYS), `L’expiration ne peut pas dépasser ${MAX_DAYS} jours.`),
})

export const createSchema = z.object({
  invitations: z
    .array(item, { required_error: 'Aucune invitation à créer.', invalid_type_error: 'invitations doit être une liste.' })
    .min(1, 'Aucune invitation à créer.')
    .max(MAX_BATCH, `Trop d’invitations à la fois (${MAX_BATCH} maximum).`),
})

// « Invitation n°3 : … » seulement quand il y en a plusieurs (import CSV).
export const formatIssue = (issue, body) => {
  const [root, index] = issue.path
  if (root === 'invitations' && typeof index === 'number' && body.invitations.length > 1) {
    return `Invitation n°${index + 1} : ${issue.message}`
  }
  return issue.message
}

// L'entreprise ne peut que (re)marquer l'envoi. « Acceptée » appartient au candidat, « Expirée » au calendrier.
export const statusSchema = z.object({
  statut: z.enum(['Envoyée', 'En attente'], {
    errorMap: () => ({ message: 'Statut invalide (Envoyée ou En attente).' }),
  }),
})

export async function list(req, res) {
  res.json(await invitations.listInvitations(req.entreprise.id))
}

export async function create(req, res) {
  const result = await invitations.createInvitations(req.entreprise.id, req.body.invitations)
  if (result.invalidTest) throw new AppError(400, 'Sélectionnez un test publié.')
  res.status(201).json(result.created)
}

export async function changeStatus(req, res) {
  const { entreprise, params, body } = req
  const current = await invitations.getInvitation(entreprise.id, params.id)
  if (!current) throw new AppError(404, 'Invitation introuvable.')
  if (current.statut === 'Acceptée') throw new AppError(409, 'Cette invitation a déjà été acceptée.')
  if (current.statut === 'Expirée') {
    throw new AppError(400, 'Invitation expirée : générez une nouvelle invitation pour ce candidat.')
  }
  res.json(await invitations.setStatus(entreprise.id, params.id, body.statut))
}

export async function remove(req, res) {
  if (!(await invitations.deleteInvitation(req.entreprise.id, req.params.id))) {
    throw new AppError(404, 'Invitation introuvable.')
  }
  res.status(204).end()
}
