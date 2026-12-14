
"use strict";

document.addEventListener("DOMContentLoaded", initialiserHistorique);

let operations = [];

// ========================================
// INITIALISATION
// ========================================

function initialiserHistorique() {
    const recherche = document.getElementById("rechercheHistorique");
    const type = document.getElementById("typeHistorique");
    const date = document.getElementById("dateHistorique");
    const activite = document.getElementById("activiteHistorique");

    if (!recherche || !type || !date || !activite) {
        console.error("Les éléments de recherche de l'historique sont introuvables.");
        return;
    }

    recherche.addEventListener("input", afficherHistorique);
    type.addEventListener("change", afficherHistorique);
    date.addEventListener("change", afficherHistorique);
    activite.addEventListener("change", afficherHistorique);

    chargerHistorique();
}

// ========================================
// LECTURE DU STOCKAGE
// ========================================

function lireStockage(cle) {
    try {
        const donnees = JSON.parse(localStorage.getItem(cle));
        return Array.isArray(donnees) ? donnees : [];
    } catch (erreur) {
        console.error("Erreur de lecture :", cle, erreur);
        return [];
    }
}

// ========================================
// OUTILS
// ========================================

function formaterArgent(valeur) {
    return Number(valeur || 0).toLocaleString("fr-FR", {
        maximumFractionDigits: 0
    }) + " FBu";
}

function formaterDate(date) {
    const valeur = new Date(date);

    if (isNaN(valeur.getTime())) {
        return "-";
    }

    return valeur.toLocaleString("fr-FR");
}

function echapperHTML(valeur) {
    return String(valeur ?? "").replace(/[&<>"']/g, function(c) {
        const caracteres = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return caracteres[c];
    });
}

function convertirNombre(valeur) {
    const nombre = Number(valeur);
    return Number.isFinite(nombre) ? nombre : 0;
}

function normaliserActivite(type) {
    return ["pharmacie", "boutique", "quincaillerie", "restaurant", "bar"].includes(type)
        ? type : "non_classe";
}

function libelleActivite(type) {
    const libelles = {
        pharmacie: "💊 Pharmacie",
        boutique: "🛍️ Boutique",
        quincaillerie: "🔧 Quincaillerie",
        restaurant: "🍽️ Restaurant",
        bar: "🍺 Bar / Cabaret",
        non_classe: "📦 Non classé",
        plusieurs: "Plusieurs activités"
    };
    return libelles[type] || libelles.non_classe;
}

// ========================================
// CHARGER LES OPÉRATIONS
// ========================================

function chargerHistorique() {
    operations = [];

    const ventes = lireStockage("quincaillerie_ventes");
    const remboursements = lireStockage("quincaillerie_remboursements");
    const mouvements = lireStockage("quincaillerie_mouvements");
    const produits = lireStockage("quincaillerie_produits");
    const produitParId = new Map(produits.map(p => [String(p.id), p]));
    const venteParNumero = new Map(ventes.map(v => [String(v.numero || ""), v]));

    // ------------------------------------
    // VENTES
    // ------------------------------------

    ventes.forEach(function(vente) {
        const detailsVente = Array.isArray(vente.details) ? vente.details : [];
        if (detailsVente.length) {
            detailsVente.forEach(function(detail) {
                const produit = produitParId.get(String(detail.produitId));
                const activite = normaliserActivite(detail.typeActivite || produit?.typeActivite);
                operations.push({
                    date: vente.date,
                    type: "vente",
                    activite: activite,
                    reference: vente.numero || "-",
                    nom: (vente.client || "Client comptant") + " — " + (detail.nom || produit?.nom || "Produit"),
                    quantite: convertirNombre(detail.quantite),
                    montant: convertirNombre(detail.sousTotal || (detail.quantite * detail.prixUnitaire)),
                    details: "Produit vendu · " + libelleActivite(activite)
                });
            });
        } else {
            operations.push({
                date: vente.date,
                type: "vente",
                activite: "non_classe",
                reference: vente.numero || "-",
                nom: vente.client || "Client comptant",
                quantite: "-",
                montant: convertirNombre(vente.montantTotal),
                details: "Vente ancienne sans détail produit"
            });
        }
    });

    // ------------------------------------
    // REMBOURSEMENTS
    // ------------------------------------

    remboursements.forEach(function(paiement) {
        const venteLiee = venteParNumero.get(String(paiement.numeroVente || ""));
        const types = [...new Set((venteLiee?.details || []).map(d => normaliserActivite(
            d.typeActivite || produitParId.get(String(d.produitId))?.typeActivite
        )))];
        operations.push({
            date: paiement.date,
            type: "remboursement",
            activite: types.length === 1 ? types[0] : (types.length > 1 ? "plusieurs" : "non_classe"),
            reference: paiement.numeroVente || "-",
            nom: paiement.client || "-",
            quantite: "-",
            montant: convertirNombre(paiement.montant),
            details: "Remboursement d'une dette client"
        });
    });

    // ------------------------------------
    // MOUVEMENTS DE STOCK
    // ------------------------------------

    mouvements.forEach(function(mouvement) {
        const typeOriginal = String(mouvement.type || "").toLowerCase();

        let type = "ajustement";

        if (typeOriginal === "entree") {
            type = "entree";
        } else if (typeOriginal === "sortie") {
            type = "sortie";
        } else if (typeOriginal === "ajustement") {
            type = "ajustement";
        }

        operations.push({
            date: mouvement.date,
            type: type,
            activite: normaliserActivite(produitParId.get(String(mouvement.produitId))?.typeActivite || mouvement.typeActivite),
            reference: mouvement.codeProduit || "-",
            nom: mouvement.produitNom || "-",
            quantite: convertirNombre(mouvement.quantite),
            montant: 0,
            details: mouvement.motif || "Mouvement de stock"
        });
    });

    // ------------------------------------
    // TRI CHRONOLOGIQUE
    // ------------------------------------

    operations.sort(function(a, b) {
        const dateA = new Date(a.date).getTime() || 0;
        const dateB = new Date(b.date).getTime() || 0;

        return dateB - dateA;
    });

    afficherStatistiquesHistorique();
    afficherHistorique();
}

