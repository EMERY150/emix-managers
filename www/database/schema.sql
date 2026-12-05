
-- ==========================================
-- QUINCAILLERIE MANAGER
-- BASE DE DONNEES SQLITE
-- ==========================================

PRAGMA foreign_keys = ON;

-- 1. UTILISATEUR ADMINISTRATEUR

CREATE TABLE IF NOT EXISTS utilisateurs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL,
    nom_utilisateur TEXT NOT NULL UNIQUE,
    mot_de_passe_hash TEXT NOT NULL,
    date_creation TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. CATEGORIES DES PRODUITS

CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL UNIQUE,
    description TEXT
);

-- 3. PRODUITS

CREATE TABLE IF NOT EXISTS produits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE,
    nom TEXT NOT NULL,
    categorie_id INTEGER,
    description TEXT,
    unite TEXT NOT NULL DEFAULT 'pièce',
    prix_achat REAL NOT NULL DEFAULT 0,
    prix_vente REAL NOT NULL DEFAULT 0,
    quantite INTEGER NOT NULL DEFAULT 0,
    stock_minimum INTEGER NOT NULL DEFAULT 5,
    actif INTEGER NOT NULL DEFAULT 1,
    date_creation TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (categorie_id)
        REFERENCES categories(id)
        ON DELETE SET NULL,

    CHECK (prix_achat >= 0),
    CHECK (prix_vente >= 0),
    CHECK (quantite >= 0),
    CHECK (stock_minimum >= 0)
);

-- 4. CLIENTS

CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL,
    telephone TEXT,
    adresse TEXT,
    date_creation TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 5. VENTES

CREATE TABLE IF NOT EXISTS ventes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    numero_vente TEXT NOT NULL UNIQUE,
    client_id INTEGER,
    date_vente TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    mode_paiement TEXT NOT NULL
        CHECK (mode_paiement IN ('cash', 'credit')),

    montant_total REAL NOT NULL DEFAULT 0,
    montant_paye REAL NOT NULL DEFAULT 0,
    reste_a_payer REAL NOT NULL DEFAULT 0,

    statut TEXT NOT NULL DEFAULT 'payee'
        CHECK (statut IN ('payee', 'partielle', 'non_payee')),

    observation TEXT,

    FOREIGN KEY (client_id)
        REFERENCES clients(id)
        ON DELETE RESTRICT,

    CHECK (montant_total >= 0),
    CHECK (montant_paye >= 0),
    CHECK (reste_a_payer >= 0),
    CHECK (montant_paye <= montant_total),
    CHECK (
        mode_paiement != 'credit'
        OR client_id IS NOT NULL
    )
);

-- 6. DETAILS DES VENTES

CREATE TABLE IF NOT EXISTS vente_details (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vente_id INTEGER NOT NULL,
    produit_id INTEGER NOT NULL,

    nom_produit TEXT NOT NULL,
    quantite INTEGER NOT NULL,
    prix_unitaire REAL NOT NULL,
    sous_total REAL NOT NULL,

    FOREIGN KEY (vente_id)
        REFERENCES ventes(id)
        ON DELETE CASCADE,

    FOREIGN KEY (produit_id)
        REFERENCES produits(id)
        ON DELETE RESTRICT,

    CHECK (quantite > 0),
    CHECK (prix_unitaire >= 0),
    CHECK (sous_total >= 0)
);

-- 7. REMBOURSEMENTS DES DETTES CLIENTS

CREATE TABLE IF NOT EXISTS remboursements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vente_id INTEGER NOT NULL,
    montant REAL NOT NULL,
    date_paiement TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observation TEXT,

    FOREIGN KEY (vente_id)
        REFERENCES ventes(id)
        ON DELETE RESTRICT,

    CHECK (montant > 0)
);

-- 8. MOUVEMENTS DU STOCK

CREATE TABLE IF NOT EXISTS mouvements_stock (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    produit_id INTEGER NOT NULL,

    type_mouvement TEXT NOT NULL
        CHECK (type_mouvement IN ('entree', 'sortie', 'ajustement')),

    quantite INTEGER NOT NULL,
    ancienne_quantite INTEGER NOT NULL,
    nouvelle_quantite INTEGER NOT NULL,

    motif TEXT,
    date_mouvement TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (produit_id)
        REFERENCES produits(id)
        ON DELETE RESTRICT,

    CHECK (quantite > 0),
    CHECK (ancienne_quantite >= 0),
    CHECK (nouvelle_quantite >= 0)
);

-- 9. PARAMETRES DE LA BOUTIQUE

CREATE TABLE IF NOT EXISTS parametres (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cle TEXT NOT NULL UNIQUE,
    valeur TEXT
);

-- 10. HISTORIQUE DES OPERATIONS

CREATE TABLE IF NOT EXISTS historique (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    operation TEXT NOT NULL,
    description TEXT,
    date_operation TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- INDEX POUR AMELIORER LES RECHERCHES
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_produits_nom
ON produits(nom);

CREATE INDEX IF NOT EXISTS idx_ventes_date
ON ventes(date_vente);

CREATE INDEX IF NOT EXISTS idx_ventes_client
ON ventes(client_id);

CREATE INDEX IF NOT EXISTS idx_remboursements_vente
ON remboursements(vente_id);

CREATE INDEX IF NOT EXISTS idx_mouvements_produit
ON mouvements_stock(produit_id);

-- ==========================================
-- FIN DE LA STRUCTURE
-- ==========================================
