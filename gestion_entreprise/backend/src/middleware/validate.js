import { AppError } from '../utils/appError.js'

// validate(schemaZod) : valide req.body et le remplace par la version nettoyée.
export const validate = (schema, formatIssue) => (req, _res, next) => {
  const result = schema.safeParse(req.body ?? {})
  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      champ: issue.path.join('.'),
      message: formatIssue ? formatIssue(issue, req.body) : issue.message,
    }))
    return next(new AppError(400, errors[0].message, { errors }))
  }
  req.body = result.data
  next()
}
