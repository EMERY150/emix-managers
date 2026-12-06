
document.addEventListener("DOMContentLoaded", initialiserDettes);

// ========================================
// VARIABLES
// ========================================

let ventes = [];
let remboursements = [];
let remboursementEnCours = false;

const CLE_VENTES = "quincaillerie_ventes";
const CLE_REMBOURSEMENTS = "quincaillerie_remboursements";

// ========================================
// INITIALISATION
// ========================================

function initialiserDettes() {

    chargerDonnees();

    document.getElementById("venteDette")
        ?.addEventListener("change", afficherInformationsDette);

    document.getElementById("remboursementForm")
        ?.addEventListener("submit", enregistrerRemboursement);

    document.getElementById("rechercheDette")
        ?.addEventListener("input", afficherDettes);

    actualiserModuleDettes();
}

// ========================================
// LECTURE DES DONNEES
// ========================================

function lireTableau(cle) {

    try {
        const donnees = JSON.parse(localStorage.getItem(cle));

        return Array.isArray(donnees) ? donnees : [];

    } catch (erreur) {

        console.error("Erreur de lecture :", cle, erreur);

        return [];
    }
}

function chargerDonnees() {

    ventes = lireTableau(CLE_VENTES);

    remboursements = lireTableau(CLE_REMBOURSEMENTS);
}

// ========================================
// SAUVEGARDE DES DONNEES
// ========================================

function sauvegarderDonnees() {

    const anciennesVentes = localStorage.getItem(CLE_VENTES);

    const anciensRemboursements =
        localStorage.getItem(CLE_REMBOURSEMENTS);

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

        restaurerDonnees(CLE_VENTES, anciennesVentes);

        restaurerDonnees(
            CLE_REMBOURSEMENTS,
            anciensRemboursements
        );

        console.error("Erreur de sauvegarde :", erreur);

        return false;
    }
}

function restaurerDonnees(cle, valeur) {

    try {

        if (valeur === null) {

            localStorage.removeItem(cle);

        } else {

            localStorage.setItem(cle, valeur);
        }

    } catch (erreur) {

        console.error("Erreur de restauration :", erreur);
    }
}

// ========================================
// OUTILS
// ========================================

function echapperHTML(valeur) {

    return String(valeur ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caractere]);
}

function formaterArgent(valeur) {

    return (Number(valeur) || 0).toLocaleString("fr-FR") + " FBu";
}

function formaterDate(date) {

    const valeur = new Date(date);

    if (isNaN(valeur.getTime())) {
        return "-";
    }

    return valeur.toLocaleString("fr-FR");
}

function afficherMessage(texte, couleur = "") {

    const element = document.getElementById(
        "remboursementMessage"
    );

    if (!element) return;

    element.textContent = texte;

    element.style.color = couleur;
}

// ========================================
// ACTUALISATION GENERALE
// ========================================

function actualiserModuleDettes() {

    chargerDonnees();

    afficherStatistiques();

    remplirSelectionDettes();

    afficherDettes();

    afficherHistoriqueRemboursements();
}

// ========================================
// CALCUL DES DETTES
// ========================================

function obtenirReste(vente) {

    if (vente.resteAPayer !== undefined &&
        vente.resteAPayer !== null) {

        return Number(vente.resteAPayer) || 0;
    }

    // CompatibilitÃ© avec les anciennes ventes
    return Math.max(
        0,
        (Number(vente.montantTotal) || 0) -
        (Number(vente.montantPaye) || 0)
    );
}

// ========================================
// STATISTIQUES
// ========================================

