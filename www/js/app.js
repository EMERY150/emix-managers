
document.addEventListener("deviceready", initialiserApplication, false);

function initialiserApplication() {
    console.log("QUINCAILLERIE MANAGER est prête.");
    configurerConnexion();
}

// Permet aussi de tester l'interface dans un navigateur
if (!window.cordova) {
    document.addEventListener("DOMContentLoaded", function () {
        configurerConnexion();
    });
}

function configurerConnexion() {

    const formulaire = document.getElementById("loginForm");

    if (!formulaire || formulaire.dataset.initialise) {
        return;
    }

    formulaire.dataset.initialise = "oui";

    formulaire.addEventListener("submit", function (event) {
        event.preventDefault();

        const utilisateur =
            document.getElementById("username").value.trim();

        const motDePasse =
            document.getElementById("password").value;

        const message = document.getElementById("message");

        if (!utilisateur || !motDePasse) {
            message.textContent = "Veuillez remplir tous les champs.";
            return;
        }

        message.textContent =
            "Interface prête. Authentification à configurer avec SQLite.";
    });
}
