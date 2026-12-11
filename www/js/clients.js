
/* ==========================================
   EMIX MANAGER - GESTION DES CLIENTS
   Stockage local : quincaillerie_clients
   ========================================== */

const CLE_CLIENTS = "quincaillerie_clients";


/* ==========================================
   INITIALISATION
   ========================================== */

document.addEventListener("DOMContentLoaded", function () {

    const formulaire = document.getElementById("clientForm");
    const boutonAnnuler = document.getElementById("cancelButton");
    const recherche = document.getElementById("searchClient");
    const tableau = document.getElementById("clientTable");

    if (!formulaire || !boutonAnnuler || !recherche || !tableau) {
        console.error("Erreur : éléments HTML du module clients introuvables.");
        return;
    }

    formulaire.addEventListener("submit", enregistrerClient);

    boutonAnnuler.addEventListener("click", annulerModification);

    recherche.addEventListener("input", afficherClients);

    tableau.addEventListener("click", gererActionsClient);

    afficherClients();

});


/* ==========================================
   LECTURE DES CLIENTS
   ========================================== */

function lireClients() {

    try {

        const donnees = localStorage.getItem(CLE_CLIENTS);

        if (!donnees) {
            return [];
        }

        const clients = JSON.parse(donnees);

        if (!Array.isArray(clients)) {
            console.error("Les données des clients ne sont pas valides.");
            return [];
        }

        return clients;

    } catch (erreur) {

        console.error("Erreur de lecture des clients :", erreur);

        return [];

    }

}


/* ==========================================
   SAUVEGARDE DES CLIENTS
   ========================================== */

function sauvegarderClients(clients) {

    if (!Array.isArray(clients)) {
        throw new Error("Liste de clients invalide.");
    }

    localStorage.setItem(
        CLE_CLIENTS,
        JSON.stringify(clients)
    );

}


/* ==========================================
   NORMALISATION DU TELEPHONE
   ========================================== */

function normaliserTelephone(telephone) {

    return String(telephone || "")
        .replace(/[\s\-().]/g, "")
        .trim();

}


/* ==========================================
   ENREGISTREMENT / MODIFICATION
   ========================================== */

function enregistrerClient(e) {

    e.preventDefault();

    const id = document.getElementById("clientId").value;

    const nom = document
        .getElementById("nomClient")
        .value
        .trim();

    const telephone = document
        .getElementById("telephoneClient")
        .value
        .trim();

    const adresse = document
        .getElementById("adresseClient")
        .value
        .trim();

    const observation = document
        .getElementById("observationClient")
        .value
        .trim();


    /* VERIFICATION DES CHAMPS */

    if (!nom || !telephone) {

        afficherMessage(
            "Veuillez remplir le nom et le téléphone.",
            "red"
        );

        return;

    }


    let clients = lireClients();


    /* VERIFICATION DES DOUBLONS */

    const telephoneNormalise = normaliserTelephone(telephone);

    const numeroExiste = clients.some(function (client) {

        return (
            normaliserTelephone(client.telephone) === telephoneNormalise &&
            String(client.id) !== String(id)
        );

    });


    if (numeroExiste) {

        afficherMessage(
            "Ce numéro de téléphone existe déjà chez un autre client.",
            "red"
        );

        return;

    }


    /* ======================================
       MODIFICATION D'UN CLIENT
       ====================================== */

    if (id) {

        const index = clients.findIndex(function (client) {

            return String(client.id) === String(id);

        });


        if (index === -1) {

            afficherMessage(
                "Client introuvable.",
                "red"
            );

            return;

        }


        clients[index] = {

            ...clients[index],

            nom: nom,
            telephone: telephone,
            adresse: adresse,
            observation: observation

        };


        try {

            sauvegarderClients(clients);

            afficherMessage(
                "Client modifié avec succès.",
                "green"
            );

        } catch (erreur) {

            console.error(erreur);

            afficherMessage(
                "Impossible d'enregistrer les modifications.",
                "red"
            );

            return;

        }

    } else {


        /* ======================================
           NOUVEAU CLIENT
           ====================================== */

        const nouveauClient = {

            id: Date.now(),

            nom: nom,

            telephone: telephone,

            adresse: adresse,

            observation: observation,

            dateCreation: new Date().toISOString()

        };


        clients.push(nouveauClient);


        try {

            sauvegarderClients(clients);

            afficherMessage(
                "Client enregistré avec succès.",
                "green"
            );

        } catch (erreur) {

            console.error(erreur);

            afficherMessage(
                "Impossible d'enregistrer le nouveau client.",
                "red"
            );

            return;

        }

    }


    reinitialiserFormulaire();

    afficherClients();

}


/* ==========================================
   AFFICHAGE DES CLIENTS
   ========================================== */

