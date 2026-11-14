# PsyTech Pro — Backend (module Super Administrateur)

## Installation
```bash
npm install
cp .env.example .env        # puis modifier les valeurs
mysql -u root -p < database/schema.sql
npm run seed:admin          # crée le compte super admin
npm run dev
```

## Endpoints (tous sauf login nécessitent `Authorization: Bearer <token>`)

| Méthode | Route | Description |
|---|---|---|
| POST | /api/admin/auth/login | `{identifiant, motDePasse}` → `{token}` |
| GET | /api/admin/auth/me | Profil connecté |
| GET | /api/admin/entreprises?search=&statut=&page=&limit= | Lister / rechercher / filtrer |
| POST | /api/admin/entreprises | Créer `{nom, email, secteur}` |
| GET | /api/admin/entreprises/:id | Détail |
| PATCH | /api/admin/entreprises/:id/activer | Activer |
| PATCH | /api/admin/entreprises/:id/desactiver | Désactiver |
| POST | /api/admin/entreprises/:id/cle | Générer la clé `ENT-XXXXXXXX` (1ère fois) |
| POST | /api/admin/entreprises/:id/cle/regenerer | Régénérer une clé perdue |
| GET | /api/admin/stats | Statistiques globales |
| GET | /api/admin/logs?action=&acteurType=&from=&to= | Journal d'activité |
| GET | /api/admin/questions | Banque de questions |
| POST | /api/admin/questions | Créer `{enonce, optionA..D, reponseCorrecte, points}` |
| PUT | /api/admin/questions/:id | Modifier |
| DELETE | /api/admin/questions/:id | Supprimer (409 si utilisée dans un test) |

## Règles pour l'équipe
- `database/schema.sql` et `KEY_SECRET` sont **communs** aux 3 membres.
- Les clés sont hashées avec `src/utils/keys.js` (`hashKey`) — réutilisez ce même fichier
  pour vérifier la clé entreprise (login RH) et la clé candidat.
- Un login RH doit refuser les entreprises `statut = 'inactif'`.
- Les actions importantes appellent `logAction(...)` (src/utils/audit.js) pour alimenter le journal.
