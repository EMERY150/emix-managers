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

// ========================================
// PRODUITS VENDUS
// ========================================

function obtenirLignesProduitsVendus(ventes) {

    const lignes = [];

    [...ventes]
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .forEach(vente => {

            if (!Array.isArray(vente.details)) return;

            vente.details.forEach(detail => {

                const quantite = nombre(detail.quantite);
                const prixUnitaire = nombre(detail.prixUnitaire);

                const total = detail.sousTotal !== undefined &&
                    detail.sousTotal !== null
                    ? nombre(detail.sousTotal)
                    : quantite * prixUnitaire;

                const benefice = detail.benefice !== undefined &&
                    detail.benefice !== null
                    ? nombre(detail.benefice)
                    : (prixUnitaire - nombre(detail.prixAchat)) * quantite;

                lignes.push({
                    vente: vente,
                    code: detail.code || "",
                    nom: detail.nom || "Produit",
                    unite: detail.unite || "",
                    quantite: quantite,
                    prixUnitaire: prixUnitaire,
                    total: total,
                    benefice: benefice,
                    cle: String(detail.produitId ?? (detail.code + "|" + detail.nom))
                });

            });

        });

    return lignes;
}

function regrouperProduitsVendus(ventes) {

    const groupes = {};

    obtenirLignesProduitsVendus(ventes).forEach(ligne => {

        if (!groupes[ligne.cle]) {
            groupes[ligne.cle] = {
                code: ligne.code,
                nom: ligne.nom,
                unite: ligne.unite,
                quantite: 0,
                total: 0,
                benefice: 0
            };
        }

        groupes[ligne.cle].quantite += ligne.quantite;
        groupes[ligne.cle].total += ligne.total;
        groupes[ligne.cle].benefice += ligne.benefice;

    });

    return Object.keys(groupes)
        .map(cle => {

            const groupe = groupes[cle];

            groupe.prixMoyen = groupe.quantite > 0
                ? groupe.total / groupe.quantite
                : 0;

            return groupe;

        })
        .sort((a, b) =>
            b.quantite - a.quantite ||
            String(a.nom).localeCompare(String(b.nom), "fr")
        );
}

function formaterQuantiteProduit(quantite, unite) {

    return nombre(quantite).toLocaleString("fr-FR") +
        (unite ? " " + unite : "");
}

