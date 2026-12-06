
"use strict";

// ========================================
// EMIX MANAGER
// RAPPORTS COMMERCIAUX ET FINANCIERS
// Compatible Cordova Android
// ========================================

let rapportActuel = {
    ventes: [],
    remboursements: []
};

let rapportsInitialises = false;

const CLE_RAPPORT_VENTES = "quincaillerie_ventes";
const CLE_RAPPORT_REMBOURSEMENTS = "quincaillerie_remboursements";
const CLE_RAPPORT_PARAMETRES = "quincaillerie_parametres";

// ========================================
// INITIALISATION
// ========================================

document.addEventListener(
    "deviceready",
    initialiserRapports,
    false
);

if (!window.cordova) {
    document.addEventListener(
        "DOMContentLoaded",
        initialiserRapports,
        false
    );
}

function initialiserRapports() {

    if (rapportsInitialises) return;

    const dateDebut = document.getElementById("dateDebut");
    const dateFin = document.getElementById("dateFin");

    if (!dateDebut || !dateFin) return;

    rapportsInitialises = true;

    const aujourdHui = obtenirDateLocale();

    dateDebut.value = aujourdHui.slice(0, 7) + "-01";
    dateFin.value = aujourdHui;

    dateDebut.addEventListener("change", genererRapport);
    dateFin.addEventListener("change", genererRapport);

    afficherNomEtablissement();

    genererRapport();
}

// ========================================
// LECTURE DES DONNEES
// ========================================

function lireDonneesRapport(cle) {

    try {

        const donnees = JSON.parse(localStorage.getItem(cle));

        return donnees;

    } catch (erreur) {

        console.error("Erreur de lecture :", cle, erreur);

        return null;
    }
}

function chargerDonneesRapport() {

    const ventes = lireDonneesRapport(CLE_RAPPORT_VENTES);

    const remboursements = lireDonneesRapport(
        CLE_RAPPORT_REMBOURSEMENTS
    );

    rapportActuel.ventes = Array.isArray(ventes)
        ? ventes
        : [];

    rapportActuel.remboursements = Array.isArray(remboursements)
        ? remboursements
        : [];
}

// ========================================
// DATES
// ========================================

function obtenirDateLocale() {

    const date = new Date();

    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");
}

function obtenirDateHeureLocale() {

    return new Date().toLocaleString("fr-FR");
}

function formaterDate(date) {

    if (!date) return "-";

    const texte = String(date).slice(0, 10);
    const morceaux = texte.split("-");

    if (morceaux.length !== 3) return "-";

    return morceaux[2] + "/" +
           morceaux[1] + "/" +
           morceaux[0];
}

function formaterDateHeure(date) {

    if (!date) return "-";

    const valeur = new Date(date);

    if (isNaN(valeur.getTime())) {
        return formaterDate(date);
    }

    return valeur.toLocaleString("fr-FR");
}

function obtenirDateOperation(date) {

    if (!date) return "";

    return String(date).slice(0, 10);
}

function dateDansPeriode(date, debut, fin) {

    const dateOperation = obtenirDateOperation(date);

    if (!dateOperation) return false;

    if (debut && dateOperation < debut) return false;

    if (fin && dateOperation > fin) return false;

    return true;
}

// ========================================
// OUTILS
// ========================================

function nombre(valeur) {

    const resultat = Number(valeur);

    return Number.isFinite(resultat) ? resultat : 0;
}

function formaterArgent(montant) {

    return nombre(montant).toLocaleString("fr-FR") + " FBu";
}

function echapperHTML(valeur) {

    return String(valeur ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caractere]);
}

function obtenirResteVente(vente) {

    if (vente.resteAPayer !== undefined &&
        vente.resteAPayer !== null) {

        return Math.max(0, nombre(vente.resteAPayer));
    }

    return Math.max(
        0,
        nombre(vente.montantTotal) -
        nombre(vente.montantPaye)
    );
}

function obtenirTotalVente(vente) {

    return nombre(vente.montantTotal);
}

// ========================================
// NOM DE L'ETABLISSEMENT
// ========================================

