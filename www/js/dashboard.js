
"use strict";

/* ============================================
   EMIX MANAGER
   TABLEAU DE BORD - DASHBOARD.JS
   ============================================ */


/* ============================================
   INITIALISATION
   ============================================ */

document.addEventListener("DOMContentLoaded", function () {
    chargerDashboard();
});

window.addEventListener("pageshow", function () {
    chargerDashboard();
});

window.addEventListener("focus", function () {
    chargerDashboard();
});

document.addEventListener("visibilitychange", function () {

    if (!document.hidden) {
        chargerDashboard();
    }

});


/* ============================================
   CHARGEMENT DU TABLEAU DE BORD
   ============================================ */

function chargerDashboard() {

    afficherDateActuelle();

    afficherStatistiquesProduits();

    afficherStatistiquesVentes();

    afficherStatistiquesDettes();

    afficherStatistiquesClients();

}


/* ============================================
   LECTURE SECURISEE DES DONNEES
   ============================================ */

function lireDonnees(cle) {

    try {

        const contenu = localStorage.getItem(cle);

        if (!contenu) {
            return [];
        }

        const donnees = JSON.parse(contenu);

        return Array.isArray(donnees) ? donnees : [];

    } catch (erreur) {

        console.error(
            "EMIX MANAGER - Erreur de lecture :",
            cle,
            erreur
        );

        return [];

    }

}


/* ============================================
   CONVERSION NUMERIQUE
   ============================================ */

function nombre(valeur) {

    const resultat = Number(valeur);

    return Number.isFinite(resultat) ? resultat : 0;

}


/* ============================================
   FORMATAGE DES MONTANTS
   ============================================ */

function formaterMontant(montant) {

    return nombre(montant).toLocaleString("fr-FR") + " FBu";

}


/* ============================================
   MISE A JOUR DES ELEMENTS HTML
   ============================================ */

function mettreAJour(id, valeur) {

    const element = document.getElementById(id);

    if (element) {

        element.textContent = valeur;

    }

}


/* ============================================
   DATE ACTUELLE
   ============================================ */

function afficherDateActuelle() {

    const element =
        document.getElementById("currentDate") ||
        document.getElementById("dateActuelle");

    if (!element) {
        return;
    }

    element.textContent =
        new Date().toLocaleDateString("fr-FR", {

            weekday: "long",

            year: "numeric",

            month: "long",

            day: "numeric"

        });

}


/* ============================================
   DATE AU FORMAT YYYY-MM-DD
   ============================================ */

function obtenirDateLocale(date) {

    const annee = date.getFullYear();

    const mois = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const jour = String(
        date.getDate()
    ).padStart(2, "0");

    return annee + "-" + mois + "-" + jour;

}


/* ============================================
   1. STATISTIQUES DES PRODUITS
   ============================================ */

