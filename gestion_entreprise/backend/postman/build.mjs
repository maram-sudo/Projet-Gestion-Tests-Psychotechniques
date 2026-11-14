import fs from 'node:fs'
const T = (lines) => ({ listen: 'test', script: { type: 'text/javascript', exec: lines } })
const req = (name, method, path, { body, auth, tests, desc } = {}) => ({
  name,
  event: [T(tests)],
  request: {
    method,
    header: [
      ...(body !== undefined ? [{ key: 'Content-Type', value: 'application/json' }] : []),
      ...(auth ? [{ key: 'Authorization', value: auth }] : []),
    ],
    ...(body !== undefined ? { body: { mode: 'raw', raw: typeof body === 'string' ? body : JSON.stringify(body, null, 2) } } : {}),
    url: { raw: `{{baseUrl}}${path}`, host: ['{{baseUrl}}'], path: path.split('/').filter(Boolean) },
    description: desc,
  },
})
const status = (code) => `pm.test('Statut ${code}', () => pm.response.to.have.status(${code}));`
const msg = (m) => `pm.test('Message : ${m}', () => pm.expect(pm.response.json().message).to.eql(${JSON.stringify(m)}));`

const collection = {
  info: {
    name: 'PsyTech Pro — API Entreprise (RH)',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    description: 'Lancez les requêtes dans l\'ordre (Runner). « Login valide » enregistre le token dans {{token}}.',
  },
  variable: [
    { key: 'baseUrl', value: 'http://localhost:4000/api' },
    { key: 'cle', value: 'PSY-2026' },
    { key: 'token', value: '' },
  ],
  item: [
    {
      name: '0 · Santé',
      item: [req('GET /health', 'GET', '/health', { tests: [status(200), "pm.test('status = ok', () => pm.expect(pm.response.json().status).to.eql('ok'));"] })],
    },
    {
      name: '1 · Authentification',
      item: [
        req('Login valide', 'POST', '/auth/login', {
          body: { cle: '{{cle}}' },
          tests: [
            status(200),
            "const j = pm.response.json();",
            "pm.test('Token JWT renvoyé', () => pm.expect(j.token.split('.')).to.have.lengthOf(3));",
            "pm.test('Entreprise renvoyée', () => pm.expect(j.entreprise).to.have.property('nom'));",
            "pm.test('Aucun hash exposé', () => pm.expect(pm.response.text()).to.not.include('hash'));",
            "pm.collectionVariables.set('token', j.token);",
          ],
        }),
        req('Login — clé en minuscules (normalisée)', 'POST', '/auth/login', { body: { cle: 'psy-2026' }, tests: [status(200)] }),
        req('Login — clé invalide', 'POST', '/auth/login', { body: { cle: 'PSY-FAUX' }, tests: [status(401), msg('Clé entreprise invalide.')] }),
        req('Login — clé manquante', 'POST', '/auth/login', { body: {}, tests: [status(400), msg('La clé entreprise est requise.')] }),
        req('Login — clé trop courte', 'POST', '/auth/login', { body: { cle: 'abc' }, tests: [status(400), msg('La clé entreprise doit contenir au moins 4 caractères.')] }),
        req('Login — clé non texte', 'POST', '/auth/login', { body: { cle: 12345 }, tests: [status(400)] }),
        req('Login — injection SQL', 'POST', '/auth/login', { body: { cle: "' OR '1'='1' --" }, tests: [status(401)] }),
        req('Login — JSON invalide', 'POST', '/auth/login', { body: '{pas du json', tests: [status(400), msg('Corps de requête JSON invalide.')] }),
      ],
    },
    {
      name: '2 · Session (JWT)',
      item: [
        req('GET /auth/me — token valide', 'GET', '/auth/me', {
          auth: 'Bearer {{token}}',
          tests: [status(200), "pm.test('Entreprise identifiée', () => pm.expect(pm.response.json().entreprise).to.have.property('id'));"],
        }),
        req('GET /auth/me — sans token', 'GET', '/auth/me', { tests: [status(401), msg('Authentification requise.')] }),
        req('GET /auth/me — token invalide', 'GET', '/auth/me', {
          auth: 'Bearer abc.def.ghi',
          tests: [status(401), msg('Session expirée ou invalide. Reconnectez-vous.')],
        }),
        req('Route inconnue', 'GET', '/nimporte', { tests: [status(404), msg('Route introuvable.')] }),
      ],
    },
  ],
}

