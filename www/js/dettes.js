
document.addEventListener("DOMContentLoaded", initialiserDettes);

let ventes = [];
let remboursements = [];

const CLE_VENTES = "quincaillerie_ventes";
const CLE_REMBOURSEMENTS = "quincaillerie_remboursements";

// ========================================
// INITIALISATION
// ========================================

function initialiserDettes() {

    chargerDonnees();

    document.getElementById("venteDette")
        .addEventListener("change", afficherInformationsDette);

    document.getElementById("remboursementForm")
        .addEventListener("submit", enregistrerRemboursement);

    document.getElementById("rechercheDette")
        .addEventListener("input", afficherDettes);

    actualiserModuleDettes();
}

// ========================================
// CHARGEMENT DES DONNEES
// ========================================

function chargerDonnees() {

    try {
        const donneesVentes = JSON.parse(
            localStorage.getItem(CLE_VENTES)
        );

        ventes = Array.isArray(donneesVentes)
            ? donneesVentes
            : [];

    } catch (erreur) {
        ventes = [];
    }

    try {
        const donneesRemboursements = JSON.parse(
            localStorage.getItem(CLE_REMBOURSEMENTS)
        );

        remboursements = Array.isArray(donneesRemboursements)
            ? donneesRemboursements
            : [];

    } catch (erreur) {
        remboursements = [];
    }
}

// ========================================
// SAUVEGARDE SECURISEE
// ========================================

function sauvegarderDonnees() {

    const anciennesVentes = localStorage.getItem(CLE_VENTES);
    const anciensRemboursements = localStorage.getItem(CLE_REMBOURSEMENTS);

    try {

        localStorage.setItem(
            CLE_VENTES,
            JSON.stringify(ventes)
        );

        localStorage.setItem(
            CLE_REMBOURSEMENTS,
            JSON.stringify(remboursements)
        );

        return true;

    } catch (erreur) {

        // Restaurer les anciennes données
        try {

            if (anciennesVentes === null) {
                localStorage.removeItem(CLE_VENTES);
            } else {
                localStorage.setItem(CLE_VENTES, anciennesVentes);
            }

            if (anciensRemboursements === null) {
                localStorage.removeItem(CLE_REMBOURSEMENTS);
            } else {
                localStorage.setItem(
                    CLE_REMBOURSEMENTS,
                    anciensRemboursements
                );
            }

        } catch (erreurRestauration) {
            console.error("Erreur de restauration :", erreurRestauration);
        }

        console.error("Erreur de sauvegarde :", erreur);

        return false;
    }
}

// ========================================
// OUTILS
// ========================================

function echapperHTML(valeur) {

    return String(valeur ?? "").replace(/[&<>"']/g, function(c) {

        const caracteres = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return caracteres[c];
    });
}

function formaterArgent(valeur) {

    return Number(valeur || 0).toLocaleString("fr-FR", {
        maximumFractionDigits: 0
    }) + " FBu";
}

function formaterDate(date) {

    const valeur = new Date(date);

    if (isNaN(valeur.getTime())) {
        return "-";
    }

    return valeur.toLocaleString("fr-FR");
}

function afficherMessage(texte, couleur) {

    const element = document.getElementById(
        "remboursementMessage"
    );

    element.textContent = texte;
    element.style.color = couleur;
}

// ========================================
// ACTUALISATION DU MODULE
// ========================================

function actualiserModuleDettes() {

    chargerDonnees();

    afficherStatistiques();
    remplirSelectionDettes();
    afficherDettes();
    afficherHistoriqueRemboursements();
}

// ========================================
// STATISTIQUES
// ========================================

function afficherStatistiques() {

    const dettes = ventes.filter(function(vente) {

        return Number(vente.resteAPayer) > 0;
    });

    const totalDettes = dettes.reduce(function(total, vente) {

        return total + Number(vente.resteAPayer || 0);

    }, 0);

    const totalRemboursements = remboursements.reduce(
        function(total, remboursement) {

            return total + Number(remboursement.montant || 0);
        },
        0
    );

    document.getElementById("totalDettes").textContent =
        formaterArgent(totalDettes);

    document.getElementById("nombreDettes").textContent =
        dettes.length;

    document.getElementById("totalRemboursements").textContent =
        formaterArgent(totalRemboursements);
}

// ========================================
// LISTE DES DETTES
// ========================================

function remplirSelectionDettes() {

    const select = document.getElementById("venteDette");

    const ancienneValeur = select.value;

    const dettes = ventes.filter(function(vente) {

        return Number(vente.resteAPayer) > 0;
    });

    select.innerHTML =
        '<option value="">Choisir une dette client</option>';

    dettes.forEach(function(vente) {

        const option = document.createElement("option");

        option.value = vente.id;

        option.textContent =
            (vente.numero || "Vente") + " - " +
            (vente.client || "Client") + " - " +
            formaterArgent(vente.resteAPayer);

        select.appendChild(option);
    });

    const ancienneDetteExiste = dettes.some(function(vente) {

        return String(vente.id) === String(ancienneValeur);
    });

    if (ancienneDetteExiste) {
        select.value = ancienneValeur;
    }

    afficherInformationsDette();
}

// ========================================
// INFORMATIONS DE LA DETTE
// ========================================

function afficherInformationsDette() {

    const id = document.getElementById("venteDette").value;

    const vente = ventes.find(function(element) {

        return String(element.id) === String(id);
    });

    document.getElementById("clientDette").value =
        vente ? vente.client || "" : "";

    document.getElementById("telephoneDette").value =
        vente ? vente.telephone || "" : "";

    document.getElementById("resteDette").value =
        vente ? formaterArgent(vente.resteAPayer) : "";

    document.getElementById("montantRemboursement").value = "";

    afficherMessage("", "");
}

