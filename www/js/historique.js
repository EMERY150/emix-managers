
document.addEventListener("DOMContentLoaded", initialiserHistorique);

let operations = [];

// ========================================
// INITIALISATION
// ========================================

function initialiserHistorique() {

    document.getElementById("rechercheHistorique")
        .addEventListener("input", afficherHistorique);

    document.getElementById("typeHistorique")
        .addEventListener("change", afficherHistorique);

    document.getElementById("dateHistorique")
        .addEventListener("change", afficherHistorique);

    chargerHistorique();
}

// ========================================
// LECTURE DU STOCKAGE
// ========================================

function lireStockage(cle) {

    try {

        const donnees = JSON.parse(
            localStorage.getItem(cle)
        );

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

// ========================================
// CHARGER LES OPERATIONS
// ========================================

function chargerHistorique() {

    operations = [];

    const ventes = lireStockage("quincaillerie_ventes");

    const remboursements = lireStockage(
        "quincaillerie_remboursements"
    );

    const mouvements = lireStockage(
        "quincaillerie_mouvements"
    );

    // ------------------------------------
    // VENTES
    // ------------------------------------

    ventes.forEach(function(vente) {

        operations.push({

            date: vente.date,

            type: "vente",

            reference: vente.numero || "-",

            nom: vente.client || "Client comptant",

            quantite: "-",

            montant: convertirNombre(vente.montantTotal),

            details:
                "PayÃ© : " + formaterArgent(vente.montantPaye) +
                " | Reste : " + formaterArgent(vente.resteAPayer)
        });
    });

    // ------------------------------------
    // REMBOURSEMENTS
    // ------------------------------------

    remboursements.forEach(function(paiement) {

        operations.push({

            date: paiement.date,

            type: "remboursement",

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

        const typeOriginal = String(
            mouvement.type || ""
        ).toLowerCase();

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

            reference: mouvement.codeProduit || "-",

            nom: mouvement.produitNom || "-",

            quantite: convertirNombre(mouvement.quantite),

            montant: 0,

            details:
                mouvement.motif ||
                "Mouvement de stock"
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

    const remboursements = lireStockage(
        "quincaillerie_remboursements"
    );

    const totalVentes = ventes.reduce(function(total, vente) {

        return total + convertirNombre(vente.montantTotal);

    }, 0);

    const totalRemboursements = remboursements.reduce(
        function(total, paiement) {

            return total + convertirNombre(paiement.montant);

        },
        0
    );

    document.getElementById("nombreOperations").textContent =
        operations.length;

    document.getElementById("totalHistoriqueVentes").textContent =
        formaterArgent(totalVentes);

    document.getElementById("totalHistoriqueRemboursements").textContent =
        formaterArgent(totalRemboursements);
}

// ========================================
// AFFICHER L'HISTORIQUE
// ========================================

function afficherHistorique() {

    const recherche = document.getElementById(
        "rechercheHistorique"
    ).value.trim().toLowerCase();

    const type = document.getElementById(
        "typeHistorique"
    ).value;

    const date = document.getElementById(
        "dateHistorique"
    ).value;

    const resultat = operations.filter(function(operation) {

        const texteRecherche = [

            operation.reference,

            operation.nom,

            operation.details,

            operation.type

        ].join(" ").toLowerCase();

        const correspondRecherche =
            texteRecherche.includes(recherche);

        const correspondType =
            type === "tous" || operation.type === type;

        const dateOperation = operation.date
            ? String(operation.date).slice(0, 10)
            : "";

        const correspondDate =
            !date || dateOperation === date;

        return correspondRecherche &&
            correspondType &&
            correspondDate;
    });

    const tableau = document.getElementById(
        "tableauHistorique"
    );

    if (resultat.length === 0) {

        tableau.innerHTML = `
            <tr>
                <td colspan="7" class="history-empty">
                    Aucune opÃ©ration trouvÃ©e.
                </td>
            </tr>
        `;

        return;
    }

    tableau.innerHTML = resultat.map(function(operation) {

        let libelle = "";
        let classe = "";

        switch (operation.type) {

            case "vente":

                libelle = "Vente";
                classe = "badge-vente";

                break;

            case "remboursement":

                libelle = "Remboursement";
                classe = "badge-remboursement";

                break;

            case "entree":

                libelle = "EntrÃ©e stock";
                classe = "badge-entree";

                break;

            case "sortie":

                libelle = "Sortie stock";
                classe = "badge-sortie";

                break;

            case "ajustement":

                libelle = "Ajustement";
                classe = "badge-ajustement";

                break;
        }

        const montantAffiche =
            operation.type === "vente" ||
            operation.type === "remboursement"
                ? formaterArgent(operation.montant)
                : "-";

        return `
            <tr>

                <td>
                    ${echapperHTML(formaterDate(operation.date))}
                </td>

                <td>
                    <span class="history-badge ${classe}">
                        ${libelle}
                    </span>
                </td>

                <td>
                    ${echapperHTML(operation.reference)}
                </td>

                <td>
                    ${echapperHTML(operation.nom)}
                </td>

                <td>
                    ${echapperHTML(operation.quantite)}
                </td>

                <td>
                    ${montantAffiche}
                </td>

                <td>
                    ${echapperHTML(operation.details)}
                </td>

            </tr>
        `;

    }).join("");
}