function afficherNomEtablissement() {

    const element = document.getElementById(
        "nomEtablissementRapport"
    );

    if (!element) return;

    const parametres = lireDonneesRapport(
        CLE_RAPPORT_PARAMETRES
    );

    let nom = "EMIX MANAGER";

    if (parametres && !Array.isArray(parametres)) {

        nom =
            parametres.nom ||
            parametres.nomEtablissement ||
            parametres.nomEntreprise ||
            nom;
    }

    element.textContent = nom;
}

// ========================================
// REMBOURSEMENTS D'UNE VENTE
// ========================================

function obtenirRemboursementsVente(vente) {

    return rapportActuel.remboursements.filter(remboursement => {

        const memeId =
            remboursement.venteId !== undefined &&
            String(remboursement.venteId) === String(vente.id);

        const memeNumero =
            remboursement.numeroVente &&
            vente.numero &&
            String(remboursement.numeroVente) === String(vente.numero);

        return memeId || memeNumero;
    });
}

function calculerPaiementInitial(vente) {

    const totalRembourse =
        obtenirRemboursementsVente(vente).reduce(
            (somme, remboursement) => {
                return somme + nombre(remboursement.montant);
            },
            0
        );

    return Math.max(
        0,
        nombre(vente.montantPaye) - totalRembourse
    );
}

// ========================================
// CALCUL DU BENEFICE
// ========================================

function calculerBeneficeVente(vente) {

    if (!Array.isArray(vente.details)) return 0;

    return vente.details.reduce((total, detail) => {

        if (detail.benefice !== undefined &&
            detail.benefice !== null) {

            return total + nombre(detail.benefice);
        }

        const prixVente = nombre(detail.prixUnitaire);
        const prixAchat = nombre(detail.prixAchat);
        const quantite = nombre(detail.quantite);

        return total +
            ((prixVente - prixAchat) * quantite);

    }, 0);
}

// ========================================
// GENERATION DU RAPPORT
// ========================================

function genererRapport() {

    const champDebut = document.getElementById("dateDebut");
    const champFin = document.getElementById("dateFin");

    if (!champDebut || !champFin) return;

    const debut = champDebut.value;
    const fin = champFin.value;

    if (debut && fin && debut > fin) {

        alert("La date de début ne peut pas être après la date de fin.");

        return;
    }

    chargerDonneesRapport();

    const ventes = rapportActuel.ventes.filter(vente =>
        dateDansPeriode(vente.date, debut, fin)
    );

    const remboursements = rapportActuel.remboursements.filter(
        remboursement =>
            dateDansPeriode(remboursement.date, debut, fin)
    );

    calculerStatistiques(ventes, remboursements);

    afficherTableauVentes(ventes);

    afficherTableauRemboursements(remboursements);

    afficherTitrePeriode(debut, fin);

    rapportActuel.ventesFiltrees = ventes;
    rapportActuel.remboursementsFiltres = remboursements;
}

// ========================================
// STATISTIQUES
// ========================================

function calculerStatistiques(ventes, remboursements) {

    const chiffreAffaires = ventes.reduce(
        (somme, vente) =>
            somme + obtenirTotalVente(vente),
        0
    );

    const montantEncaisse = ventes.reduce(
        (somme, vente) =>
            somme + calculerPaiementInitial(vente),
        0
    );

    const dettesRestantes = ventes.reduce(
        (somme, vente) =>
            somme + obtenirResteVente(vente),
        0
    );

    const totalRemboursements = remboursements.reduce(
        (somme, remboursement) =>
            somme + nombre(remboursement.montant),
        0
    );

    const beneficeEstime = ventes.reduce(
        (somme, vente) =>
            somme + calculerBeneficeVente(vente),
        0
    );

    afficherValeur("chiffreAffaires", chiffreAffaires);

    afficherValeur("montantEncaisse", montantEncaisse);

    afficherValeur("dettesRestantes", dettesRestantes);

    afficherValeur("totalRemboursements", totalRemboursements);

    afficherValeur("beneficeEstime", beneficeEstime);

    afficherNombre("nombreVentes", ventes.length);

    const nombreOperations = document.getElementById(
        "nombreOperations"
    );

    if (nombreOperations) {

        nombreOperations.textContent =
            ventes.length + " vente(s) enregistrée(s) et " +
            remboursements.length + " remboursement(s)";
    }
}

