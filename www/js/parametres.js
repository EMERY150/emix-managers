
"use strict";

// ============================================
// EMIX MANAGER
// GESTION DES PARAMETRES
// ============================================

const CLE_PARAMETRES = "quincaillerie_parametres";
const CLE_IDENTIFIANTS = "emix_identifiants";

// ============================================
// INITIALISATION
// ============================================

document.addEventListener("DOMContentLoaded", initialiserParametres);

function initialiserParametres() {

    const formulaire = document.getElementById("settingsForm");

    if (formulaire && formulaire.dataset.initialise !== "oui") {

        formulaire.dataset.initialise = "oui";

        chargerParametres();

        formulaire.addEventListener("submit", enregistrerParametres);
    }

    const compteForm = document.getElementById("compteForm");

    if (compteForm && compteForm.dataset.initialise !== "oui") {

        compteForm.dataset.initialise = "oui";

        compteForm.addEventListener("submit", modifierIdentifiants);
    }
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

        deviseEtablissement: parametres.devise || "FBu",
        rcEtablissement: parametres.rc || "",
        bpEtablissement: parametres.bp || "",
        communeEtablissement: parametres.commune || "",
        assujettiTva: parametres.assujettiTva || "oui",
        tauxTva: parametres.tauxTva ?? 10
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

    const parametres = {

        nom: obtenirValeur("nomEtablissement"),

        telephone: obtenirValeur("telephoneEtablissement"),

        nif: obtenirValeur("nifEtablissement"),

        adresse: obtenirValeur("adresseEtablissement"),

        devise: obtenirValeur("deviseEtablissement") || "FBu",
        rc: obtenirValeur("rcEtablissement"),
        bp: obtenirValeur("bpEtablissement"),
        commune: obtenirValeur("communeEtablissement"),
        assujettiTva: obtenirValeur("assujettiTva") || "oui",
        tauxTva: Number(obtenirValeur("tauxTva")) || 0
    };

    if (!parametres.nom) {

        afficherMessage(
            "Veuillez saisir le nom de votre établissement.",
            "error"
        );

        return;
    }

    if (!parametres.devise) {

        afficherMessage(
            "Veuillez sélectionner une devise.",
            "error"
        );

        return;
    }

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

            console.error("Erreur de restauration :", erreurRestauration);
        }

        afficherMessage(
            "Impossible d'enregistrer les paramètres sur cet appareil.",
            "error"
        );
    }
}

// ============================================
// AFFICHER L'APERCU
// ============================================

function afficherApercu(parametres) {

    const valeurs = {

        apercuNom: parametres.nom || "Non configuré",

        apercuTelephone: parametres.telephone || "Non renseigné",

        apercuNif: parametres.nif || "Non renseigné",

        apercuAdresse: parametres.adresse || "Non renseignée",

        apercuDevise: parametres.devise || "FBu"
    };

    Object.entries(valeurs).forEach(([id, valeur]) => {

        const element = document.getElementById(id);

        if (element) {
            element.textContent = valeur;
        }
    });
}

// ============================================
// LIRE LES IDENTIFIANTS
// ============================================

function obtenirIdentifiants() {

    try {

        const donnees = localStorage.getItem(CLE_IDENTIFIANTS);

        if (donnees) {

            const identifiants = JSON.parse(donnees);

            if (
                identifiants &&
                identifiants.utilisateur &&
                identifiants.motDePasse
            ) {
                return identifiants;
            }
        }

    } catch (erreur) {

        console.error("Erreur de lecture des identifiants :", erreur);
    }

    return {
        utilisateur: "GUSTAVE",
        motDePasse: "12345678"
    };
}

// ============================================
// MODIFIER LE NOM ET LE MOT DE PASSE
// ============================================

function modifierIdentifiants(event) {

    event.preventDefault();

    const champUtilisateur =
        document.getElementById("nouvelUtilisateur");

    const champAncien =
        document.getElementById("ancienMotDePasse");

    const champNouveau =
        document.getElementById("nouveauMotDePasse");

    const champConfirmation =
        document.getElementById("confirmationMotDePasse");

    if (
        !champUtilisateur ||
        !champAncien ||
        !champNouveau ||
        !champConfirmation
    ) {
        afficherMessageCompte(
            "Formulaire de sécurité introuvable.",
            "error"
        );

        return;
    }

    const utilisateur = champUtilisateur.value.trim();

    const ancien = champAncien.value;

    const nouveau = champNouveau.value;

    const confirmation = champConfirmation.value;

    const identifiantsActuels = obtenirIdentifiants();

    // Vérifier les champs

    if (!utilisateur || !ancien || !nouveau || !confirmation) {

        afficherMessageCompte(
            "Veuillez remplir tous les champs.",
            "error"
        );

        return;
    }

    // Vérifier le mot de passe actuel

    if (ancien !== identifiantsActuels.motDePasse) {

        afficherMessageCompte(
            "Le mot de passe actuel est incorrect.",
            "error"
        );

        return;
    }

    // Vérifier la longueur du nouveau mot de passe

    if (nouveau.length < 8) {

        afficherMessageCompte(
            "Le nouveau mot de passe doit contenir au moins 8 caractères.",
            "error"
        );

        return;
    }

    // Vérifier la confirmation

    if (nouveau !== confirmation) {

        afficherMessageCompte(
            "Les deux nouveaux mots de passe ne correspondent pas.",
            "error"
        );

        return;
    }

    // Préparer les nouveaux identifiants

    const nouveauxIdentifiants = {

        utilisateur: utilisateur,

        motDePasse: nouveau
    };

    const anciennesDonnees =
        localStorage.getItem(CLE_IDENTIFIANTS);

    try {

        localStorage.setItem(
            CLE_IDENTIFIANTS,
            JSON.stringify(nouveauxIdentifiants)
        );

        const verification = JSON.parse(
            localStorage.getItem(CLE_IDENTIFIANTS)
        );

        if (
            verification.utilisateur !== utilisateur ||
            verification.motDePasse !== nouveau
        ) {
            throw new Error("Vérification des identifiants échouée.");
        }

        document.getElementById("compteForm").reset();

        afficherMessageCompte(
            "Identifiants modifiés avec succès. Utilisez-les à votre prochaine connexion.",
            "success"
        );

    } catch (erreur) {

        console.error("Erreur de modification :", erreur);

        // Restaurer les anciens identifiants

        try {

            if (anciennesDonnees === null) {

                localStorage.removeItem(CLE_IDENTIFIANTS);

            } else {

                localStorage.setItem(
                    CLE_IDENTIFIANTS,
                    anciennesDonnees
                );
            }

        } catch (erreurRestauration) {

            console.error("Erreur de restauration :", erreurRestauration);
        }

        afficherMessageCompte(
            "Impossible d'enregistrer les nouveaux identifiants.",
            "error"
        );
    }
}

// ============================================
// AFFICHER LES MESSAGES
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

function afficherMessageCompte(texte, type = "") {

    const message = document.getElementById("compteMessage");

    if (!message) return;

    message.textContent = texte;

    message.className = "settings-message";

    if (type) {
        message.classList.add(type);
    }
}

// ============================================
// REINITIALISER L'APERCU
// ============================================

function reinitialiserApercu() {

    chargerParametres();
}
