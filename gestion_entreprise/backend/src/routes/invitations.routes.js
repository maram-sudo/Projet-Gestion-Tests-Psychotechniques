import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { uuidParams } from '../middleware/uuidParams.js'
import * as c from '../controllers/invitations.controller.js'

const router = Router()
router.use(requireAuth)

router.get('/', c.list)
router.post('/', validate(c.createSchema, c.formatIssue), c.create)
router.patch('/:id', uuidParams('id'), validate(c.statusSchema), c.changeStatus)
router.delete('/:id', uuidParams('id'), c.remove)

export default router
