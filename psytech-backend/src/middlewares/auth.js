const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new AppError(401, 'Authentification requise.');

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new AppError(401, 'Token invalide ou expiré.');
  }
  if (payload.role !== 'super_admin') throw new AppError(403, 'Accès réservé au Super Administrateur.');
  req.user = { id: payload.sub, role: payload.role };
  next();
}

module.exports = { requireAuth };
