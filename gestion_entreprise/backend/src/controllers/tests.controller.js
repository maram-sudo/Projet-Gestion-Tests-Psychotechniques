import { z } from 'zod'
import { AppError } from '../utils/appError.js'
import * as tests from '../services/tests.service.js'

export const CATEGORIES = ['Personnalité', 'Aptitudes cognitives', 'Comportemental', 'Émotionnel', 'Autre']

const MSG_TITRE = 'Le titre du test est obligatoire.'
const MSG_DUREE = 'Indiquez une durée valide en minutes.'
const MSG_SCORE = 'Le score doit être compris entre 0 et 100.'

export const createTestSchema = z.object({
  titre: z
    .string({ required_error: MSG_TITRE, invalid_type_error: MSG_TITRE })
    .trim()
    .min(1, MSG_TITRE)
    .max(200, 'Le titre est trop long (200 caractères maximum).'),
  description: z
    .string({ invalid_type_error: 'La description doit être un texte.' })
    .trim()
    .max(2000, 'La description est trop longue (2000 caractères maximum).')
    .default(''),
  duree: z
    .number({ required_error: MSG_DUREE, invalid_type_error: MSG_DUREE })
    .int(MSG_DUREE)
    .min(1, MSG_DUREE)
    .max(1440, 'La durée ne peut pas dépasser 1440 minutes.'),
  categorie: z.enum(CATEGORIES, { errorMap: () => ({ message: 'Catégorie invalide.' }) }).default('Personnalité'),
  scoreMinimum: z
    .number({ required_error: MSG_SCORE, invalid_type_error: MSG_SCORE })
    .int(MSG_SCORE)
    .min(0, MSG_SCORE)
    .max(100, MSG_SCORE),
  voirScore: z.boolean({ invalid_type_error: 'voirScore doit être vrai ou faux.' }).default(true),
})
// Les champs inconnus (statut, entrepriseId…) sont ignorés : pas de « mass assignment ».
export const updateTestSchema = createTestSchema.partial()

export const statusSchema = z.object({
  statut: z.enum(['publié', 'brouillon'], {
    errorMap: () => ({ message: 'Statut invalide (publié ou brouillon).' }),
  }),
})

export const addQuestionsSchema = z.object({
  questionIds: z
    .array(z.string().uuid('Identifiant de question invalide.'), {
      required_error: 'Sélectionnez au moins une question.',
      invalid_type_error: 'questionIds doit être une liste.',
    })
    .min(1, 'Sélectionnez au moins une question.')
    .max(200, 'Trop de questions à la fois (200 maximum).'),
})

export const moveSchema = z.object({
  direction: z.union([z.literal(-1), z.literal(1)], {
    errorMap: () => ({ message: 'direction doit valoir -1 (monter) ou 1 (descendre).' }),
  }),
})

const notFound = () => new AppError(404, 'Test introuvable.')

export async function list(req, res) {
  res.json(await tests.listTests(req.entreprise.id))
}

export async function create(req, res) {
  res.status(201).json(await tests.createTest(req.entreprise.id, req.body))
}

export async function update(req, res) {
  const test = await tests.updateTest(req.entreprise.id, req.params.id, req.body)
  if (!test) throw notFound()
  res.json(test)
}

export async function remove(req, res) {
  if (!(await tests.deleteTest(req.entreprise.id, req.params.id))) throw notFound()
  res.status(204).end()
}

export async function duplicate(req, res) {
  const copy = await tests.duplicateTest(req.entreprise.id, req.params.id)
  if (!copy) throw notFound()
  res.status(201).json(copy)
}

export async function changeStatus(req, res) {
  const { entreprise } = req
  const current = await tests.getTest(entreprise.id, req.params.id)
  if (!current) throw notFound()
  if (req.body.statut === 'publié' && current.questionIds.length === 0) {
    throw new AppError(400, 'Ajoutez au moins une question à ce test avant de le publier.')
  }
  res.json(await tests.setStatus(entreprise.id, req.params.id, req.body.statut))
}

export async function addQuestions(req, res) {
  const result = await tests.addQuestions(req.entreprise.id, req.params.id, req.body.questionIds)
  if (!result) throw notFound()
  if (result.missing) throw new AppError(400, 'Une ou plusieurs questions sont introuvables.')
  res.json(result.test)
}

function handleAssociation(result) {
  if (result.notFound === 'test') throw notFound()
  if (result.notFound) throw new AppError(404, 'Cette question n’est pas associée à ce test.')
  return result.test
}

export async function removeQuestion(req, res) {
  const { entreprise, params } = req
  res.json(handleAssociation(await tests.removeQuestion(entreprise.id, params.id, params.questionId)))
}

export async function moveQuestion(req, res) {
  const { entreprise, params, body } = req
  res.json(
    handleAssociation(await tests.moveQuestion(entreprise.id, params.id, params.questionId, body.direction)),
  )
}