// ───────────── Étape 2 : Questions + Tests ─────────────
const AUTH = 'Bearer {{token}}'
const J = 'const j = pm.response.json();'
const save = (name, expr) => `pm.collectionVariables.set('${name}', ${expr});`
const eq = (label, actual, expected) => `pm.test(${JSON.stringify(label)}, () => pm.expect(${actual}).to.eql(${expected}));`
const body = (o) => o
const qBody = (n, extra = {}) => ({ enonce: `Question Postman ${n} ?`, options: ['Option A', 'Option B', 'Option C'], correctIndex: 1, points: 2, ...extra })
const tBody = (extra = {}) => ({ titre: 'Test Postman', description: 'Créé par Postman', duree: 25, categorie: 'Comportemental', scoreMinimum: 65, voirScore: true, ...extra })
const A = (name, method, path, opts = {}) => req(name, method, path, { auth: AUTH, ...opts })

collection.variable.push(
  ...['testId', 'dupId', 'q1', 'q2', 'q3'].map((key) => ({ key, value: '' })),
)

collection.item.push(
  {
    name: '3 · Questions',
    item: [
      A('Créer Q1', 'POST', '/questions', { body: qBody(1), tests: [status(201), J, eq('forme', 'Object.keys(j).sort().slice(0,5)', "['correctIndex','enonce','id','isGlobal','options']"), save('q1', 'j.id')] }),
      A('Créer Q2', 'POST', '/questions', { body: qBody(2), tests: [status(201), J, save('q2', 'j.id')] }),
      A('Créer Q3', 'POST', '/questions', { body: qBody(3, { points: 5 }), tests: [status(201), J, save('q3', 'j.id')] }),
      A('Créer — énoncé vide', 'POST', '/questions', { body: qBody(1, { enonce: '  ' }), tests: [status(400), msg('L’énoncé de la question est obligatoire.')] }),
      A('Créer — 1 seule option', 'POST', '/questions', { body: qBody(1, { options: ['Seule'] }), tests: [status(400), msg('Une question doit avoir au moins 2 options.')] }),
      A('Créer — option vide', 'POST', '/questions', { body: qBody(1, { options: ['A', '', 'C'] }), tests: [status(400), msg('Complétez toutes les options de réponse.')] }),
      A('Créer — bonne réponse hors options', 'POST', '/questions', { body: qBody(1, { correctIndex: 5 }), tests: [status(400), msg('La bonne réponse doit correspondre à une option.')] }),
      A('Créer — points = 0', 'POST', '/questions', { body: qBody(1, { points: 0 }), tests: [status(400), msg('Le nombre de points doit être supérieur à 0.')] }),
      A('Lister', 'GET', '/questions', { tests: [status(200), J, "pm.test('Q1 présente', () => pm.expect(j.some(x => x.id === pm.collectionVariables.get('q1'))).to.eql(true));"] }),
      A('Modifier Q1', 'PUT', '/questions/{{q1}}', { body: { enonce: 'Question modifiée ?', options: ['Oui', 'Non'], correctIndex: 0, points: 4 }, tests: [status(200), J, eq('énoncé', 'j.enonce', "'Question modifiée ?'"), eq('options', 'j.options', "['Oui','Non']")] }),
      A('Modifier — id inconnu', 'PUT', '/questions/00000000-0000-4000-8000-000000000000', { body: qBody(1), tests: [status(404), msg('Question introuvable.')] }),
    ],
  },
  {
    name: '4 · Tests',
    item: [
      A('Créer un test', 'POST', '/tests', { body: tBody(), tests: [status(201), J, eq('brouillon', 'j.statut', "'brouillon'"), eq('questionIds vide', 'j.questionIds', '[]'), "pm.test('createdAt AAAA-MM-JJ', () => pm.expect(/^\\d{4}-\\d{2}-\\d{2}$/.test(j.createdAt)).to.eql(true));", save('testId', 'j.id')] }),
      A('Créer — titre vide', 'POST', '/tests', { body: tBody({ titre: ' ' }), tests: [status(400), msg('Le titre du test est obligatoire.')] }),
      A('Créer — durée 0', 'POST', '/tests', { body: tBody({ duree: 0 }), tests: [status(400), msg('Indiquez une durée valide en minutes.')] }),
      A('Créer — score 101', 'POST', '/tests', { body: tBody({ scoreMinimum: 101 }), tests: [status(400), msg('Le score doit être compris entre 0 et 100.')] }),
      A('Créer — catégorie invalide', 'POST', '/tests', { body: tBody({ categorie: 'Inconnue' }), tests: [status(400), msg('Catégorie invalide.')] }),
      A('Créer — tentative de forcer statut=publié', 'POST', '/tests', { body: tBody({ titre: 'Mass assignment', statut: 'publié' }), tests: [status(201), J, eq('reste brouillon', 'j.statut', "'brouillon'")] }),
      A('Lister', 'GET', '/tests', { tests: [status(200), J, "pm.test('contient le test', () => pm.expect(j.some(x => x.id === pm.collectionVariables.get('testId'))).to.eql(true));"] }),
      A('Modifier (PUT)', 'PUT', '/tests/{{testId}}', { body: tBody({ titre: 'Test Postman modifié', duree: 40 }), tests: [status(200), J, eq('titre', 'j.titre', "'Test Postman modifié'"), eq('durée', 'j.duree', '40')] }),
      A('Publier sans question → refusé', 'PATCH', '/tests/{{testId}}/statut', { body: { statut: 'publié' }, tests: [status(400), msg('Ajoutez au moins une question à ce test avant de le publier.')] }),
      A('Associer Q1, Q2, Q3', 'POST', '/tests/{{testId}}/questions', { body: { questionIds: ['{{q1}}', '{{q2}}', '{{q3}}'] }, tests: [status(200), J, eq('ordre', 'j.questionIds', "[pm.collectionVariables.get('q1'), pm.collectionVariables.get('q2'), pm.collectionVariables.get('q3')]")] }),
      A('Associer — question inconnue', 'POST', '/tests/{{testId}}/questions', { body: { questionIds: ['00000000-0000-4000-8000-000000000000'] }, tests: [status(400), msg('Une ou plusieurs questions sont introuvables.')] }),
      A('Descendre Q1 (direction 1)', 'PATCH', '/tests/{{testId}}/questions/{{q1}}/move', { body: { direction: 1 }, tests: [status(200), J, eq('ordre', 'j.questionIds', "[pm.collectionVariables.get('q2'), pm.collectionVariables.get('q1'), pm.collectionVariables.get('q3')]")] }),
      A('Monter Q3 (direction -1)', 'PATCH', '/tests/{{testId}}/questions/{{q3}}/move', { body: { direction: -1 }, tests: [status(200), J, eq('ordre', 'j.questionIds', "[pm.collectionVariables.get('q2'), pm.collectionVariables.get('q3'), pm.collectionVariables.get('q1')]")] }),
      A('Direction invalide', 'PATCH', '/tests/{{testId}}/questions/{{q3}}/move', { body: { direction: 7 }, tests: [status(400)] }),
      A('Publier', 'PATCH', '/tests/{{testId}}/statut', { body: { statut: 'publié' }, tests: [status(200), J, eq('publié', 'j.statut', "'publié'")] }),
      A('Statut invalide', 'PATCH', '/tests/{{testId}}/statut', { body: { statut: 'archivé' }, tests: [status(400)] }),
      A('Dupliquer', 'POST', '/tests/{{testId}}/duplicate', { tests: [status(201), J, eq('titre', 'j.titre', "'Test Postman modifié (copie)'"), eq('brouillon', 'j.statut', "'brouillon'"), eq('3 questions', 'j.questionIds.length', '3'), save('dupId', 'j.id')] }),
      A('Dépublier', 'PATCH', '/tests/{{testId}}/statut', { body: { statut: 'brouillon' }, tests: [status(200), J, eq('brouillon', 'j.statut', "'brouillon'")] }),
      A('Retirer Q2 du test', 'DELETE', '/tests/{{testId}}/questions/{{q2}}', { tests: [status(200), J, eq('2 restantes', 'j.questionIds.length', '2')] }),
      A('Retirer Q2 (déjà retirée)', 'DELETE', '/tests/{{testId}}/questions/{{q2}}', { tests: [status(404), msg('Cette question n’est pas associée à ce test.')] }),
      A('Supprimer la question Q3 (banque)', 'DELETE', '/questions/{{q3}}', { tests: [status(204)] }),
      A('Q3 a disparu du test', 'GET', '/tests', { tests: [status(200), J, "const t = j.find(x => x.id === pm.collectionVariables.get('testId'));", eq('1 question', 't.questionIds.length', '1')] }),
      A('Supprimer la copie', 'DELETE', '/tests/{{dupId}}', { tests: [status(204)] }),
      A('Supprimer le test', 'DELETE', '/tests/{{testId}}', { tests: [status(204)] }),
      A('Supprimer à nouveau → 404', 'DELETE', '/tests/{{testId}}', { tests: [status(404), msg('Test introuvable.')] }),
      A('Nettoyage Q1', 'DELETE', '/questions/{{q1}}', { tests: [status(204)] }),
      A('Nettoyage Q2', 'DELETE', '/questions/{{q2}}', { tests: [status(204)] }),
    ],
  },
  {
    name: '5 · Sécurité et lectures',
    item: [
      req('GET /tests sans token', 'GET', '/tests', { tests: [status(401)] }),
      req('POST /questions sans token', 'POST', '/questions', { body: qBody(1), tests: [status(401)] }),
      A('Id mal formé → 404', 'PUT', '/tests/1%20OR%201=1', { body: tBody(), tests: [status(404)] }),
      A('GET /invitations (lecture seule)', 'GET', '/invitations', { tests: [status(200), J, "pm.test('liste', () => pm.expect(Array.isArray(j)).to.eql(true));"] }),
      A('GET /results (lecture seule)', 'GET', '/results', { tests: [status(200), J, "pm.test('liste', () => pm.expect(Array.isArray(j)).to.eql(true));"] }),
    ],
  },
)


