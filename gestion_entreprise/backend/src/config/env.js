import 'dotenv/config'

const required = ['DATABASE_URL', 'JWT_SECRET', 'KEY_PEPPER']
const missing = required.filter((name) => !process.env[name])
if (missing.length) {
  console.error(`✗ Variables manquantes dans .env : ${missing.join(', ')}`)
  process.exit(1)
}
if (process.env.JWT_SECRET.length < 32 || process.env.KEY_PEPPER.length < 16) {
  console.error('✗ JWT_SECRET (≥ 32 car.) et KEY_PEPPER (≥ 16 car.) sont trop courts.')
  process.exit(1)
}

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  keyPepper: process.env.KEY_PEPPER,
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 12),
  clientOrigins: (process.env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  timezone: process.env.APP_TIMEZONE || 'Africa/Tunis',
  loginMaxAttempts: Number(
    process.env.LOGIN_MAX_ATTEMPTS || (process.env.NODE_ENV === 'production' ? 10 : 100),
  ),
}