function afficherClients() {

    const clients = lireClients();

    const rechercheElement = document.getElementById("searchClient");

    const tableau = document.getElementById("clientTable");

    const compteur = document.getElementById("nombreClients");


    if (!rechercheElement || !tableau || !compteur) {
        return;
    }


    const recherche = rechercheElement.value
        .toLowerCase()
        .trim();


    /* RECHERCHE */

    const resultat = clients.filter(function (client) {

        const nom = String(client.nom || "").toLowerCase();

        const telephone = String(client.telephone || "").toLowerCase();

        const adresse = String(client.adresse || "").toLowerCase();

        return (
            nom.includes(recherche) ||
            telephone.includes(recherche) ||
            adresse.includes(recherche)
        );

    });


    /* NOMBRE TOTAL */

    compteur.textContent = clients.length;


    /* AUCUN RESULTAT */

    if (resultat.length === 0) {

        tableau.innerHTML = `
            <tr>
                <td colspan="5" class="clients-empty">
                    Aucun client trouvé.
                </td>
            </tr>
        `;

        return;

    }


    /* CONSTRUCTION DU TABLEAU */

    tableau.innerHTML = resultat.map(function (client, index) {

        const id = Number(client.id);

        if (!Number.isSafeInteger(id)) {
            return "";
        }

        return `

            <tr>

                <td>${index + 1}</td>

                <td>
                    ${echapperHTML(client.nom || "")}
                </td>

                <td>
                    ${echapperHTML(client.telephone || "")}
                </td>

                <td>
                    ${echapperHTML(client.adresse || "-")}
                </td>

                <td>

                    <div class="clients-actions">

                        <button
                            type="button"
                            class="btn-edit"
                            data-action="modifier"
                            data-id="${id}">
                            Modifier
                        </button>

                        <button
                            type="button"
                            class="btn-delete"
                            data-action="supprimer"
                            data-id="${id}">
                            Supprimer
                        </button>

                    </div>

                </td>

            </tr>

        `;

    }).join("");

}


/* ==========================================
   GESTION DES BOUTONS DU TABLEAU
   ========================================== */

function gererActionsClient(e) {

    const bouton = e.target.closest("button[data-action]");

    if (!bouton) {
        return;
    }

    const id = Number(bouton.dataset.id);

    if (!Number.isSafeInteger(id)) {
        return;
    }

    if (bouton.dataset.action === "modifier") {

        modifierClient(id);

    } else if (bouton.dataset.action === "supprimer") {

        supprimerClient(id);

    }

}


/* ==========================================
   MODIFICATION D'UN CLIENT
   ========================================== */

function modifierClient(id) {

    const clients = lireClients();

    const client = clients.find(function (element) {

        return String(element.id) === String(id);

    });


    if (!client) {

        alert("Client introuvable.");

        return;

    }


    document.getElementById("clientId").value = client.id;

    document.getElementById("nomClient").value = client.nom || "";

    document.getElementById("telephoneClient").value =
        client.telephone || "";

    document.getElementById("adresseClient").value =
        client.adresse || "";

    document.getElementById("observationClient").value =
        client.observation || "";


    document.getElementById("formTitle").textContent =
        "Modifier le client";

    document.getElementById("saveButton").textContent =
        "Enregistrer les modifications";

    document.getElementById("cancelButton").style.display =
        "block";


    afficherMessage(
        "Modification du client sélectionné.",
        "#063b70"
    );


    window.scrollTo({

        top: 0,

        behavior: "smooth"

    });

}


/* ==========================================
   SUPPRESSION D'UN CLIENT
   ========================================== */

function supprimerClient(id) {

    const clients = lireClients();

    const client = clients.find(function (element) {

        return String(element.id) === String(id);

    });


    if (!client) {

        alert("Client introuvable.");

        return;

    }


    const confirmation = confirm(

        "Voulez-vous vraiment supprimer le client " +
        client.nom +
        " ?"

    );


    if (!confirmation) {
        return;
    }


    const nouveauxClients = clients.filter(function (element) {

        return String(element.id) !== String(id);

    });


    try {

        sauvegarderClients(nouveauxClients);


        /* SI LE CLIENT SUPPRIME ETAIT EN MODIFICATION */

        const idEnCours = document.getElementById("clientId").value;

        if (String(idEnCours) === String(id)) {

            reinitialiserFormulaire();

        }


        afficherClients();

        afficherMessage(
            "Client supprimé avec succès.",
            "green"
        );


    } catch (erreur) {

        console.error(erreur);

        afficherMessage(
            "Erreur pendant la suppression du client.",
            "red"
        );

    }

}


/* ==========================================
   ANNULATION DE LA MODIFICATION
   ========================================== */

function annulerModification() {

    reinitialiserFormulaire();

    afficherMessage(
        "Modification annulée.",
        "#64748b"
    );

}


/* ==========================================
   REINITIALISATION DU FORMULAIRE
   ========================================== */

function reinitialiserFormulaire() {

    document.getElementById("clientForm").reset();

    document.getElementById("clientId").value = "";

    document.getElementById("formTitle").textContent =
        "Ajouter un client";

    document.getElementById("saveButton").textContent =
        "ENREGISTRER LE CLIENT";

    document.getElementById("cancelButton").style.display =
        "none";

}


/* ==========================================
   MESSAGES
   ========================================== */

function afficherMessage(texte, couleur) {

    const message = document.getElementById("clientMessage");

    if (!message) {
        return;
    }

    message.textContent = texte;

    message.style.color = couleur;

}


/* ==========================================
   PROTECTION CONTRE LE HTML INJECTE
   ========================================== */

function echapperHTML(valeur) {

    return String(valeur).replace(/[&<>"']/g, function (caractere) {

        const caracteres = {

            "&": "&amp;",

            "<": "&lt;",

            ">": "&gt;",

            '"': "&quot;",

            "'": "&#039;"

        };

        return caracteres[caractere];

    });

}
