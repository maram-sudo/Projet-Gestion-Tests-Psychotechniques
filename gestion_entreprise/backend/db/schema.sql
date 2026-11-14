-- =====================================================================
-- PsyTech Pro — Schéma PostgreSQL (acteur : Entreprise / RH)
-- Déduit du Front-End React (src/data/seed.js, pages/*, DataContext).
-- Exécution idempotente : psql "$DATABASE_URL" -f db/schema.sql
-- =====================================================================

-- ---------- 1. Entreprises (authentification par clé) ----------------
-- Le login React n'envoie qu'une « clé entreprise » (POST /auth/login {cle}).
--  * cle_lookup : HMAC-SHA256(clé, pepper) -> retrouve la ligne en O(1)
--  * cle_hash   : bcrypt(clé)              -> vérification
-- La clé en clair n'est JAMAIS stockée.
CREATE TABLE IF NOT EXISTS entreprises (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nom          TEXT        NOT NULL,
  email        TEXT,
  cle_lookup   TEXT        NOT NULL UNIQUE,
  cle_hash     TEXT        NOT NULL,
  actif        BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- 2. Tests --------------------------------------------------
CREATE TABLE IF NOT EXISTS tests (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id  UUID        NOT NULL REFERENCES entreprises(id) ON DELETE CASCADE,
  titre          TEXT        NOT NULL CHECK (length(btrim(titre)) > 0),
  description    TEXT        NOT NULL DEFAULT '',
  duree          INTEGER     NOT NULL CHECK (duree > 0),            -- minutes
  categorie      TEXT        NOT NULL DEFAULT 'Personnalité'
                 CHECK (categorie IN ('Personnalité','Aptitudes cognitives',
                                      'Comportemental','Émotionnel','Autre')),
  score_minimum  SMALLINT    NOT NULL CHECK (score_minimum BETWEEN 0 AND 100),
  voir_score     BOOLEAN     NOT NULL DEFAULT TRUE,
  statut         TEXT        NOT NULL DEFAULT 'brouillon'
                 CHECK (statut IN ('brouillon','publié')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_tests_entreprise ON tests(entreprise_id, created_at DESC);

-- ---------- 3. Banque de questions ------------------------------------
-- entreprise_id NULL = question de la banque du Super Administrateur
-- (lecture seule pour l'entreprise, réutilisable dans ses tests).
CREATE TABLE IF NOT EXISTS questions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id  UUID        REFERENCES entreprises(id) ON DELETE CASCADE,
  enonce         TEXT        NOT NULL CHECK (length(btrim(enonce)) > 0),
  options        JSONB       NOT NULL
                 CHECK (jsonb_typeof(options) = 'array'
                        AND jsonb_array_length(options) BETWEEN 2 AND 8),
  correct_index  SMALLINT    NOT NULL CHECK (correct_index >= 0),
  points         SMALLINT    NOT NULL CHECK (points >= 1),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (correct_index < jsonb_array_length(options))
);
CREATE INDEX IF NOT EXISTS idx_questions_entreprise ON questions(entreprise_id, created_at DESC);

-- ---------- 4. Test <-> Questions (ordonné) ----------------------------
-- Alimente test.questionIds côté API (triées par position).
CREATE TABLE IF NOT EXISTS test_questions (
  test_id      UUID    NOT NULL REFERENCES tests(id)     ON DELETE CASCADE,
  question_id  UUID    NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  position     INTEGER NOT NULL CHECK (position >= 0),
  PRIMARY KEY (test_id, question_id),
  UNIQUE (test_id, position) DEFERRABLE INITIALLY DEFERRED   -- permet d'échanger 2 positions
);

-- ---------- 5. Invitations ---------------------------------------------
-- cle = clé candidat (affichée/copiée dans l'UI, donc stockée en clair ;
-- c'est un jeton à usage unique et à durée limitée, pas un mot de passe).
-- « Expirée » est aussi déduite de `expiration` (comme effectiveStatus() côté React).
CREATE TABLE IF NOT EXISTS invitations (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id  UUID        NOT NULL REFERENCES entreprises(id) ON DELETE CASCADE,
  test_id        UUID        NOT NULL REFERENCES tests(id)       ON DELETE CASCADE,
  nom            TEXT        NOT NULL CHECK (length(btrim(nom)) > 0),
  email          TEXT        NOT NULL,
  cle            TEXT        NOT NULL UNIQUE,
  expiration     DATE        NOT NULL,
  statut         TEXT        NOT NULL DEFAULT 'Envoyée'
                 CHECK (statut IN ('En attente','Envoyée','Acceptée','Expirée')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_invitations_entreprise ON invitations(entreprise_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_invitations_test       ON invitations(test_id);

-- ---------- 6. Résultats ------------------------------------------------
-- Créés par le module Candidat (hors périmètre) ; l'entreprise les consulte.
-- score = pourcentage 0-100. Nom/email copiés : le résultat reste lisible
-- même si l'invitation est supprimée.
CREATE TABLE IF NOT EXISTS results (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id  UUID        NOT NULL REFERENCES entreprises(id) ON DELETE CASCADE,
  test_id        UUID        NOT NULL REFERENCES tests(id)       ON DELETE CASCADE,
  invitation_id  UUID        UNIQUE REFERENCES invitations(id)   ON DELETE SET NULL,
  candidat       TEXT        NOT NULL,
  email          TEXT        NOT NULL,
  score          SMALLINT    NOT NULL CHECK (score BETWEEN 0 AND 100),
  passed_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_results_entreprise ON results(entreprise_id, passed_at DESC);
CREATE INDEX IF NOT EXISTS idx_results_test       ON results(test_id);

CREATE TABLE IF NOT EXISTS result_answers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  result_id     UUID     NOT NULL REFERENCES results(id) ON DELETE CASCADE,
  question_id   UUID     REFERENCES questions(id) ON DELETE SET NULL, -- l'UI gère « Question supprimée »
  position      SMALLINT NOT NULL DEFAULT 0,
  answer_index  SMALLINT NOT NULL CHECK (answer_index >= 0),
  correct       BOOLEAN  NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_result_answers_result ON result_answers(result_id, position);