function afficherStatistiques() {

    const dettes = ventes.filter(vente =>
        obtenirReste(vente) > 0
    );

    const totalDettes = dettes.reduce(
        (somme, vente) =>
            somme + obtenirReste(vente),
        0
    );

    const totalRemboursements = remboursements.reduce(
        (somme, remboursement) =>
            somme + (Number(remboursement.montant) || 0),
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
// REMPLIR LA LISTE DES DETTES
// ========================================

function remplirSelectionDettes() {

    const select = document.getElementById("venteDette");

    if (!select) return;

    const ancienneValeur = select.value;

    const dettes = ventes.filter(vente =>
        obtenirReste(vente) > 0
    );

    select.innerHTML =
        '<option value="">Choisir une dette client</option>';

    dettes.forEach(vente => {

        const option = document.createElement("option");

        option.value = vente.id;

        option.textContent =
            (vente.numero || "Vente") +
            " - " +
            (vente.client || "Client") +
            " - " +
            formaterArgent(obtenirReste(vente));

        select.appendChild(option);
    });

    if (dettes.some(vente =>
        String(vente.id) === String(ancienneValeur)
    )) {

        select.value = ancienneValeur;
    }

    afficherInformationsDette();
}

// ========================================
// INFORMATIONS DU CLIENT
// ========================================

function afficherInformationsDette() {

    const select = document.getElementById("venteDette");

    if (!select) return;

    const vente = ventes.find(v =>
        String(v.id) === String(select.value)
    );

    const client = document.getElementById("clientDette");

    const telephone = document.getElementById("telephoneDette");

    const reste = document.getElementById("resteDette");

    const montant = document.getElementById(
        "montantRemboursement"
    );

    if (client) {
        client.value = vente ? vente.client || "" : "";
    }

    if (telephone) {
        telephone.value = vente ? vente.telephone || "" : "";
    }

    if (reste) {
        reste.value = vente
            ? formaterArgent(obtenirReste(vente))
            : "";
    }

    if (montant) {
        montant.value = "";
    }

    afficherMessage("");
}

// ========================================
// ENREGISTRER UN REMBOURSEMENT
// ========================================

function enregistrerRemboursement(e) {

    e.preventDefault();

    if (remboursementEnCours) return;

    remboursementEnCours = true;

    const bouton = document.querySelector(
        "#remboursementForm button[type='submit']"
    );

    if (bouton) {
        bouton.disabled = true;
    }

    try {

        chargerDonnees();

        const venteId = document.getElementById(
            "venteDette"
        ).value;

        const champMontant = document.getElementById(
            "montantRemboursement"
        );

        const montant = Number(champMontant.value);

        if (!venteId) {

            afficherMessage(
                "SÃ©lectionnez une dette.",
                "red"
            );

            return;
        }

        if (!Number.isSafeInteger(montant) || montant <= 0) {

            afficherMessage(
                "Saisissez un montant entier positif.",
                "red"
            );

            return;
        }

        const index = ventes.findIndex(vente =>
            String(vente.id) === String(venteId)
        );

        if (index === -1) {

            afficherMessage(
                "Vente introuvable.",
                "red"
            );

            return;
        }

        const vente = ventes[index];

        const reste = obtenirReste(vente);

        if (!Number.isSafeInteger(reste) || reste <= 0) {

            afficherMessage(
                "Cette dette est dÃ©jÃ  rÃ©glÃ©e.",
                "red"
            );

            return;
        }

        if (montant > reste) {

            afficherMessage(
                "Le montant dÃ©passe la dette restante.",
                "red"
            );

            return;
        }

        // Conserver les anciennes donnÃ©es
        const anciennesVentes = ventes.map(v => ({...v}));

        const anciensRemboursements = remboursements.slice();

        // Calcul du nouveau solde
        const nouveauPaye =
            (Number(vente.montantPaye) || 0) + montant;

        const nouveauReste = reste - montant;

        // Mise Ã  jour de la vente
        ventes[index] = {

            ...vente,

            montantPaye: nouveauPaye,

            resteAPayer: nouveauReste,

            statut: nouveauReste === 0
                ? "payee"
                : "partielle"
        };

        // Enregistrer le remboursement
        remboursements.unshift({

            id: Date.now(),

            venteId: vente.id,

            numeroVente: vente.numero || "",

            client: vente.client || "",

            telephone: vente.telephone || "",

            montant: montant,

            date: new Date().toISOString()
        });

        // Sauvegarder
        if (!sauvegarderDonnees()) {

            ventes = anciennesVentes;

            remboursements = anciensRemboursements;

            afficherMessage(
                "Erreur de sauvegarde. RÃ©essayez.",
                "red"
            );

            return;
        }

        // Actualiser l'Ã©cran
        actualiserModuleDettes();

        champMontant.value = "";

        afficherMessage(
            nouveauReste === 0
                ? "Dette entiÃ¨rement remboursÃ©e."
                : "Remboursement enregistrÃ© avec succÃ¨s.",
            "green"
        );

    } catch (erreur) {

        console.error(
            "Erreur de remboursement :",
            erreur
        );

        afficherMessage(
            "Une erreur est survenue.",
            "red"
        );

    } finally {

        remboursementEnCours = false;

        if (bouton) {
            bouton.disabled = false;
        }
    }
}

// ========================================
// AFFICHER LA LISTE DES DETTES
// ========================================

function afficherDettes() {

    const tableau = document.getElementById("tableauDettes");

    if (!tableau) return;

    const recherche = (
        document.getElementById("rechercheDette")?.value || ""
    ).trim().toLowerCase();

    const dettes = ventes.filter(vente => {

        const reste = obtenirReste(vente);

        const correspond =
            String(vente.numero || "")
                .toLowerCase()
                .includes(recherche) ||

            String(vente.client || "")
                .toLowerCase()
                .includes(recherche) ||

            String(vente.telephone || "")
                .toLowerCase()
                .includes(recherche);

        return reste > 0 && correspond;
    });

    if (dettes.length === 0) {

        tableau.innerHTML = `
            <tr>
                <td colspan="8" class="dette-empty">
                    Aucune dette trouvÃ©e.
                </td>
            </tr>
        `;

        return;
    }

    tableau.innerHTML = dettes.map(vente => {

        const reste = obtenirReste(vente);

        const paye = Number(vente.montantPaye) || 0;

        return `
            <tr>

                <td>${echapperHTML(vente.numero || "-")}</td>

                <td>${echapperHTML(formaterDate(vente.date))}</td>

                <td>${echapperHTML(vente.client || "Client")}</td>

                <td>${echapperHTML(vente.telephone || "-")}</td>

                <td>${formaterArgent(vente.montantTotal)}</td>

                <td>${formaterArgent(paye)}</td>

                <td>
                    <strong>${formaterArgent(reste)}</strong>
                </td>

                <td>
                    ${paye > 0
                        ? "Partiellement payÃ©e"
                        : "Non payÃ©e"}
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

    if (!tableau) return;

    if (remboursements.length === 0) {

        tableau.innerHTML = `
            <tr>
                <td colspan="5" class="dette-empty">
                    Aucun remboursement enregistrÃ©.
                </td>
            </tr>
        `;

        return;
    }

    tableau.innerHTML = remboursements.map(remboursement => {

        return `
            <tr>

                <td>
                    ${echapperHTML(formaterDate(remboursement.date))}
                </td>

                <td>
                    ${echapperHTML(remboursement.numeroVente || "-")}
                </td>

                <td>
                    ${echapperHTML(remboursement.client || "-")}
                </td>

                <td>
                    ${echapperHTML(remboursement.telephone || "-")}
                </td>

                <td>
                    <strong>
                        ${formaterArgent(remboursement.montant)}
                    </strong>
                </td>

            </tr>
        `;

    }).join("");
}