// ========================================
// ENREGISTRER UN REMBOURSEMENT
// ========================================

function enregistrerRemboursement(e) {

    e.preventDefault();

    chargerDonnees();

    const venteId = document.getElementById("venteDette").value;

    const montant = Number(
        document.getElementById("montantRemboursement").value
    );

    if (!venteId) {

        afficherMessage(
            "Veuillez sélectionner une dette.",
            "red"
        );

        return;
    }

    if (!Number.isSafeInteger(montant) || montant <= 0) {

        afficherMessage(
            "Veuillez saisir un montant entier positif.",
            "red"
        );

        return;
    }

    const vente = ventes.find(function(element) {

        return String(element.id) === String(venteId);
    });

    if (!vente) {

        afficherMessage(
            "Vente introuvable.",
            "red"
        );

        return;
    }

    const resteActuel = Number(vente.resteAPayer);

    if (!Number.isSafeInteger(resteActuel) || resteActuel <= 0) {

        afficherMessage(
            "Cette vente ne possède plus de dette valide.",
            "red"
        );

        return;
    }

    if (montant > resteActuel) {

        afficherMessage(
            "Le remboursement dépasse la dette restante.",
            "red"
        );

        return;
    }

    const ancienMontantPaye = Number(vente.montantPaye) || 0;

    const nouveauMontantPaye = ancienMontantPaye + montant;

    const nouveauReste = resteActuel - montant;

    if (!Number.isSafeInteger(nouveauMontantPaye)) {

        afficherMessage(
            "Montant trop élevé.",
            "red"
        );

        return;
    }

    const ancienStatut = vente.statut;

    // Sauvegarder les anciennes valeurs
    const anciensRemboursements = remboursements.slice();

    // Mettre à jour la vente
    vente.montantPaye = nouveauMontantPaye;
    vente.resteAPayer = nouveauReste;

    vente.statut = nouveauReste === 0
        ? "payee"
        : "partielle";

    // Créer le remboursement
    const remboursement = {

        id: Date.now(),

        venteId: vente.id,

        numeroVente: vente.numero || "",

        client: vente.client || "",

        telephone: vente.telephone || "",

        montant: montant,

        date: new Date().toISOString()
    };

    remboursements.unshift(remboursement);

    // Sauvegarder les deux données
    if (!sauvegarderDonnees()) {

        vente.montantPaye = ancienMontantPaye;
        vente.resteAPayer = resteActuel;
        vente.statut = ancienStatut;

        remboursements = anciensRemboursements;

        afficherMessage(
            "Erreur de sauvegarde. Réessaie.",
            "red"
        );

        return;
    }

    // Actualiser les informations
    actualiserModuleDettes();

    afficherMessage(
        nouveauReste === 0
            ? "Dette entièrement remboursée !"
            : "Remboursement enregistré avec succès.",
        "green"
    );

    document.getElementById("montantRemboursement").value = "";
}

// ========================================
// AFFICHER LES DETTES
// ========================================

function afficherDettes() {

    const tableau = document.getElementById("tableauDettes");

    const recherche = document.getElementById("rechercheDette")
        .value.trim().toLowerCase();

    const dettes = ventes.filter(function(vente) {

        const reste = Number(vente.resteAPayer) || 0;

        const correspond =
            String(vente.numero || "").toLowerCase().includes(recherche) ||
            String(vente.client || "").toLowerCase().includes(recherche) ||
            String(vente.telephone || "").toLowerCase().includes(recherche);

        return reste > 0 && correspond;
    });

    if (dettes.length === 0) {

        tableau.innerHTML = `
            <tr>
                <td colspan="8" class="dette-empty">
                    Aucune dette trouvée.
                </td>
            </tr>
        `;

        return;
    }

    tableau.innerHTML = dettes.map(function(vente) {

        const statut = vente.statut === "partielle"
            ? "Partiellement payée"
            : "Non payée";

        return `
            <tr>
                <td>${echapperHTML(vente.numero)}</td>
                <td>${echapperHTML(formaterDate(vente.date))}</td>
                <td>${echapperHTML(vente.client)}</td>
                <td>${echapperHTML(vente.telephone || "-")}</td>
                <td>${formaterArgent(vente.montantTotal)}</td>
                <td>${formaterArgent(vente.montantPaye)}</td>
                <td><strong>${formaterArgent(vente.resteAPayer)}</strong></td>
                <td>
                    <span class="dette-badge">
                        ${statut}
                    </span>
                </td>
            </tr>
        `;

    }).join("");
}

// ========================================
// HISTORIQUE DES REMBOURSEMENTS
// ========================================

function afficherHistoriqueRemboursements() {

    const tableau = document.getElementById(
        "historiqueRemboursements"
    );

    if (remboursements.length === 0) {

        tableau.innerHTML = `
            <tr>
                <td colspan="5" class="dette-empty">
                    Aucun remboursement enregistré.
                </td>
            </tr>
        `;

        return;
    }

    tableau.innerHTML = remboursements.map(function(remboursement) {

        return `
            <tr>
                <td>${echapperHTML(formaterDate(remboursement.date))}</td>
                <td>${echapperHTML(remboursement.numeroVente)}</td>
                <td>${echapperHTML(remboursement.client)}</td>
                <td>${echapperHTML(remboursement.telephone || "-")}</td>
                <td>
                    <strong>${formaterArgent(remboursement.montant)}</strong>
                </td>
            </tr>
        `;

    }).join("");
}
