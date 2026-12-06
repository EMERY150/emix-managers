
"use strict";

// ============================================
// EMIX MANAGER
// GESTION DE LA CONNEXION
// ============================================

// Initialisation Android avec Cordova
document.addEventListener(
    "deviceready",
    initialiserApplication,
    false
);

// Initialisation dans le navigateur
if (!window.cordova) {
    document.addEventListener(
        "DOMContentLoaded",
        initialiserApplication,
        false
    );
}

// ============================================
// INITIALISATION
// ============================================

function initialiserApplication() {

    console.log("EMIX MANAGER est prÃªte.");

    configurerConnexion();
}

// ============================================
// CONFIGURATION DU FORMULAIRE
// ============================================

function configurerConnexion() {

    const formulaire = document.getElementById("loginForm");

    if (!formulaire) {
        return;
    }

    // EmpÃªcher une double initialisation
    if (formulaire.dataset.initialise === "oui") {
        return;
    }

    formulaire.dataset.initialise = "oui";

    formulaire.addEventListener("submit", traiterConnexion);
}

// ============================================
// TRAITEMENT DE LA CONNEXION
// ============================================

function traiterConnexion(event) {

    event.preventDefault();

    const champUtilisateur =
        document.getElementById("username");

    const champMotDePasse =
        document.getElementById("password");

    const message =
        document.getElementById("message");

    const bouton =
        document.getElementById("loginButton");

    if (!champUtilisateur || !champMotDePasse || !message) {
        console.error("Ã‰lÃ©ments du formulaire introuvables.");
        return;
    }

    const utilisateur = champUtilisateur.value.trim();
    const motDePasse = champMotDePasse.value;

    // RÃ©initialiser le message
    message.textContent = "";
    message.className = "message";

    // VÃ©rification des champs
    if (!utilisateur || !motDePasse) {

        afficherMessage(
            "Veuillez remplir tous les champs.",
            "error"
        );

        return;
    }

    // ========================================
    // IDENTIFIANTS ACTUELS
    // ========================================

    const utilisateurCorrect = "GUSTAVE";
    const motDePasseCorrect = "12345678";

    // ========================================
    // VÃ‰RIFICATION
    // ========================================

    if (
        utilisateur === utilisateurCorrect &&
        motDePasse === motDePasseCorrect
    ) {

        afficherMessage(
            "Connexion rÃ©ussie.",
            "success"
        );

        if (bouton) {
            bouton.disabled = true;
            bouton.textContent = "CONNEXION...";
        }

        // AccÃ©der au tableau de bord
        window.location.replace("dashboard.html");

    } else {

        afficherMessage(
            "Nom d'utilisateur ou mot de passe incorrect.",
            "error"
        );

        // Effacer le mot de passe
        champMotDePasse.value = "";
        champMotDePasse.focus();

    }
}

// ============================================
// AFFICHAGE DES MESSAGES
// ============================================

function afficherMessage(texte, type) {

    const message = document.getElementById("message");

    if (!message) {
        return;
    }

    message.textContent = texte;
    message.className = "message " + type;
}

