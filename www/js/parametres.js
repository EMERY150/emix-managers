
"use strict";

// ============================================
// EMIX MANAGER
// GESTION DES PARAMETRES
// ============================================

const CLE_PARAMETRES = "quincaillerie_parametres";

// ============================================
// INITIALISATION
// ============================================

document.addEventListener("DOMContentLoaded", initialiserParametres);

function initialiserParametres() {

    const formulaire = document.getElementById("settingsForm");

    if (!formulaire) {
        console.error("Formulaire des paramÃ¨tres introuvable.");
        return;
    }

    if (formulaire.dataset.initialise === "oui") {
        return;
    }

    formulaire.dataset.initialise = "oui";

    chargerParametres();

    formulaire.addEventListener("submit", enregistrerParametres);
}

// ============================================
// LIRE LES PARAMETRES
// ============================================

function lireParametres() {

    try {

        const donnees = localStorage.getItem(CLE_PARAMETRES);

        if (!donnees) return {};

        const parametres = JSON.parse(donnees);

        if (
            !parametres ||
            typeof parametres !== "object" ||
            Array.isArray(parametres)
        ) {
            return {};
        }

        return parametres;

    } catch (erreur) {

        console.error("Erreur de lecture des paramÃ¨tres :", erreur);

        return {};
    }
}

// ============================================
// CHARGER LES PARAMETRES
// ============================================

function chargerParametres() {

    const parametres = lireParametres();

    const champs = {
        nomEtablissement: parametres.nom || "",
        telephoneEtablissement: parametres.telephone || "",
        nifEtablissement: parametres.nif || "",
        adresseEtablissement: parametres.adresse || "",
        deviseEtablissement: parametres.devise || "FBu"
    };

    Object.entries(champs).forEach(([id, valeur]) => {

        const champ = document.getElementById(id);

        if (champ) {
            champ.value = valeur;
        }
    });

    afficherApercu(parametres);

    afficherMessage("", "");
}

// ============================================
// ENREGISTRER LES PARAMETRES
// ============================================

function enregistrerParametres(event) {

    event.preventDefault();

    const obtenirValeur = id => {

        const champ = document.getElementById(id);

        return champ ? champ.value.trim() : "";
    };

    const champDevise = document.getElementById("deviseEtablissement");

    const parametres = {

        nom: obtenirValeur("nomEtablissement"),

        telephone: obtenirValeur("telephoneEtablissement"),

        nif: obtenirValeur("nifEtablissement"),

        adresse: obtenirValeur("adresseEtablissement"),

        devise: champDevise ? champDevise.value : "FBu"
    };

    // VÃ©rifier le nom de l'Ã©tablissement

    if (!parametres.nom) {

        afficherMessage(
            "Veuillez saisir le nom de votre établissement.",
            "error"
        );

        return;
    }

    // VÃ©rifier la devise

    if (!parametres.devise) {

        afficherMessage(
            "Veuillez sÃ©lectionner une devise.",
            "error"
        );

        return;
    }

    // Conserver les anciennes donnÃ©es en cas d'erreur

    const anciennesDonnees = localStorage.getItem(CLE_PARAMETRES);

    try {

        localStorage.setItem(
            CLE_PARAMETRES,
            JSON.stringify(parametres)
        );

        const verification = JSON.parse(
            localStorage.getItem(CLE_PARAMETRES)
        );

        if (
            !verification ||
            verification.nom !== parametres.nom ||
            verification.devise !== parametres.devise
        ) {
            throw new Error("VÃ©rification de sauvegarde Ã©chouÃ©e.");
        }

        afficherApercu(parametres);

        afficherMessage(
            "Les paramÃ¨tres ont Ã©tÃ© enregistrÃ©s avec succÃ¨s.",
            "success"
        );

    } catch (erreur) {

        console.error("Erreur d'enregistrement :", erreur);

        // Restaurer les anciennes donnÃ©es

        try {

            if (anciennesDonnees === null) {

                localStorage.removeItem(CLE_PARAMETRES);

            } else {

                localStorage.setItem(
                    CLE_PARAMETRES,
                    anciennesDonnees
                );
            }

        } catch (erreurRestauration) {

            console.error(
                "Erreur de restauration des paramÃ¨tres :",
                erreurRestauration
            );
        }

        afficherMessage(
            "Impossible d'enregistrer les paramÃ¨tres sur cet appareil.",
            "error"
        );
    }
}

// ============================================
// AFFICHER L'APERÃ‡U
// ============================================

function afficherApercu(parametres) {

    const valeurs = {

        apercuNom:
            parametres.nom || "Non configurÃ©",

        apercuTelephone:
            parametres.telephone || "Non renseignÃ©",

        apercuNif:
            parametres.nif || "Non renseignÃ©",

        apercuAdresse:
            parametres.adresse || "Non renseignÃ©e",

        apercuDevise:
            parametres.devise || "FBu"
    };

    Object.entries(valeurs).forEach(([id, valeur]) => {

        const element = document.getElementById(id);

        if (element) {
            element.textContent = valeur;
        }
    });
}

// ============================================
// AFFICHER UN MESSAGE
// ============================================

function afficherMessage(texte, type = "") {

    const message = document.getElementById("settingsMessage");

    if (!message) return;

    message.textContent = texte;

    message.className = "settings-message";

    if (type) {
        message.classList.add(type);
    }
}

// ============================================
// REINITIALISER L'APERÃ‡U
// ============================================

function reinitialiserApercu() {

    chargerParametres();
}

