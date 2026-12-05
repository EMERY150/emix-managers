
"use strict";

// ============================================
// QUINCAILLERIE MANAGER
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

    console.log("QUINCAILLERIE MANAGER est prête.");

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

    // Empêcher une double initialisation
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
        console.error("Éléments du formulaire introuvables.");
        return;
    }

    const utilisateur = champUtilisateur.value.trim();
    const motDePasse = champMotDePasse.value;

    // Réinitialiser le message
    message.textContent = "";
    message.className = "message";

    // Vérification des champs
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
    // VÉRIFICATION
    // ========================================

    if (
        utilisateur === utilisateurCorrect &&
        motDePasse === motDePasseCorrect
    ) {

        afficherMessage(
            "Connexion réussie.",
            "success"
        );

        if (bouton) {
            bouton.disabled = true;
            bouton.textContent = "CONNEXION...";
        }

        // Accéder au tableau de bord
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