function afficherValeur(id, valeur) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = formaterArgent(valeur);
    }
}

function afficherNombre(id, valeur) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = nombre(valeur).toLocaleString("fr-FR");
    }
}

// ========================================
// TITRE DE LA PERIODE
// ========================================

function afficherTitrePeriode(debut, fin) {

    const element = document.getElementById("titrePeriode");

    if (!element) return;

    if (debut && fin && debut === fin) {

        element.textContent =
            "Résumé du " + formaterDate(debut);

    } else if (debut && fin) {

        element.textContent =
            "Résumé du " + formaterDate(debut) +
            " au " + formaterDate(fin);

    } else {

        element.textContent = "Résumé de la période";
    }
}

// ========================================
// TABLEAU DES VENTES
// ========================================

function afficherTableauVentes(ventes) {

    const tableau = document.getElementById(
        "tableauRapportVentes"
    );

    if (!tableau) return;

    if (ventes.length === 0) {

        tableau.innerHTML = `
            <tr>
                <td colspan="7" class="report-empty">
                    Aucune vente pour cette période.
                </td>
            </tr>
        `;

        return;
    }

    const resultats = [...ventes].sort(
        (a, b) => new Date(b.date) - new Date(a.date)
    );

    tableau.innerHTML = resultats.map(vente => {

        const total = obtenirTotalVente(vente);
        const reste = obtenirResteVente(vente);

        const remboursements =
            obtenirRemboursementsVente(vente).reduce(
                (somme, remboursement) =>
                    somme + nombre(remboursement.montant),
                0
            );

        const paye = Math.max(
            0,
            nombre(vente.montantPaye) - remboursements
        );

        const mode = vente.modePaiement === "cash"
            ? "Comptant"
            : "Crédit";

        return `
            <tr>
                <td>${echapperHTML(vente.numero || "-")}</td>

                <td>${echapperHTML(formaterDate(vente.date))}</td>

                <td>${echapperHTML(vente.client || "Client")}</td>

                <td>${mode}</td>

                <td>${formaterArgent(total)}</td>

                <td>${formaterArgent(paye)}</td>

                <td>${formaterArgent(reste)}</td>
            </tr>
        `;

    }).join("");
}

// ========================================
// TABLEAU DES REMBOURSEMENTS
// ========================================

