
"use strict";

// ========================================
// EMIX MANAGER
// RAPPORTS COMMERCIAUX ET FINANCIERS
// Cordova Android et navigateur
// ========================================

let rapportActuel = {
    ventes: [],
    remboursements: [],
    ventesFiltrees: [],
    remboursementsFiltres: []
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

document.addEventListener(
    "DOMContentLoaded",
    function () {
        if (!window.cordova) {
            initialiserRapports();
        }
    },
    false
);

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

    console.log("EMIX MANAGER : rapports initialisés.");
}

// ========================================
// LECTURE DES DONNEES
// ========================================

function lireDonneesRapport(cle) {

    try {

        const valeur = localStorage.getItem(cle);

        if (valeur === null) {
            return cle === CLE_RAPPORT_PARAMETRES ? {} : [];
        }

        return JSON.parse(valeur);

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

    if (
        vente.resteAPayer !== undefined &&
        vente.resteAPayer !== null
    ) {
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

        if (
            detail.benefice !== undefined &&
            detail.benefice !== null
        ) {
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

        alert(
            "La date de début ne peut pas être après la date de fin."
        );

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

    rapportActuel.ventesFiltrees = ventes;
    rapportActuel.remboursementsFiltres = remboursements;

    calculerStatistiques(ventes, remboursements);

    afficherTableauVentes(ventes);

    afficherTableauRemboursements(remboursements);

    afficherTitrePeriode(debut, fin);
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
        element.textContent =
            nombre(valeur).toLocaleString("fr-FR");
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
// OUTILS EXPORT
// ========================================

function calculerTotalCSV(ventes, fonction) {

    return ventes.reduce(
        (somme, vente) =>
            somme + nombre(fonction(vente)),
        0
    );
}

function obtenirNomFichierRapport(extension) {

    const debut =
        document.getElementById("dateDebut")?.value || "debut";

    const fin =
        document.getElementById("dateFin")?.value || "fin";

    return "EMIX_RAPPORT_" +
        debut + "_" + fin + "." + extension;
}

function afficherMessageRapport(message, type) {

    let element = document.getElementById("messageExportRapport");

    if (!element) {

        element = document.createElement("p");

        element.id = "messageExportRapport";
        element.setAttribute("role", "status");

        const boutons = document.querySelector(
            'button[onclick*="exporterRapportCSV"]'
        );

        if (boutons && boutons.parentNode) {
            boutons.parentNode.appendChild(element);
        } else {
            document.body.appendChild(element);
        }
    }

    element.textContent = message;

    element.style.padding = "10px";
    element.style.marginTop = "10px";
    element.style.fontWeight = "bold";

    element.style.color =
        type === "success" ? "#16803c" :
        type === "warning" ? "#a56b00" :
        "#c62828";
}

// ========================================
// EXPORTATION CSV
// ========================================

function exporterRapportCSV() {

    genererRapport();

    const ventes = rapportActuel.ventesFiltrees || [];

    const remboursements =
        rapportActuel.remboursementsFiltres || [];

    const debut =
        document.getElementById("dateDebut")?.value || "";

    const fin =
        document.getElementById("dateFin")?.value || "";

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
    ajouterLigne([
        "Période",
        formaterDate(debut) + " au " + formaterDate(fin)
    ]);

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
            Math.max(
                0,
                nombre(vente.montantPaye) - totalRembourse
            ),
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

    const nomFichier = obtenirNomFichierRapport("csv");

    // Android Cordova : créer le fichier puis le partager.
    if (
        window.cordova &&
        window.cordova.file &&
        window.resolveLocalFileSystemURL
    ) {
        enregistrerEtPartagerCSV(
            nomFichier,
            contenu
        );

        return;
    }

    // Navigateur classique.
    telechargerCSVNavigateur(
        nomFichier,
        contenu
    );
}

// ========================================
// CREATION DU CSV SUR ANDROID
// ========================================

function enregistrerEtPartagerCSV(nomFichier, contenu) {

    const dossier =
        cordova.file.cacheDirectory ||
        cordova.file.externalDataDirectory ||
        cordova.file.dataDirectory;

    if (!dossier) {

        afficherMessageRapport(
            "Stockage Android indisponible.",
            "error"
        );

        return;
    }

    afficherMessageRapport(
        "Préparation du fichier CSV...",
        "warning"
    );

    window.resolveLocalFileSystemURL(
        dossier,

        function (repertoire) {

            repertoire.getFile(
                nomFichier,
                {
                    create: true,
                    exclusive: false
                },

                function (fichier) {

                    fichier.createWriter(

                        function (writer) {

                            writer.onerror = function (erreur) {

                                console.error(erreur);

                                afficherMessageRapport(
                                    "Erreur pendant la création du CSV.",
                                    "error"
                                );
                            };

                            writer.onwriteend = function () {

                                partagerCSVAndroid(
                                    fichier.nativeURL ||
                                    fichier.toURL(),
                                    nomFichier
                                );
                            };

                            const blob = new Blob(
                                [contenu],
                                {
                                    type: "text/csv;charset=utf-8"
                                }
                            );

                            writer.write(blob);
                        },

                        function (erreur) {

                            console.error(erreur);

                            afficherMessageRapport(
                                "Impossible de créer le fichier CSV.",
                                "error"
                            );
                        }
                    );
                },

                function (erreur) {

                    console.error(erreur);

                    afficherMessageRapport(
                        "Impossible d'accéder au dossier de stockage.",
                        "error"
                    );
                }
            );
        },

        function (erreur) {

            console.error(erreur);

            afficherMessageRapport(
                "Stockage Android inaccessible.",
                "error"
            );
        }
    );
}

// ========================================
// PARTAGE DU CSV
// ========================================

function partagerCSVAndroid(chemin, nomFichier) {

    const social =
        window.plugins &&
        window.plugins.socialsharing;

    if (!social || typeof social.share !== "function") {

        afficherMessageRapport(
            "Le fichier CSV a été créé, mais le partage Android est indisponible.",
            "warning"
        );

        return;
    }

    social.share(
        "Rapport commercial et financier EMIX MANAGER",
        nomFichier,
        chemin,
        null,

        function () {

            afficherMessageRapport(
                "Fichier CSV créé. Choisissez Excel ou une autre application " +
                "pour l'ouvrir ou l'enregistrer.",
                "success"
            );
        },

        function (erreur) {

            console.error("Erreur partage CSV :", erreur);

            afficherMessageRapport(
                "Le fichier CSV existe, mais le partage a échoué.",
                "warning"
            );
        }
    );
}

// ========================================
// TELECHARGEMENT CSV NAVIGATEUR
// ========================================

function telechargerCSVNavigateur(nomFichier, contenu) {

    try {

        const blob = new Blob(
            [contenu],
            {
                type: "text/csv;charset=utf-8;"
            }
        );

        const url = URL.createObjectURL(blob);

        const lien = document.createElement("a");

        lien.href = url;
        lien.download = nomFichier;

        document.body.appendChild(lien);

        lien.click();

        lien.remove();

        setTimeout(function () {
            URL.revokeObjectURL(url);
        }, 2000);

        afficherMessageRapport(
            "Rapport CSV téléchargé.",
            "success"
        );

    } catch (erreur) {

        console.error(erreur);

        afficherMessageRapport(
            "Impossible de télécharger le CSV.",
            "error"
        );
    }
}

// ========================================
// EXPORTATION PDF
// ========================================

function exporterRapportPDF() {

    genererRapport();

    const nomFichier = obtenirNomFichierRapport("pdf");

    // Si le plugin Printer est installé ultérieurement,
    // il pourra ouvrir l'impression native Android.
    const imprimante =
        window.cordova &&
        window.cordova.plugins &&
        window.cordova.plugins.printer;

    if (
        imprimante &&
        typeof imprimante.print === "function"
    ) {

        const contenu = `
            <html>
            <head>
                <meta charset="UTF-8">
                <title>${echapperHTML(nomFichier)}</title>
                <style>
                    body {
                        font-family: Arial, sans-serif;
                        padding: 20px;
                        color: #222;
                    }

                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-bottom: 20px;
                    }

                    th, td {
                        border: 1px solid #ccc;
                        padding: 7px;
                        text-align: left;
                        font-size: 11px;
                    }

                    th {
                        background: #eaf1f8;
                    }

                    h1, h2 {
                        color: #174b83;
                    }
                </style>
            </head>
            <body>
                ${document.body.innerHTML}
            </body>
            </html>
        `;

        imprimante.print(
            contenu,
            {
                name: nomFichier,
                duplex: false
            },
            function () {
                afficherMessageRapport(
                    "Impression terminée ou envoyée au service d'impression.",
                    "success"
                );
            }
        );

        return;
    }

    // Sans plugin Printer : impression du navigateur ou de la WebView.
    afficherMessageRapport(
        "Ouverture de l'impression. Si l'option est disponible, " +
        "choisissez « Enregistrer au format PDF ».",
        "warning"
    );

    window.print();
}

// ========================================
// MISE A JOUR AVANT IMPRESSION
// ========================================

window.addEventListener(
    "beforeprint",
    function () {
        genererRapport();
    }
);
