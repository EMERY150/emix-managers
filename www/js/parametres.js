
const CLE_PARAMETRES = "quincaillerie_parametres";

document.addEventListener("DOMContentLoaded", function() {

    chargerParametres();

    const formulaire = document.getElementById("settingsForm");

    formulaire.addEventListener("submit", enregistrerParametres);

});

// CHARGER LES PARAMETRES ENREGISTRES
function chargerParametres() {

    let parametres = {};

    try {
        parametres = JSON.parse(
            localStorage.getItem(CLE_PARAMETRES)
        ) || {};
    } catch (erreur) {
        console.error("Erreur de lecture des paramètres :", erreur);
    }

    document.getElementById("nomEtablissement").value =
        parametres.nom || "";

    document.getElementById("telephoneEtablissement").value =
        parametres.telephone || "";

    document.getElementById("nifEtablissement").value =
        parametres.nif || "";

    document.getElementById("adresseEtablissement").value =
        parametres.adresse || "";

    document.getElementById("deviseEtablissement").value =
        parametres.devise || "FBu";

    afficherApercu(parametres);

    afficherMessage("", "");
}

// ENREGISTRER LES PARAMETRES
function enregistrerParametres(event) {

    event.preventDefault();

    const parametres = {

        nom: document.getElementById("nomEtablissement")
            .value.trim(),

        telephone: document.getElementById("telephoneEtablissement")
            .value.trim(),

        nif: document.getElementById("nifEtablissement")
            .value.trim(),

        adresse: document.getElementById("adresseEtablissement")
            .value.trim(),

        devise: document.getElementById("deviseEtablissement")
            .value
    };

    if (parametres.nom === "") {
        afficherMessage(
            "Veuillez saisir le nom de votre quincaillerie.",
            "error"
        );
        return;
    }

    try {

        localStorage.setItem(
            CLE_PARAMETRES,
            JSON.stringify(parametres)
        );

        afficherApercu(parametres);

        afficherMessage(
            "Les paramètres ont été enregistrés avec succès.",
            "success"
        );

    } catch (erreur) {

        console.error("Erreur d'enregistrement :", erreur);

        afficherMessage(
            "Impossible d'enregistrer les paramètres sur cet appareil.",
            "error"
        );
    }
}

// AFFICHER L'APERÇU
function afficherApercu(parametres) {

    document.getElementById("apercuNom").textContent =
        parametres.nom || "Non configuré";

    document.getElementById("apercuTelephone").textContent =
        parametres.telephone || "Non renseigné";

    document.getElementById("apercuNif").textContent =
        parametres.nif || "Non renseigné";

    document.getElementById("apercuAdresse").textContent =
        parametres.adresse || "Non renseignée";

    document.getElementById("apercuDevise").textContent =
        parametres.devise || "FBu";
}

// AFFICHER UN MESSAGE
function afficherMessage(texte, type) {

    const message = document.getElementById("settingsMessage");

    message.textContent = texte;
    message.className = "settings-message";

    if (type) {
        message.classList.add(type);
    }
}
