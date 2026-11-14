# PsyTech Pro — Back-End Entreprise (RH)

Node.js · Express 5 · PostgreSQL (`pg`) · JWT · bcrypt

## Installation (Windows / PowerShell)

```powershell
cd C:\projets\psytech-backend
npm install
Copy-Item .env.example .env
```

Générez **deux** secrets différents et collez-les dans `.env` (`JWT_SECRET` et `KEY_PEPPER`) :

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Vérifiez `DATABASE_URL` (PostgreSQL 16 → port **5434**, mot de passe choisi).

## Base de données

```powershell
psql -U postgres -p 5434 -d psytech -f db/schema.sql   # déjà fait si les 7 tables existent
npm run seed:entreprise                                 # crée l'entreprise démo, clé PSY-2026
```

> Si vous changez `KEY_PEPPER` après coup, relancez `npm run seed:entreprise`.

## Lancer

```powershell
npm run dev      # http://localhost:4000/api
npm test         # tests automatisés (utilise la base de .env, nettoie après)
```

## Postman

Importez `postman/PsyTech-Pro.postman_collection.json`, puis **Runner → Run collection**.
La requête « Login valide » enregistre le token dans la variable `{{token}}`.

## Endpoints disponibles

| Méthode | Route | Rôle |
|---|---|---|
| GET | /api/health | santé (public) |
| POST | /api/auth/login `{cle}` | `{token, entreprise}` (public) |
| GET | /api/auth/me | entreprise connectée |
| GET / POST | /api/tests | lister / créer (brouillon) |
| PUT / DELETE | /api/tests/:id | modifier (partiel) / supprimer (cascade) |
| POST | /api/tests/:id/duplicate | copie « (copie) » en brouillon |
| PATCH | /api/tests/:id/statut `{statut}` | publier (≥ 1 question) / dépublier |
| POST | /api/tests/:id/questions `{questionIds}` | associer (ordre conservé, doublons ignorés) |
| DELETE | /api/tests/:id/questions/:qid | retirer du test |
| PATCH | /api/tests/:id/questions/:qid/move `{direction: -1 \| 1}` | monter / descendre |
| GET / POST | /api/questions | banque (la vôtre + banque Super Admin) / créer |
| PUT / DELETE | /api/questions/:id | modifier / supprimer (banque Super Admin = lecture seule, 403) |
| GET / POST | /api/invitations | lister / créer 1 ou N invitations `{invitations:[{nom,email,testId,expiration}]}` (test **publié** obligatoire, lot atomique, clé `PSY-XXXX-XXXX` générée) |
| PATCH | /api/invitations/:id `{statut}` | renvoyer (refusé si acceptée = 409, ou expirée = 400) |
| DELETE | /api/invitations/:id | supprimer (le résultat lié est conservé) |
| GET | /api/results | lecture seule (étape 6) |

Toutes les routes sauf `health` et `login` exigent `Authorization: Bearer <token>` et sont
filtrées par l'entreprise connectée. Format d'erreur unique : `{ "message": "..." }`.