function afficherTableauProduitsVendus(ventes) {

    const tableau = document.getElementById(
        "tableauRapportProduits"
    );

    if (!tableau) return;

    const produits = regrouperProduitsVendus(ventes);

    if (produits.length === 0) {

        tableau.innerHTML = `
            <tr>
                <td colspan="7" class="report-empty">
                    Aucun produit vendu pour cette période.
                </td>
            </tr>
        `;

        return;
    }

    tableau.innerHTML = produits.map(produit => `
        <tr>
            <td>${echapperHTML(produit.code || "-")}</td>
            <td>${echapperHTML(produit.nom)}</td>
            <td>${echapperHTML(produit.unite || "-")}</td>
            <td>${echapperHTML(nombre(produit.quantite).toLocaleString("fr-FR"))}</td>
            <td>${formaterArgent(produit.prixMoyen)}</td>
            <td>${formaterArgent(produit.total)}</td>
            <td>${formaterArgent(produit.benefice)}</td>
        </tr>
    `).join("");
}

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

    afficherTableauProduitsVendus(ventes);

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
    ajouterLigne(["Indicateur", "Valeur"]);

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
        "N° vente", "Date", "Client", "Téléphone", "Mode", "Total", "Paiement initial", "Reste"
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
            vente.modePaiement === "cash" ? "Comptant" : "Crédit",
            nombre(vente.montantTotal),
            Math.max(
                0,
                nombre(vente.montantPaye) - totalRembourse
            ),
            obtenirResteVente(vente)
        ]);
    });

    ajouterLigne([]);

    ajouterLigne(["PRODUITS VENDUS"]);

    ajouterLigne([
        "Code",
        "Produit",
        "Unité",
        "Quantité vendue",
        "Prix de vente moyen",
        "Total des ventes",
        "Bénéfice"
    ]);

    regrouperProduitsVendus(ventes).forEach(produit => {
        ajouterLigne([
            produit.code,
            produit.nom,
            produit.unite,
            produit.quantite,
            Math.round(produit.prixMoyen),
            produit.total,
            produit.benefice
        ]);
    });

    ajouterLigne([]);

    ajouterLigne(["DETAIL DES PRODUITS PAR VENTE"]);

    ajouterLigne([
        "N° vente",
        "Date",
        "Client",
        "Code",
        "Produit",
        "Unité",
        "Quantité",
        "Prix unitaire",
        "Total"
    ]);

    obtenirLignesProduitsVendus(ventes).forEach(ligne => {
        ajouterLigne([
            ligne.vente.numero || "",
            formaterDateHeure(ligne.vente.date),
            ligne.vente.client || "",
            ligne.code,
            ligne.nom,
            ligne.unite,
            ligne.quantite,
            ligne.prixUnitaire,
            ligne.total
        ]);
    });

    ajouterLigne([]);

    ajouterLigne(["DETAIL DES REMBOURSEMENTS"]);

    ajouterLigne([
        "Date", "N° vente", "Client", "Téléphone", "Montant remboursé"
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
// EXPORTATION PDF DIRECTE AVEC JSPDF
// Aucun appel à window.print()
// ========================================

function exporterRapportPDF() {

    genererRapport();

    const debut = document.getElementById("dateDebut")?.value || "";
    const fin = document.getElementById("dateFin")?.value || "";

    if (debut && fin && debut > fin) {
        afficherMessageRapport(
            "Vérifiez la période sélectionnée avant l'export PDF.",
            "error"
        );
        return;
    }

    if (!window.jspdf || typeof window.jspdf.jsPDF !== "function") {
        afficherMessageRapport(
            "La bibliothèque PDF est introuvable. Vérifiez son intégration dans rapports.html.",
            "error"
        );
        return;
    }

    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({
            orientation: "landscape",
            unit: "mm",
            format: "a4"
        });

        const ventes = rapportActuel.ventesFiltrees || [];
        const remboursements = rapportActuel.remboursementsFiltres || [];
        const nomEtablissement =
            document.getElementById("nomEtablissementRapport")?.textContent?.trim() ||
            "EMIX MANAGER";

        const largeurPage = doc.internal.pageSize.getWidth();
        const hauteurPage = doc.internal.pageSize.getHeight();
        const marge = 12;
        const largeurUtile = largeurPage - (marge * 2);
        let y = 15;

        function texte(valeur) {
            return String(valeur ?? "-")
                .replace(/\s+/g, " ")
                .trim();
        }

        function nouvellePageSiNecessaire(hauteur) {
            if (y + hauteur > hauteurPage - 15) {
                doc.addPage();
                y = 15;
                return true;
            }
            return false;
        }

        function ajouterTitreSection(titre) {
            nouvellePageSiNecessaire(12);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(11);
            doc.setTextColor(23, 59, 104);
            doc.text(titre, marge, y);
            y += 7;
            doc.setTextColor(35, 35, 35);
        }

        function ajouterTableau(titre, entetes, lignes, largeurs) {

            // Évite un titre et un en-tête isolés en bas de page.
            nouvellePageSiNecessaire(34);

            ajouterTitreSection(titre);

            const hauteurEntete = 8;
            const hauteurLigneBase = 6;
            const xPositions = [];
            let x = marge;

            largeurs.forEach(largeur => {
                xPositions.push(x);
                x += largeur;
            });

            function dessinerEntete() {
                doc.setFillColor(234, 241, 248);
                doc.setDrawColor(190, 202, 215);
                doc.setLineWidth(0.2);

                let xEntete = marge;
                entetes.forEach((entete, index) => {
                    doc.rect(xEntete, y, largeurs[index], hauteurEntete, "FD");
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(7.5);
                    doc.setTextColor(23, 59, 104);

                    const morceaux = doc.splitTextToSize(
                        texte(entete),
                        largeurs[index] - 2
                    );
                    doc.text(morceaux.slice(0, 2), xEntete + 1, y + 3.2);
                    xEntete += largeurs[index];
                });

                y += hauteurEntete;
                doc.setTextColor(35, 35, 35);
            }

            dessinerEntete();

            if (!lignes.length) {
                doc.setFont("helvetica", "normal");
                doc.setFontSize(8);
                doc.text("Aucune donnée pour cette période.", marge + 2, y + 5);
                y += 11;
                return;
            }

            lignes.forEach(ligne => {
                const cellules = ligne.map((valeur, index) =>
                    doc.splitTextToSize(texte(valeur), largeurs[index] - 2)
                );

                const nombreLignes = Math.max(
                    1,
                    ...cellules.map(cellule => cellule.length)
                );
                const hauteur = Math.max(
                    hauteurLigneBase,
                    nombreLignes * 3.5 + 2
                );

                if (nouvellePageSiNecessaire(hauteur)) {
                    dessinerEntete();
                }

                let xCellule = marge;
                doc.setDrawColor(210, 218, 226);
                doc.setLineWidth(0.15);

                cellules.forEach((cellule, index) => {
                    doc.rect(xCellule, y, largeurs[index], hauteur);
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(7);
                    doc.setTextColor(35, 35, 35);
                    doc.text(cellule, xCellule + 1, y + 3.5);
                    xCellule += largeurs[index];
                });

                y += hauteur;
            });

            y += 7;
        }

        // En-tête du document.
        doc.setFont("helvetica", "bold");
        doc.setFontSize(19);
        doc.setTextColor(23, 59, 104);
        doc.text(texte(nomEtablissement), marge, y);
        y += 8;

        doc.setFontSize(13);
        doc.text("RAPPORT COMMERCIAL ET FINANCIER", marge, y);
        y += 7;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(90, 100, 110);
        doc.text(
            "Période : " + formaterDate(debut) + " au " + formaterDate(fin),
            marge,
            y
        );
        y += 4;
        doc.text("Généré le : " + obtenirDateHeureLocale(), marge, y);
        y += 9;

        // Résumé financier.

        const statistiques = [
            ["Chiffre d'affaires", formaterArgent(
                ventes.reduce((s, v) => s + obtenirTotalVente(v), 0)
            )],
            ["Paiements initiaux", formaterArgent(
                ventes.reduce((somme, vente) => somme + calculerPaiementInitial(vente), 0)
            )],
            ["Dettes restantes", formaterArgent(
                ventes.reduce((somme, vente) => somme + obtenirResteVente(vente), 0)
            )],
            ["Remboursements reçus", formaterArgent(
                remboursements.reduce((s, r) => s + nombre(r.montant), 0)
            )],
            ["Bénéfice brut estimé", formaterArgent(
                ventes.reduce((s, v) => s + calculerBeneficeVente(v), 0)
            )],
            ["Nombre de ventes", String(ventes.length)]
        ];

        ajouterTableau(
            "RÉSUMÉ FINANCIER",
            ["Indicateur", "Valeur"],
            statistiques,
            [120, 70]
        );

        // Détail des ventes.
        const lignesVentes = [...ventes]
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .map(vente => {
                const remboursementsVente = obtenirRemboursementsVente(vente)
                    .reduce((s, r) => s + nombre(r.montant), 0);

                const paye = Math.max(
                    0,
                    nombre(vente.montantPaye) - remboursementsVente
                );

                return [
                    vente.numero || "-",
                    formaterDate(vente.date),
                    vente.client || "Client",
                    vente.modePaiement === "cash" ? "Comptant" : "Crédit",
                    formaterArgent(obtenirTotalVente(vente)),
                    formaterArgent(paye),
                    formaterArgent(obtenirResteVente(vente))
                ];
            });

        ajouterTableau(
            "DÉTAIL DES VENTES",
            ["N° vente", "Date", "Client", "Mode", "Total", "Paiement initial", "Reste"],
            lignesVentes,
            [34, 25, 55, 27, 38, 38, 38]
        );

        // Produits vendus (résumé par produit).
        const lignesProduits = regrouperProduitsVendus(ventes)
            .map(produit => [
                produit.code || "-",
                produit.nom,
                produit.unite || "-",
                nombre(produit.quantite).toLocaleString("fr-FR"),
                formaterArgent(produit.prixMoyen),
                formaterArgent(produit.total),
                formaterArgent(produit.benefice)
            ]);

        ajouterTableau(
            "PRODUITS VENDUS",
            ["Code", "Produit", "Unité", "Quantité vendue", "Prix moyen", "Total des ventes", "Bénéfice"],
            lignesProduits,
            [28, 70, 24, 32, 36, 42, 41]
        );

        // Produits vendus, vente par vente.
        const lignesDetailProduits = obtenirLignesProduitsVendus(ventes)
            .sort((a, b) => new Date(b.vente.date) - new Date(a.vente.date))
            .map(ligne => [
                ligne.vente.numero || "-",
                formaterDate(ligne.vente.date),
                ligne.vente.client || "Client",
                ligne.nom,
                formaterQuantiteProduit(ligne.quantite, ligne.unite),
                formaterArgent(ligne.prixUnitaire),
                formaterArgent(ligne.total)
            ]);

        ajouterTableau(
            "DÉTAIL DES PRODUITS PAR VENTE",
            ["N° vente", "Date", "Client", "Produit", "Quantité", "Prix unitaire", "Total"],
            lignesDetailProduits,
            [32, 24, 50, 67, 24, 38, 38]
        );

        // Détail des remboursements.
        const lignesRemboursements = [...remboursements]
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .map(remboursement => [
                formaterDateHeure(remboursement.date),
                remboursement.numeroVente || "-",
                remboursement.client || "-",
                formaterArgent(remboursement.montant)
            ]);

        ajouterTableau(
            "DÉTAIL DES REMBOURSEMENTS",
            ["Date", "N° vente", "Client", "Montant remboursé"],
            lignesRemboursements,
            [65, 55, 75, 60]
        );

        // Pied de page et numérotation.
        const nombrePages = doc.internal.getNumberOfPages();

        for (let page = 1; page <= nombrePages; page++) {
            doc.setPage(page);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(7);
            doc.setTextColor(120, 120, 120);
            doc.text(
                "EMIX MANAGER - Rapport de gestion",
                marge,
                hauteurPage - 7
            );
            doc.text(
                "Page " + page + " / " + nombrePages,
                largeurPage - marge,
                hauteurPage - 7,
                { align: "right" }
            );
        }

        const nomFichier = obtenirNomFichierRapport("pdf");
        const blob = doc.output("blob");

        if (
            window.cordova &&
            window.cordova.file &&
            typeof window.resolveLocalFileSystemURL === "function"
        ) {
            enregistrerPDFAndroid(nomFichier, blob);
        } else {
            doc.save(nomFichier);
            afficherMessageRapport(
                "Rapport PDF téléchargé.",
                "success"
            );
        }

    } catch (erreur) {
        console.error("Erreur export PDF :", erreur);
        afficherMessageRapport(
            "Une erreur est survenue pendant la génération du PDF.",
            "error"
        );
    }
}

// ========================================
// ENREGISTREMENT DU PDF SUR ANDROID
// ========================================

function enregistrerPDFAndroid(nomFichier, blob) {

    const dossier =
        cordova.file.externalDataDirectory ||
        cordova.file.dataDirectory ||
        cordova.file.cacheDirectory;

    if (!dossier) {
        afficherMessageRapport(
            "Stockage Android indisponible.",
            "error"
        );
        return;
    }

    afficherMessageRapport(
        "Création du fichier PDF...",
        "warning"
    );

    window.resolveLocalFileSystemURL(
        dossier,
        function (repertoire) {
            repertoire.getFile(
                nomFichier,
                { create: true, exclusive: false },
                function (fichier) {
                    fichier.createWriter(
                        function (writer) {
                            writer.onerror = function (erreur) {
                                console.error("Erreur écriture PDF :", erreur);
                                afficherMessageRapport(
                                    "Impossible d'enregistrer le PDF.",
                                    "error"
                                );
                            };

                            writer.onwriteend = function () {
                                const chemin = fichier.nativeURL || fichier.toURL();
                                partagerPDFAndroid(chemin, nomFichier);
                            };

                            writer.write(blob);
                        },
                        function (erreur) {
                            console.error(erreur);
                            afficherMessageRapport(
                                "Impossible de préparer l'enregistrement du PDF.",
                                "error"
                            );
                        }
                    );
                },
                function (erreur) {
                    console.error(erreur);
                    afficherMessageRapport(
                        "Impossible de créer le fichier PDF dans le stockage de l'application.",
                        "error"
                    );
                }
            );
        },
        function (erreur) {
            console.error(erreur);
            afficherMessageRapport(
                "Impossible d'accéder au stockage Android.",
                "error"
            );
        }
    );
}

// ========================================
// PARTAGE DU PDF SUR ANDROID
// ========================================

function partagerPDFAndroid(chemin, nomFichier) {

    const social =
        window.plugins &&
        window.plugins.socialsharing;

    if (!social || typeof social.share !== "function") {
        afficherMessageRapport(
            "PDF créé dans le stockage de l'application, mais le partage est indisponible.",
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
                "PDF créé. Choisissez une application pour l'enregistrer ou le partager.",
                "success"
            );
        },
        function (erreur) {
            console.error("Erreur partage PDF :", erreur);
            afficherMessageRapport(
                "Le PDF a été créé, mais le partage a échoué.",
                "warning"
            );
        }
    );
}