// ========================================
// STATISTIQUES
// ========================================

function afficherStatistiquesHistorique() {
    const ventes = lireStockage("quincaillerie_ventes");
    const remboursements = lireStockage("quincaillerie_remboursements");

    const totalVentes = ventes.reduce(function(total, vente) {
        return total + convertirNombre(vente.montantTotal);
    }, 0);

    const totalRemboursements = remboursements.reduce(
        function(total, paiement) {
            return total + convertirNombre(paiement.montant);
        },
        0
    );

    const nombreOperations = document.getElementById("nombreOperations");
    const totalVentesElement = document.getElementById("totalHistoriqueVentes");
    const totalRemboursementsElement = document.getElementById("totalHistoriqueRemboursements");

    if (nombreOperations) {
        nombreOperations.textContent = operations.length;
    }

    if (totalVentesElement) {
        totalVentesElement.textContent = formaterArgent(totalVentes);
    }

    if (totalRemboursementsElement) {
        totalRemboursementsElement.textContent = formaterArgent(totalRemboursements);
    }
}

// ========================================
// AFFICHER L'HISTORIQUE
// ========================================

function afficherHistorique() {
    const rechercheElement = document.getElementById("rechercheHistorique");
    const typeElement = document.getElementById("typeHistorique");
    const dateElement = document.getElementById("dateHistorique");
    const activiteElement = document.getElementById("activiteHistorique");
    const tableau = document.getElementById("tableauHistorique");

    if (!rechercheElement || !typeElement || !dateElement || !activiteElement || !tableau) {
        console.error("Impossible d'afficher l'historique : élément HTML manquant.");
        return;
    }

    const recherche = rechercheElement.value.trim().toLowerCase();
    const type = typeElement.value;
    const date = dateElement.value;
    const activite = activiteElement.value;

    const resultat = operations.filter(function(operation) {
        const texteRecherche = [
            operation.reference,
            operation.nom,
            operation.details,
            operation.type,
            libelleActivite(operation.activite || "non_classe")
        ].join(" ").toLowerCase();

        const correspondRecherche = texteRecherche.includes(recherche);
        const correspondType = type === "tous" || operation.type === type;
        const correspondActivite = activite === "toutes" || (operation.activite || "non_classe") === activite;

        const dateOperation = operation.date
            ? String(operation.date).slice(0, 10)
            : "";

        const correspondDate = !date || dateOperation === date;

        return correspondRecherche && correspondType && correspondActivite && correspondDate;
    });

    if (resultat.length === 0) {
        tableau.innerHTML = `
            <tr>
                <td colspan="8" class="history-empty">
                    Aucune opération trouvée.
                </td>
            </tr>
        `;
        return;
    }

    // Séparer visuellement les opérations par activité pour éviter les confusions.
    const ordreActivites = [
        "pharmacie", "boutique", "quincaillerie", "restaurant", "bar",
        "non_classe", "plusieurs"
    ];
    const groupes = new Map();
    resultat.forEach(function(operation) {
        const cle = operation.activite || "non_classe";
        if (!groupes.has(cle)) groupes.set(cle, []);
        groupes.get(cle).push(operation);
    });

    const activitesTriees = ordreActivites.filter(cle => groupes.has(cle));
    const lignes = [];

    activitesTriees.forEach(function(activiteGroupe) {
        const elements = groupes.get(activiteGroupe);
        lignes.push(`
            <tr class="history-activity-group">
                <td colspan="8" style="background:#eaf1f9;color:#173b67;font-weight:700;padding:12px;border-top:2px solid #cbd8e8;">
                    ${echapperHTML(libelleActivite(activiteGroupe))}
                    <span style="font-weight:400;color:#52657d;"> — ${elements.length} opération(s)</span>
                </td>
            </tr>
        `);

        elements.forEach(function(operation) {
            let libelle = "";
            let classe = "";
            switch (operation.type) {
                case "vente": libelle = "Vente"; classe = "badge-vente"; break;
                case "remboursement": libelle = "Remboursement"; classe = "badge-remboursement"; break;
                case "entree": libelle = "Entrée stock"; classe = "badge-entree"; break;
                case "sortie": libelle = "Sortie stock"; classe = "badge-sortie"; break;
                case "ajustement": libelle = "Ajustement"; classe = "badge-ajustement"; break;
            }
            const montantAffiche = operation.type === "vente" || operation.type === "remboursement"
                ? formaterArgent(operation.montant) : "-";

            lignes.push(`
                <tr>
                    <td>${echapperHTML(formaterDate(operation.date))}</td>
                    <td><span class="history-badge ${classe}">${libelle}</span></td>
                    <td>${echapperHTML(operation.reference)}</td>
                    <td>${echapperHTML(operation.nom)}</td>
                    <td>${echapperHTML(libelleActivite(operation.activite || "non_classe"))}</td>
                    <td>${echapperHTML(operation.quantite)}</td>
                    <td>${montantAffiche}</td>
                    <td>${echapperHTML(operation.details)}</td>
                </tr>
            `);
        });
    });

    tableau.innerHTML = lignes.join("");
}
