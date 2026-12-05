
document.addEventListener("deviceready", initialiserApplication, false);

function initialiserApplication() {
    configurerConnexion();
}

// Fonctionnement dans le navigateur
if (!window.cordova) {
    document.addEventListener("DOMContentLoaded", configurerConnexion);
}

function configurerConnexion() {
    const formulaire = document.getElementById("loginForm");

    if (!formulaire || formulaire.dataset.initialise) {
        return;
    }

    formulaire.dataset.initialise = "oui";

    formulaire.addEventListener("submit", function (event) {
        event.preventDefault();

        const utilisateur = document
            .getElementById("username")
            .value.trim();

        const motDePasse = document
            .getElementById("password")
            .value;

        const message = document.getElementById("message");
        const bouton = document.getElementById("loginButton");

        if (!utilisateur || !motDePasse) {
            message.textContent = "Veuillez remplir tous les champs.";
            return;
        }

        // Identifiants de connexion
        const utilisateurCorrect = "GUSTAVE";
        const motDePasseCorrect = "12345678";

        if (
            utilisateur === utilisateurCorrect &&
            motDePasse === motDePasseCorrect
        ) {
            message.textContent = "Connexion réussie.";

            if (bouton) {
                bouton.disabled = true;
            }

            window.location.href = "dashboard.html";

        } else {
            message.textContent =
                "Nom d'utilisateur ou mot de passe incorrect.";
        }
    });
}
