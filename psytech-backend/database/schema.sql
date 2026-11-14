-- Schéma COMMUN à toute l'équipe (Super Admin / Entreprise / Candidat)
CREATE DATABASE IF NOT EXISTS psytech CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE psytech;

CREATE TABLE IF NOT EXISTS super_admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  identifiant VARCHAR(50) NOT NULL UNIQUE,
  mot_de_passe_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS entreprises (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  secteur VARCHAR(100) DEFAULT '',
  cle_hash CHAR(64) NULL UNIQUE,            -- HMAC-SHA256 de la clé ENT-XXXXXXXX
  statut ENUM('actif','inactif') NOT NULL DEFAULT 'actif',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  entreprise_id INT NOT NULL,
  titre VARCHAR(200) NOT NULL,
  description TEXT,
  duree_minutes INT NOT NULL,
  categorie VARCHAR(100),
  score_minimum INT DEFAULT 0,
  afficher_score TINYINT(1) NOT NULL DEFAULT 0,
  statut ENUM('brouillon','publie') NOT NULL DEFAULT 'brouillon',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (entreprise_id) REFERENCES entreprises(id) ON DELETE CASCADE
);

-- entreprise_id = NULL  =>  question de la BANQUE (Super Admin)
CREATE TABLE IF NOT EXISTS questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  entreprise_id INT NULL,
  enonce TEXT NOT NULL,
  option_a VARCHAR(255) NOT NULL,
  option_b VARCHAR(255) NOT NULL,
  option_c VARCHAR(255) NOT NULL,
  option_d VARCHAR(255) NOT NULL,
  reponse_correcte ENUM('A','B','C','D') NOT NULL,
  points INT NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (entreprise_id) REFERENCES entreprises(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS test_questions (
  test_id INT NOT NULL,
  question_id INT NOT NULL,
  position INT NOT NULL DEFAULT 0,
  PRIMARY KEY (test_id, question_id),
  FOREIGN KEY (test_id) REFERENCES tests(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS invitations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  entreprise_id INT NOT NULL,
  test_id INT NOT NULL,
  nom VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL,
  cle_hash CHAR(64) NOT NULL UNIQUE,        -- clé candidat PSY-XXXXXX
  expiration DATETIME NOT NULL,
  statut ENUM('invite','en_cours','termine','expire') NOT NULL DEFAULT 'invite',
  started_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (entreprise_id) REFERENCES entreprises(id) ON DELETE CASCADE,
  FOREIGN KEY (test_id) REFERENCES tests(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reponses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invitation_id INT NOT NULL,
  question_id INT NOT NULL,
  choix ENUM('A','B','C','D') NOT NULL,
  UNIQUE KEY uq_rep (invitation_id, question_id),
  FOREIGN KEY (invitation_id) REFERENCES invitations(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS resultats (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invitation_id INT NOT NULL UNIQUE,
  score INT NOT NULL,
  score_max INT NOT NULL,
  reussi TINYINT(1) NOT NULL DEFAULT 0,
  soumis_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (invitation_id) REFERENCES invitations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  acteur_type ENUM('super_admin','entreprise','candidat','systeme') NOT NULL,
  acteur_id INT NULL,
  action VARCHAR(100) NOT NULL,
  entite VARCHAR(50) NULL,
  entite_id INT NULL,
  details JSON NULL,
  ip VARCHAR(45) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_action (action),
  INDEX idx_created (created_at)
);
