export class HttpError extends Error {
  constructor(status, message, details) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.details = details
  }
}

export function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next)
  }
}

export function notFoundError(message = 'Ressource introuvable.') {
  return new HttpError(404, message)
}

export function badRequestError(message) {
  return new HttpError(400, message)
}