function afficherStatistiquesProduits() {

    const produits =
        lireDonnees("quincaillerie_produits");

    const totalProduits = produits.length;

    const produitsEnAlerte = produits.filter(function (produit) {

        const quantite =
            nombre(produit.quantite);

        const seuil =
            nombre(produit.stockMinimum);

        return quantite <= seuil;

    });

    mettreAJour(
        "totalProduits",
        totalProduits
    );

    mettreAJour(
        "stockFaible",
        produitsEnAlerte.length
    );


    /* MESSAGE DE SURVEILLANCE DU STOCK */

    const alerte =
        document.getElementById("stockAlert");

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


/* ============================================
   2. STATISTIQUES DES VENTES
   ============================================ */

function afficherStatistiquesVentes() {

    const ventes =
        lireDonnees("quincaillerie_ventes");

    const dateDuJour =
        obtenirDateLocale(new Date());


    /* VENTES DU JOUR */

    const ventesDuJour = ventes.filter(function (vente) {

        if (!vente.date) {
            return false;
        }

        /*
         * Les ventes sont enregistrées en heure UTC (toISOString).
         * On les convertit en date locale pour comparer au jour actuel.
         */

        const dateLocaleVente = new Date(vente.date);

        if (Number.isNaN(dateLocaleVente.getTime())) {
            return String(vente.date).substring(0, 10) === dateDuJour;
        }

        return obtenirDateLocale(dateLocaleVente) === dateDuJour;

    });


    /* MONTANT DES VENTES DU JOUR */

    const montantVentesJour =
        ventesDuJour.reduce(function (total, vente) {

            return total + nombre(vente.montantTotal);

        }, 0);


    /* CHIFFRE D'AFFAIRES TOTAL */

    const chiffreAffaires =
        ventes.reduce(function (total, vente) {

            return total + nombre(vente.montantTotal);

        }, 0);


    /* TOTAL ENCAISSE */

    const montantPaye =
        ventes.reduce(function (total, vente) {

            return total + nombre(vente.montantPaye);

        }, 0);


    /* AFFICHAGE */

    mettreAJour(
        "ventesJour",
        formaterMontant(montantVentesJour)
    );

    mettreAJour(
        "totalVentes",
        formaterMontant(chiffreAffaires)
    );

    mettreAJour(
        "montantEncaisse",
        formaterMontant(montantPaye)
    );

}


/* ============================================
   3. STATISTIQUES DES DETTES
   ============================================ */

function afficherStatistiquesDettes() {

    const ventes =
        lireDonnees("quincaillerie_ventes");

    const remboursements =
        lireDonnees("quincaillerie_remboursements");


    /* CALCUL DES REMBOURSEMENTS PAR VENTE */

    const remboursementsParVente = {};

    remboursements.forEach(function (remboursement) {

        const idVente =
            remboursement.venteId ||
            remboursement.idVente;

        if (!idVente) {
            return;
        }

        if (!remboursementsParVente[idVente]) {

            remboursementsParVente[idVente] = 0;

        }

        remboursementsParVente[idVente] +=
            nombre(
                remboursement.montant ||
                remboursement.montantRembourse
            );

    });


    /* CALCUL DES DETTES RESTANTES */

    const totalDettes =
        ventes.reduce(function (total, vente) {

            let reste = nombre(vente.resteAPayer);

            /*
             * Si resteAPayer n'est pas disponible,
             * calcul à partir des montants de la vente.
             */

            if (
                vente.resteAPayer === undefined ||
                vente.resteAPayer === null
            ) {

                const montantTotal =
                    nombre(vente.montantTotal);

                const montantPaye =
                    nombre(vente.montantPaye);

                reste = Math.max(
                    0,
                    montantTotal - montantPaye
                );

            }

            /*
             * Ne pas soustraire deux fois les remboursements
             * si resteAPayer est déjà actualisé par l'application.
             */

            return total + Math.max(0, reste);

        }, 0);


    mettreAJour(
        "totalDettes",
        formaterMontant(totalDettes)
    );

}


/* ============================================
   4. STATISTIQUES DES CLIENTS
   ============================================ */

function afficherStatistiquesClients() {

    const clients =
        lireDonnees("quincaillerie_clients");

    mettreAJour(
        "totalClients",
        clients.length
    );

}


/* ============================================
   5. STATISTIQUES SUPPLEMENTAIRES
   ============================================ */

function afficherStatistiquesSupplementaires() {

    const ventes =
        lireDonnees("quincaillerie_ventes");

    const remboursements =
        lireDonnees("quincaillerie_remboursements");


    /* TOTAL DES REMBOURSEMENTS */

    const totalRemboursements =
        remboursements.reduce(function (total, remboursement) {

            return total + nombre(
                remboursement.montant ||
                remboursement.montantRembourse
            );

        }, 0);


    /* NOMBRE DE VENTES */

    mettreAJour(
        "nombreVentes",
        ventes.length
    );


    /* TOTAL DES REMBOURSEMENTS */

    mettreAJour(
        "totalRemboursements",
        formaterMontant(totalRemboursements)
    );

}


/* ============================================
   6. ACTUALISATION GENERALE
   ============================================ */

function actualiserDashboard() {

    chargerDashboard();

    afficherStatistiquesSupplementaires();

}


/* ============================================
   FIN DU FICHIER
   EMIX MANAGER
   ============================================ */
