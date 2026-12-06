
const CLE_CLIENTS = "quincaillerie_clients";

document.addEventListener("DOMContentLoaded", function () {

    document.getElementById("clientForm")
        .addEventListener("submit", enregistrerClient);

    document.getElementById("cancelButton")
        .addEventListener("click", annulerModification);

    document.getElementById("searchClient")
        .addEventListener("input", afficherClients);

    afficherClients();
});


function lireClients() {

    try {
        return JSON.parse(localStorage.getItem(CLE_CLIENTS)) || [];
    } catch (erreur) {
        console.error("Erreur de lecture des clients :", erreur);
        return [];
    }
}


function sauvegarderClients(clients) {
    localStorage.setItem(CLE_CLIENTS, JSON.stringify(clients));
}


function enregistrerClient(e) {

    e.preventDefault();

    const id = document.getElementById("clientId").value;

    const nom = document.getElementById("nomClient").value.trim();
    const telephone = document.getElementById("telephoneClient").value.trim();
    const adresse = document.getElementById("adresseClient").value.trim();
    const observation = document.getElementById("observationClient").value.trim();

    const message = document.getElementById("clientMessage");

    if (!nom || !telephone) {
        afficherMessage("Veuillez remplir le nom et le tÃ©lÃ©phone.", "red");
        return;
    }

    let clients = lireClients();

    // VÃ©rifier si le numÃ©ro existe dÃ©jÃ  chez un autre client
    const numeroExiste = clients.some(function(client) {

        return client.telephone === telephone &&
               String(client.id) !== String(id);

    });

    if (numeroExiste) {
        afficherMessage("Ce numÃ©ro de tÃ©lÃ©phone existe dÃ©jÃ .", "red");
        return;
    }

    if (id) {

        const index = clients.findIndex(function(client) {
            return String(client.id) === String(id);
        });

        if (index === -1) {
            afficherMessage("Client introuvable.", "red");
            return;
        }

        clients[index] = {
            ...clients[index],
            nom: nom,
            telephone: telephone,
            adresse: adresse,
            observation: observation
        };

        afficherMessage("Client modifiÃ© avec succÃ¨s.", "green");

    } else {

        const nouveauClient = {
            id: Date.now(),
            nom: nom,
            telephone: telephone,
            adresse: adresse,
            observation: observation,
            dateCreation: new Date().toISOString()
        };

        clients.push(nouveauClient);

        afficherMessage("Client enregistrÃ© avec succÃ¨s.", "green");
    }

    try {
        sauvegarderClients(clients);
    } catch (erreur) {
        afficherMessage("Impossible d'enregistrer les donnÃ©es.", "red");
        return;
    }

    reinitialiserFormulaire();
    afficherClients();
}


function afficherClients() {

    const clients = lireClients();

    const recherche = document
        .getElementById("searchClient")
        .value
        .toLowerCase()
        .trim();

    const tableau = document.getElementById("clientTable");

    const resultat = clients.filter(function(client) {

        return (
            (client.nom || "").toLowerCase().includes(recherche) ||
            (client.telephone || "").toLowerCase().includes(recherche) ||
            (client.adresse || "").toLowerCase().includes(recherche)
        );

    });

    document.getElementById("nombreClients").textContent = clients.length;

    if (resultat.length === 0) {

        tableau.innerHTML = `
            <tr>
                <td colspan="5" style="text-align:center">
                    Aucun client trouvÃ©.
                </td>
            </tr>
        `;

        return;
    }

    tableau.innerHTML = resultat.map(function(client, index) {

        return `
            <tr>
                <td>${index + 1}</td>

                <td>${echapperHTML(client.nom)}</td>

                <td>${echapperHTML(client.telephone)}</td>

                <td>${echapperHTML(client.adresse || "-")}</td>

                <td>
                    <div class="clients-actions">

                        <button
                            class="btn-edit"
                            onclick="modifierClient(${Number(client.id)})">
                            Modifier
                        </button>

                        <button
                            class="btn-delete"
                            onclick="supprimerClient(${Number(client.id)})">
                            Supprimer
                        </button>

                    </div>
                </td>
            </tr>
        `;

    }).join("");

}


function modifierClient(id) {

    const clients = lireClients();

    const client = clients.find(function(element) {
        return String(element.id) === String(id);
    });

    if (!client) {
        alert("Client introuvable.");
        return;
    }

    document.getElementById("clientId").value = client.id;
    document.getElementById("nomClient").value = client.nom;
    document.getElementById("telephoneClient").value = client.telephone;
    document.getElementById("adresseClient").value = client.adresse || "";
    document.getElementById("observationClient").value = client.observation || "";

    document.getElementById("formTitle").textContent = "Modifier le client";

    document.getElementById("saveButton").textContent = "Enregistrer les modifications";

    document.getElementById("cancelButton").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


function supprimerClient(id) {

    const clients = lireClients();

    const client = clients.find(function(element) {
        return String(element.id) === String(id);
    });

    if (!client) {
        alert("Client introuvable.");
        return;
    }

    const confirmation = confirm(
        "Voulez-vous vraiment supprimer le client " + client.nom + " ?"
    );

    if (!confirmation) {
        return;
    }

    const nouveauxClients = clients.filter(function(element) {
        return String(element.id) !== String(id);
    });

    try {
        sauvegarderClients(nouveauxClients);
        afficherClients();
        afficherMessage("Client supprimÃ©.", "green");
    } catch (erreur) {
        afficherMessage("Erreur pendant la suppression.", "red");
    }

}


function annulerModification() {

    reinitialiserFormulaire();

}


function reinitialiserFormulaire() {

    document.getElementById("clientForm").reset();

    document.getElementById("clientId").value = "";

    document.getElementById("formTitle").textContent = "Ajouter un client";

    document.getElementById("saveButton").textContent = "Enregistrer le client";

    document.getElementById("cancelButton").style.display = "none";

}


function afficherMessage(texte, couleur) {

    const message = document.getElementById("clientMessage");

    message.textContent = texte;
    message.style.color = couleur;

}


function echapperHTML(valeur) {

    return String(valeur).replace(/[&<>"']/g, function(caractere) {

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