function afficherTableauRemboursements(remboursements) {

    const tableau = document.getElementById(
        "tableauRapportRemboursements"
    );

    if (!tableau) return;

    if (remboursements.length === 0) {

        tableau.innerHTML = `
            <tr>
                <td colspan="4" class="report-empty">
                    Aucun remboursement pour cette période.
                </td>
            </tr>
        `;

        return;
    }

    const resultats = [...remboursements].sort(
        (a, b) => new Date(b.date) - new Date(a.date)
    );

    tableau.innerHTML = resultats.map(remboursement => {

        return `
            <tr>

                <td>
                    ${echapperHTML(formaterDateHeure(remboursement.date))}
                </td>

                <td>
                    ${echapperHTML(remboursement.numeroVente || "-")}
                </td>

                <td>
                    ${echapperHTML(remboursement.client || "-")}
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

// ========================================
// RACCOURCIS DE PERIODE
// ========================================

function choisirPeriode(type) {

    const debut = document.getElementById("dateDebut");
    const fin = document.getElementById("dateFin");

    if (!debut || !fin) return;

    const aujourdHui = obtenirDateLocale();

    const annee = aujourdHui.slice(0, 4);
    const mois = aujourdHui.slice(0, 7);

    if (type === "jour") {

        debut.value = aujourdHui;
        fin.value = aujourdHui;

    } else if (type === "mois") {

        debut.value = mois + "-01";
        fin.value = aujourdHui;

    } else if (type === "annee") {

        debut.value = annee + "-01-01";
        fin.value = aujourdHui;
    }

    genererRapport();
}

// ========================================
// EXPORTATION CSV
// ========================================

function exporterRapportCSV() {

    if (!rapportActuel.ventesFiltrees) {
        genererRapport();
    }

    const ventes = rapportActuel.ventesFiltrees || [];
    const remboursements =
        rapportActuel.remboursementsFiltres || [];

    const debut = document.getElementById("dateDebut")?.value || "";
    const fin = document.getElementById("dateFin")?.value || "";

    const lignesCSV = [];

    function ajouterLigne(valeurs) {

        lignesCSV.push(
            valeurs.map(valeur => {

                const texte = String(valeur ?? "");

                return '"' + texte.replace(/"/g, '""') + '"';

            }).join(";")
        );
    }

    const nomEtablissement =
        document.getElementById("nomEtablissementRapport")?.textContent ||
        "EMIX MANAGER";

    ajouterLigne([nomEtablissement]);
    ajouterLigne(["RAPPORT COMMERCIAL ET FINANCIER"]);
    ajouterLigne(["Date de génération", obtenirDateHeureLocale()]);
    ajouterLigne(["Période", formaterDate(debut) + " au " + formaterDate(fin)]);
    ajouterLigne([]);

    ajouterLigne(["STATISTIQUES"]);
    ajouterLigne(["Indicateur", "Montant"]);

    ajouterLigne([
        "Chiffre d'affaires",
        calculerTotalCSV(ventes, obtenirTotalVente)
    ]);

    ajouterLigne([
        "Paiements initiaux",
        calculerTotalCSV(ventes, calculerPaiementInitial)
    ]);

    ajouterLigne([
        "Dettes restantes",
        calculerTotalCSV(ventes, obtenirResteVente)
    ]);

    ajouterLigne([
        "Remboursements reçus",
        remboursements.reduce(
            (somme, remboursement) =>
                somme + nombre(remboursement.montant),
            0
        )
    ]);

    ajouterLigne([
        "Bénéfice brut estimé",
        ventes.reduce(
            (somme, vente) =>
                somme + calculerBeneficeVente(vente),
            0
        )
    ]);

    ajouterLigne(["Nombre de ventes", ventes.length]);

    ajouterLigne([]);
    ajouterLigne(["DETAIL DES VENTES"]);

    ajouterLigne([
        "Numéro",
        "Date",
        "Client",
        "Téléphone",
        "Mode",
        "Total",
        "Payé initialement",
        "Reste"
    ]);

    ventes.forEach(vente => {

        const totalRembourse =
            obtenirRemboursementsVente(vente).reduce(
                (somme, remboursement) =>
                    somme + nombre(remboursement.montant),
                0
            );

        ajouterLigne([
            vente.numero || "",
            formaterDateHeure(vente.date),
            vente.client || "",
            vente.telephone || "",
            vente.modePaiement || "",
            nombre(vente.montantTotal),
            Math.max(0, nombre(vente.montantPaye) - totalRembourse),
            obtenirResteVente(vente)
        ]);
    });

    ajouterLigne([]);
    ajouterLigne(["DETAIL DES REMBOURSEMENTS"]);

    ajouterLigne([
        "Date",
        "Numéro de vente",
        "Client",
        "Téléphone",
        "Montant"
    ]);

    remboursements.forEach(remboursement => {

        ajouterLigne([
            formaterDateHeure(remboursement.date),
            remboursement.numeroVente || "",
            remboursement.client || "",
            remboursement.telephone || "",
            nombre(remboursement.montant)
        ]);
    });

    const contenu =
        "\uFEFF" + lignesCSV.join("\r\n");

    const fichier = new Blob(
        [contenu],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(fichier);

    const lien = document.createElement("a");

    lien.href = url;

    lien.download =
        "EMIX_RAPPORT_" +
        (debut || "debut") +
        "_" +
        (fin || "fin") +
        ".csv";

    document.body.appendChild(lien);

    lien.click();

    lien.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function calculerTotalCSV(ventes, fonction) {

    return ventes.reduce(
        (somme, vente) =>
            somme + nombre(fonction(vente)),
        0
    );
}

// ========================================
// EXPORTATION PDF / IMPRESSION
// ========================================

function exporterRapportPDF() {

    genererRapport();

    window.print();
}

// ========================================
// MISE A JOUR AVANT IMPRESSION
// ========================================

window.addEventListener("beforeprint", function() {

    genererRapport();

});