// ───────────── Étape 3 : Invitations ─────────────
collection.event = [
  {
    listen: 'prerequest',
    script: {
      type: 'text/javascript',
      exec: [
        "const d = (n) => { const x = new Date(); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };",
        "pm.collectionVariables.set('exp7', d(7));",
        "pm.collectionVariables.set('exp3', d(3));",
        "pm.collectionVariables.set('expPast', d(-1));",
      ],
    },
  },
]
collection.variable.push(
  ...['invTestId', 'draftTestId', 'invQ', 'invId', 'invId2', 'exp7', 'exp3', 'expPast'].map((key) => ({ key, value: '' })),
)
const iBody = (extra = {}) => ({ nom: 'Sara El Amrani', email: 'Sara@Mail.com', testId: '{{invTestId}}', expiration: '{{exp7}}', ...extra })
const KEYRX = "/^PSY-[A-Z2-9]{4}-[A-Z2-9]{4}$/"

collection.item.push({
  name: '6 · Invitations',
  item: [
    A('Préparation — test brouillon', 'POST', '/tests', { body: tBody({ titre: 'Postman brouillon' }), tests: [status(201), J, save('draftTestId', 'j.id')] }),
    A('Préparation — test à publier', 'POST', '/tests', { body: tBody({ titre: 'Postman invitations' }), tests: [status(201), J, save('invTestId', 'j.id')] }),
    A('Préparation — question', 'POST', '/questions', { body: qBody(9), tests: [status(201), J, save('invQ', 'j.id')] }),
    A('Préparation — associer la question', 'POST', '/tests/{{invTestId}}/questions', { body: { questionIds: ['{{invQ}}'] }, tests: [status(200)] }),
    A('Préparation — publier le test', 'PATCH', '/tests/{{invTestId}}/statut', { body: { statut: 'publié' }, tests: [status(200), J, eq('publié', 'j.statut', "'publié'")] }),

    A('Créer 1 invitation (formulaire)', 'POST', '/invitations', { body: { invitations: [iBody()] }, tests: [
      status(201), J,
      eq('1 invitation', 'j.length', '1'),
      `pm.test('Clé PSY-XXXX-XXXX', () => pm.expect(${KEYRX}.test(j[0].cle)).to.eql(true));`,
      eq('statut', 'j[0].statut', "'Envoyée'"),
      eq('email en minuscules', 'j[0].email', "'sara@mail.com'"),
      eq('test lié', 'j[0].testId', "pm.collectionVariables.get('invTestId')"),
      save('invId', 'j[0].id'),
    ] }),
    A('Créer 2 invitations (import CSV)', 'POST', '/invitations', { body: { invitations: [iBody({ nom: 'Amine Benali', email: 'amine@mail.com' }), iBody({ nom: 'Lina Cherkaoui', email: 'lina@mail.com', expiration: '{{exp3}}' })] }, tests: [
      status(201), J,
      eq('ordre conservé', 'j.map(x => x.nom)', "['Amine Benali','Lina Cherkaoui']"),
      eq('clés différentes', 'new Set(j.map(x => x.cle)).size', '2'),
      save('invId2', 'j[0].id'),
    ] }),
    A('Créer — test non publié', 'POST', '/invitations', { body: { invitations: [iBody({ testId: '{{draftTestId}}' })] }, tests: [status(400), msg('Sélectionnez un test publié.')] }),
    A('Créer — nom vide', 'POST', '/invitations', { body: { invitations: [iBody({ nom: ' ' })] }, tests: [status(400), msg('Le nom du candidat est obligatoire.')] }),
    A('Créer — email invalide', 'POST', '/invitations', { body: { invitations: [iBody({ email: 'pas-un-email' })] }, tests: [status(400), msg('Saisissez une adresse email valide.')] }),
    A('Créer — date dans le passé', 'POST', '/invitations', { body: { invitations: [iBody({ expiration: '{{expPast}}' })] }, tests: [status(400), msg('La date d’expiration ne peut pas être dans le passé.')] }),
    A('Créer — date impossible', 'POST', '/invitations', { body: { invitations: [iBody({ expiration: '2026-02-30' })] }, tests: [status(400), msg('La date d’expiration est invalide (format AAAA-MM-JJ).')] }),
    A('Créer — liste vide', 'POST', '/invitations', { body: { invitations: [] }, tests: [status(400), msg('Aucune invitation à créer.')] }),
    A('Lot avec une ligne invalide (atomique)', 'POST', '/invitations', { body: { invitations: [iBody({ email: 'ok@mail.com' }), iBody({ email: 'cassé' })] }, tests: [status(400), msg('Invitation n°2 : Saisissez une adresse email valide.')] }),
    A('Lister', 'GET', '/invitations', { tests: [status(200), J, "pm.test('contient invId', () => pm.expect(j.some(x => x.id === pm.collectionVariables.get('invId'))).to.eql(true));", "pm.test('rien créé par le lot invalide', () => pm.expect(j.some(x => x.email === 'ok@mail.com')).to.eql(false));"] }),
    A('Renvoyer l’invitation', 'PATCH', '/invitations/{{invId}}', { body: { statut: 'Envoyée' }, tests: [status(200), J, eq('statut', 'j.statut', "'Envoyée'")] }),
    A('Renvoyer — statut interdit (Acceptée)', 'PATCH', '/invitations/{{invId}}', { body: { statut: 'Acceptée' }, tests: [status(400)] }),
    A('Renvoyer — id inconnu', 'PATCH', '/invitations/00000000-0000-4000-8000-000000000000', { body: { statut: 'Envoyée' }, tests: [status(404), msg('Invitation introuvable.')] }),
    A('Supprimer', 'DELETE', '/invitations/{{invId}}', { tests: [status(204)] }),
    A('Supprimer à nouveau → 404', 'DELETE', '/invitations/{{invId}}', { tests: [status(404), msg('Invitation introuvable.')] }),
    A('Supprimer la 2e', 'DELETE', '/invitations/{{invId2}}', { tests: [status(204)] }),
    A('Nettoyage — supprimer le test (cascade)', 'DELETE', '/tests/{{invTestId}}', { tests: [status(204)] }),
    A('Nettoyage — supprimer le brouillon', 'DELETE', '/tests/{{draftTestId}}', { tests: [status(204)] }),
    A('Nettoyage — supprimer la question', 'DELETE', '/questions/{{invQ}}', { tests: [status(204)] }),
    req('POST /invitations sans token', 'POST', '/invitations', { body: { invitations: [iBody()] }, tests: [status(401)] }),
  ],
})

fs.writeFileSync(new URL('./PsyTech-Pro.postman_collection.json', import.meta.url), JSON.stringify(collection, null, 2))
console.log('collection générée')
