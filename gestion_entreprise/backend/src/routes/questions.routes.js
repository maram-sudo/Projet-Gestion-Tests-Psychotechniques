import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { uuidParams } from '../middleware/uuidParams.js'
import * as c from '../controllers/questions.controller.js'

const router = Router()
router.use(requireAuth)

router.get('/', c.list)
router.post('/', validate(c.questionSchema), c.create)
router.put('/:id', uuidParams('id'), validate(c.questionSchema), c.update)
router.delete('/:id', uuidParams('id'), c.remove)

export default router
