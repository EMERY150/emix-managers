
"use strict";

// ============================================
// QUINCAILLERIE MANAGER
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
        console.error("Formulaire des paramètres introuvable.");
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

        console.error("Erreur de lecture des paramètres :", erreur);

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

    // Vérifier le nom de l'établissement

    if (!parametres.nom) {

        afficherMessage(
            "Veuillez saisir le nom de votre quincaillerie.",
            "error"
        );

        return;
    }

    // Vérifier la devise

    if (!parametres.devise) {

        afficherMessage(
            "Veuillez sélectionner une devise.",
            "error"
        );

        return;
    }

    // Conserver les anciennes données en cas d'erreur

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
            throw new Error("Vérification de sauvegarde échouée.");
        }

        afficherApercu(parametres);

        afficherMessage(
            "Les paramètres ont été enregistrés avec succès.",
            "success"
        );

    } catch (erreur) {

        console.error("Erreur d'enregistrement :", erreur);

        // Restaurer les anciennes données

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
                "Erreur de restauration des paramètres :",
                erreurRestauration
            );
        }

        afficherMessage(
            "Impossible d'enregistrer les paramètres sur cet appareil.",
            "error"
        );
    }
}

// ============================================
// AFFICHER L'APERÇU
// ============================================

function afficherApercu(parametres) {

    const valeurs = {

        apercuNom:
            parametres.nom || "Non configuré",

        apercuTelephone:
            parametres.telephone || "Non renseigné",

        apercuNif:
            parametres.nif || "Non renseigné",

        apercuAdresse:
            parametres.adresse || "Non renseignée",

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
// REINITIALISER L'APERÇU
// ============================================

function reinitialiserApercu() {

    chargerParametres();
}
