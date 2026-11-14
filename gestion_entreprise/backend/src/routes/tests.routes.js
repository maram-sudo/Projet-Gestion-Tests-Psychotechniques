import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { uuidParams } from '../middleware/uuidParams.js'
import * as c from '../controllers/tests.controller.js'

const router = Router()
router.use(requireAuth)

router.get('/', c.list)
router.post('/', validate(c.createTestSchema), c.create)
router.put('/:id', uuidParams('id'), validate(c.updateTestSchema), c.update)
router.delete('/:id', uuidParams('id'), c.remove)
router.post('/:id/duplicate', uuidParams('id'), c.duplicate)
router.patch('/:id/statut', uuidParams('id'), validate(c.statusSchema), c.changeStatus)

router.post('/:id/questions', uuidParams('id'), validate(c.addQuestionsSchema), c.addQuestions)
router.delete('/:id/questions/:questionId', uuidParams('id', 'questionId'), c.removeQuestion)
router.patch(
  '/:id/questions/:questionId/move',
  uuidParams('id', 'questionId'),
  validate(c.moveSchema),
  c.moveQuestion,
)

export default router
