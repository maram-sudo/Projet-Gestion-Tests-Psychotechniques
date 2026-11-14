require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { notFound, errorHandler } = require('./middlewares/error');

const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: !process.env.CORS_ORIGIN || process.env.CORS_ORIGIN === '*' ? true : process.env.CORS_ORIGIN.split(',') }));
app.use(express.json({ limit: '1mb' }));

// Anti brute-force sur le login
app.use('/api/admin/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, message: { message: 'Trop de tentatives, réessayez plus tard.' } }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/api/admin/auth', require('./routes/auth'));
app.use('/api/admin/entreprises', require('./routes/entreprises'));
app.use('/api/admin/questions', require('./routes/questions'));
app.use('/api/admin/stats', require('./routes/stats'));
app.use('/api/admin/logs', require('./routes/logs'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
