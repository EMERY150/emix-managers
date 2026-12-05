
document.addEventListener("DOMContentLoaded", initialiserSauvegarde);

const CLES_SAUVEGARDE = [
    "quincaillerie_produits",
    "quincaillerie_clients",
    "quincaillerie_ventes",
    "quincaillerie_remboursements",
    "quincaillerie_mouvements",
    "quincaillerie_parametres"
];

function initialiserSauvegarde() {
    document.getElementById("boutonSauvegarde")
        .addEventListener("click", creerSauvegarde);

    document.getElementById("boutonRestauration")
        .addEventListener("click", restaurerSauvegarde);
}

function lireValeur(cle) {
    const valeur = localStorage.getItem(cle);

    if (valeur === null) return [];

    return JSON.parse(valeur);
}

// ======================================
// CREATION DE LA SAUVEGARDE
// ======================================

function creerSauvegarde() {
    try {
        const donnees = {};

        CLES_SAUVEGARDE.forEach(cle => {
            donnees[cle] = lireValeur(cle);
        });

        const sauvegarde = {
            application: "QUINCAILLERIE MANAGER",
            version: 1,
            dateSauvegarde: new Date().toISOString(),
            donnees: donnees
        };

        const contenu = JSON.stringify(sauvegarde, null, 2);

        const fichier = new Blob(
            [contenu],
            { type: "application/json;charset=utf-8" }
        );

        const url = URL.createObjectURL(fichier);

        const lien = document.createElement("a");
        lien.href = url;

        const date = new Date().toISOString()
            .replace(/[:.]/g, "-");

        lien.download = `QUINCAILLERIE_SAUVEGARDE_${date}.json`;

        document.body.appendChild(lien);
        lien.click();
        lien.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

        afficherMessage(
            "Sauvegarde créée avec succès.",
            "success"
        );

    } catch (erreur) {
        console.error(erreur);

        afficherMessage(
            "Impossible de créer la sauvegarde. Vérifiez vos données.",
            "error"
        );
    }
}

// ======================================
// VALIDATION DE LA SAUVEGARDE
// ======================================

function validerSauvegarde(objet) {
    if (!objet || typeof objet !== "object") return false;

    if (objet.application !== "QUINCAILLERIE MANAGER") {
        return false;
    }

    if (!objet.donnees || typeof objet.donnees !== "object") {
        return false;
    }

    return CLES_SAUVEGARDE.every(cle => {
        if (!Object.prototype.hasOwnProperty.call(objet.donnees, cle)) {
            return false;
        }

        const valeur = objet.donnees[cle];

        if (cle === "quincaillerie_parametres") {
            return valeur !== null &&
                typeof valeur === "object" &&
                !Array.isArray(valeur);
        }

        return Array.isArray(valeur);
    });
}

// ======================================
// RESTAURATION
// ======================================

async function restaurerSauvegarde() {
    const input = document.getElementById("fichierSauvegarde");

    if (!input.files || !input.files[0]) {
        afficherMessage(
            "Sélectionnez d'abord un fichier de sauvegarde.",
            "error"
        );
        return;
    }

    try {
        const contenu = await input.files[0].text();
        const sauvegarde = JSON.parse(contenu);

        if (!validerSauvegarde(sauvegarde)) {
            afficherMessage(
                "Ce fichier n'est pas une sauvegarde valide.",
                "error"
            );
            return;
        }

        const confirmation = confirm(
            "ATTENTION !\n\n" +
            "La restauration remplacera toutes les données actuelles.\n\n" +
            "Voulez-vous vraiment continuer ?"
        );

        if (!confirmation) return;

        const anciennesValeurs = {};

        CLES_SAUVEGARDE.forEach(cle => {
            anciennesValeurs[cle] = localStorage.getItem(cle);
        });

        try {
            CLES_SAUVEGARDE.forEach(cle => {
                localStorage.setItem(
                    cle,
                    JSON.stringify(sauvegarde.donnees[cle])
                );
            });

        } catch (erreur) {
            CLES_SAUVEGARDE.forEach(cle => {
                try {
                    const ancienne = anciennesValeurs[cle];

                    if (ancienne === null) {
                        localStorage.removeItem(cle);
                    } else {
                        localStorage.setItem(cle, ancienne);
                    }
                } catch (restaurationErreur) {
                    console.error(restaurationErreur);
                }
            });

            throw erreur;
        }

        afficherMessage(
            "Restauration réussie. Rechargez l'application.",
            "success"
        );

        input.value = "";

    } catch (erreur) {
        console.error(erreur);

        afficherMessage(
            "Erreur : fichier illisible ou restauration impossible.",
            "error"
        );
    }
}

// ======================================
// MESSAGE
// ======================================

function afficherMessage(message, type) {
    const element = document.getElementById("messageSauvegarde");

    element.textContent = message;
    element.style.color =
        type === "success" ? "green" : "red";
}
