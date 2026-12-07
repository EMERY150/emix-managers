
document.addEventListener("DOMContentLoaded", chargerDashboard);
window.addEventListener("pageshow", chargerDashboard);

// ========================================
// CHARGEMENT DU TABLEAU DE BORD
// ========================================

function chargerDashboard() {

    afficherDateActuelle();

    afficherStatistiquesProduits();
    afficherStatistiquesVentes();
    afficherStatistiquesDettes();
    afficherStatistiquesClients();
}

// ========================================
// LECTURE SECURISEE DES DONNEES
// ========================================

function lireDonnees(cle) {

    try {

        const donnees = JSON.parse(
            localStorage.getItem(cle)
        );

        return Array.isArray(donnees) ? donnees : [];

    } catch (erreur) {

        console.error(
            "Erreur de lecture :",
            cle,
            erreur
        );

        return [];
    }
}

// ========================================
// FORMATAGE DES MONTANTS
// ========================================

function formaterMontant(montant) {

    return Number(montant || 0).toLocaleString("fr-FR") + " FBu";
}

// ========================================
// DATE ACTUELLE
// ========================================

function afficherDateActuelle() {

    const element =
        document.getElementById("currentDate") ||
        document.getElementById("dateActuelle");

    if (element) {

        element.textContent =
            new Date().toLocaleDateString("fr-FR", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric"
            });
    }
}

// ========================================
// 1. STATISTIQUES DES PRODUITS
// ========================================

function afficherStatistiquesProduits() {

    const produits =
        lireDonnees("quincaillerie_produits");

    const totalProduits = produits.length;

    const produitsEnAlerte = produits.filter(function(produit) {

        const quantite =
            Number(produit.quantite) || 0;

        const seuil =
            Number(produit.stockMinimum) || 0;

        return quantite <= seuil;
    });

    mettreAJour("totalProduits", totalProduits);

    mettreAJour(
        "stockFaible",
        produitsEnAlerte.length
    );

    // Message de surveillance du stock

    const alerte = document.getElementById("stockAlert");

    if (alerte) {

        if (produitsEnAlerte.length > 0) {

            alerte.textContent =
                produitsEnAlerte.length +
                " produit(s) nécessitent une vérification du stock.";

        } else {

            alerte.textContent =
                "Aucune alerte de stock actuellement.";

        }
    }
}

// ========================================
// 2. STATISTIQUES DES VENTES
// ========================================

function afficherStatistiquesVentes() {

    const ventes =
        lireDonnees("quincaillerie_ventes");

    const aujourdHui = new Date();

    const annee = aujourdHui.getFullYear();

    const mois = String(
        aujourdHui.getMonth() + 1
    ).padStart(2, "0");

    const jour = String(
        aujourdHui.getDate()
    ).padStart(2, "0");

    const dateDuJour =
        `${annee}-${mois}-${jour}`;

    // Ventes du jour

    const ventesDuJour = ventes.filter(function(vente) {

        if (!vente.date) {
            return false;
        }

        return String(vente.date).substring(0, 10) === dateDuJour;
    });

    // Montant total des ventes du jour

    const montantVentesJour =
        ventesDuJour.reduce(function(total, vente) {

            return total +
                (Number(vente.montantTotal) || 0);

        }, 0);

    // Chiffre d'affaires total

    const chiffreAffaires =
        ventes.reduce(function(total, vente) {

            return total +
                (Number(vente.montantTotal) || 0);

        }, 0);

    // Montant payé sur toutes les ventes

    const montantPaye =
        ventes.reduce(function(total, vente) {

            return total +
                (Number(vente.montantPaye) || 0);

        }, 0);

    mettreAJour(
        "ventesJour",
        formaterMontant(montantVentesJour)
    );

    mettreAJour(
        "totalVentes",
        formaterMontant(chiffreAffaires)
    );

    // Élément facultatif

    mettreAJour(
        "montantEncaisse",
        formaterMontant(montantPaye)
    );
}

// ========================================
// 3. STATISTIQUES DES DETTES CLIENTS
// ========================================

function afficherStatistiquesDettes() {

    const ventes =
        lireDonnees("quincaillerie_ventes");

    const totalDettes =
        ventes.reduce(function(total, vente) {

            return total + Math.max(
                0,
                Number(vente.resteAPayer) || 0
            );

        }, 0);

    mettreAJour(
        "totalDettes",
        formaterMontant(totalDettes)
    );
}

// ========================================
// 4. STATISTIQUES DES CLIENTS
// ========================================

function afficherStatistiquesClients() {

    const clients =
        lireDonnees("quincaillerie_clients");

    mettreAJour(
        "totalClients",
        clients.length
    );
}

// ========================================
// FONCTION GENERALE D'AFFICHAGE
// ========================================

function mettreAJour(id, valeur) {

    const element =
        document.getElementById(id);

    if (element) {

        element.textContent = valeur;
    }
}
