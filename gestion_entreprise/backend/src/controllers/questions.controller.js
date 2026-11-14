import { z } from 'zod'
import { AppError } from '../utils/appError.js'
import * as questions from '../services/questions.service.js'

const MSG_OPTIONS = 'Complétez toutes les options de réponse.'
const MSG_POINTS = 'Le nombre de points doit être supérieur à 0.'

export const questionSchema = z
  .object({
    enonce: z
      .string({ required_error: 'L’énoncé de la question est obligatoire.', invalid_type_error: 'L’énoncé de la question est obligatoire.' })
      .trim()
      .min(1, 'L’énoncé de la question est obligatoire.')
      .max(2000, 'L’énoncé est trop long (2000 caractères maximum).'),
    options: z
      .array(
        z.string({ invalid_type_error: MSG_OPTIONS }).trim().min(1, MSG_OPTIONS).max(500, 'Une option est trop longue (500 caractères maximum).'),
        { required_error: 'Les options de réponse sont obligatoires.', invalid_type_error: 'Les options doivent être une liste.' },
      )
      .min(2, 'Une question doit avoir au moins 2 options.')
      .max(8, 'Une question ne peut pas avoir plus de 8 options.'),
    correctIndex: z
      .number({ required_error: 'Indiquez la bonne réponse.', invalid_type_error: 'Indiquez la bonne réponse.' })
      .int('Indiquez la bonne réponse.')
      .min(0, 'Indiquez la bonne réponse.'),
    points: z
      .number({ required_error: MSG_POINTS, invalid_type_error: MSG_POINTS })
      .int(MSG_POINTS)
      .min(1, MSG_POINTS)
      .max(20, 'Le nombre de points ne peut pas dépasser 20.'),
  })
  .refine((q) => q.correctIndex < q.options.length, {
    path: ['correctIndex'],
    message: 'La bonne réponse doit correspondre à une option.',
  })

// Question de la banque centrale : visible/utilisable, jamais modifiable par l'entreprise.
async function refuse(entrepriseId, id) {
  const visible = await questions.getVisibleQuestion(entrepriseId, id)
  if (visible?.isGlobal) {
    throw new AppError(403, 'Cette question appartient à la banque du Super Administrateur : lecture seule.')
  }
  throw new AppError(404, 'Question introuvable.')
}

export async function list(req, res) {
  res.json(await questions.listQuestions(req.entreprise.id))
}

export async function create(req, res) {
  res.status(201).json(await questions.createQuestion(req.entreprise.id, req.body))
}

export async function update(req, res) {
  const question = await questions.updateQuestion(req.entreprise.id, req.params.id, req.body)
  if (!question) await refuse(req.entreprise.id, req.params.id)
  res.json(question)
}

export async function remove(req, res) {
  if (!(await questions.deleteQuestion(req.entreprise.id, req.params.id))) {
    await refuse(req.entreprise.id, req.params.id)
  }
  res.status(204).end()
}
