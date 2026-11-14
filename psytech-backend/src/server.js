const app = require('./app');
const db = require('./config/db');

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await db.query('SELECT 1');
    console.log('MySQL connecté.');
  } catch (e) {
    console.error('Connexion MySQL impossible:', e.message);
    process.exit(1);
  }
  app.listen(PORT, () => console.log(`API PsyTech Pro sur http://localhost:${PORT}`));
})();
