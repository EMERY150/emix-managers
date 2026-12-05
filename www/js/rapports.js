
"use strict";

// ========================================
// INITIALISATION
// ========================================

let rapportActuel = {
    ventes: [],
    remboursements: []
};

let rapportsInitialises = false;

document.addEventListener("deviceready", initialiserRapports, false);

if (!window.cordova) {
    document.addEventListener("DOMContentLoaded", initialiserRapports);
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
// DATE LOCALE
// ========================================

function obtenirDateLocale() {

    const date = new Date();

    const annee = date.getFullYear();
    const mois = String(date.getMonth() + 1).padStart(2, "0");
    const jour = String(date.getDate()).padStart(2, "0");

    return annee + "-" + mois + "-" + jour;
}

function obtenirDateHeureLocale() {

    return new Date().toLocaleString("fr-FR");
}

// ========================================
// LECTURE DES DONNEES
// ========================================

function lireDonnees(cle) {

    try {

        const donnees = JSON.parse(localStorage.getItem(cle));

        if (cle === "quincaillerie_parametres") {

            return donnees && typeof donnees === "object"
                && !Array.isArray(donnees)
                ? donnees
                : {};
        }

        return Array.isArray(donnees) ? donnees : [];

    } catch (erreur) {

        console.error("Erreur de lecture :", cle, erreur);

        return cle === "quincaillerie_parametres" ? {} : [];
    }
}

function chargerDonneesRapport() {

    return {
        ventes: lireDonnees("quincaillerie_ventes"),
        remboursements: lireDonnees("quincaillerie_remboursements"),
        parametres: lireDonnees("quincaillerie_parametres")
    };
}

// ========================================
// NOM DE L'ETABLISSEMENT
// ========================================

function afficherNomEtablissement() {

    const parametres = lireDonnees("quincaillerie_parametres");

    afficherValeur(
        "nomEtablissementRapport",
        parametres.nom || "QUINCAILLERIE MANAGER"
    );
}

// ========================================
// FORMATAGE
// ========================================

function formaterMontant(montant) {

    return (Number(montant) || 0).toLocaleString("fr-FR", {
        maximumFractionDigits: 0
    }) + " FBu";
}

function formaterDate(date) {

    if (!date) return "-";

    const texte = String(date).slice(0, 10);
    const morceaux = texte.split("-");

    if (morceaux.length === 3) {
        return morceaux[2] + "/" + morceaux[1] + "/" + morceaux[0];
    }

    return "-";
}

function formaterDateHeure(date) {

    if (!date) return "-";

    const valeur = new Date(date);

    if (isNaN(valeur.getTime())) {
        return formaterDate(date);
    }

    return valeur.toLocaleString("fr-FR");
}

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

function afficherValeur(id, valeur) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = valeur;
    }
}

// ========================================
// VERIFICATION DES DATES
// ========================================

function dateDansPeriode(date, debut, fin) {

    if (!date) return false;

    const dateOperation = String(date).slice(0, 10);

    if (debut && dateOperation < debut) return false;
    if (fin && dateOperation > fin) return false;

    return true;
}

function verifierPeriode() {

    const debut = document.getElementById("dateDebut").value;
    const fin = document.getElementById("dateFin").value;

    if (debut && fin && debut > fin) {

        alert("La date de début doit être antérieure à la date de fin.");

        return false;
    }

    return true;
}

// ========================================
// CHOIX RAPIDE DE PERIODE
// ========================================

function choisirPeriode(type) {

    const fin = obtenirDateLocale();

    let debut = fin;

    if (type === "jour") {

        debut = fin;

    } else if (type === "mois") {

        debut = fin.slice(0, 7) + "-01";

    } else if (type === "annee") {

        debut = fin.slice(0, 4) + "-01-01";
    }

    document.getElementById("dateDebut").value = debut;
    document.getElementById("dateFin").value = fin;

    genererRapport();
}

// ========================================
// REMBOURSEMENTS PAR VENTE
// ========================================

function calculerRemboursementsParVente(remboursements) {

    const resultat = {};

    remboursements.forEach(function(remboursement) {

        const id = String(remboursement.venteId);

        if (!id || id === "undefined") return;

        resultat[id] = (resultat[id] || 0) +
            (Number(remboursement.montant) || 0);
    });

    return resultat;
}

// ========================================
// CALCUL DU BENEFICE BRUT
// ========================================

function calculerBenefice(ventes) {

    let chiffreAffaires = 0;
    let coutAchats = 0;
    let lignesSansPrixAchat = 0;

    ventes.forEach(function(vente) {

        const details = Array.isArray(vente.details)
            ? vente.details
            : [];

        details.forEach(function(detail) {

            const quantite = Number(detail.quantite) || 0;
            const prixVente = Number(detail.prixUnitaire) || 0;

            chiffreAffaires += prixVente * quantite;

            if (
                detail.prixAchat === undefined ||
                detail.prixAchat === null ||
                detail.prixAchat === ""
            ) {

                lignesSansPrixAchat++;

            } else {

                coutAchats +=
                    (Number(detail.prixAchat) || 0) * quantite;
            }
        });
    });

    return {
        chiffreAffaires: chiffreAffaires,
        coutAchats: coutAchats,
        benefice: chiffreAffaires - coutAchats,
        incomplet: lignesSansPrixAchat > 0
    };
}

// ========================================
// CALCUL DES ENCAISSEMENTS
// ========================================

function calculerPaiementsInitiaux(ventes, remboursements) {

    const remboursementsParVente =
        calculerRemboursementsParVente(remboursements);

    return ventes.reduce(function(total, vente) {

        const rembourse =
            remboursementsParVente[String(vente.id)] || 0;

        const paiementInitial = Math.max(
            0,
            (Number(vente.montantPaye) || 0) - rembourse
        );

        return total + paiementInitial;

    }, 0);
}

// ========================================
// GENERATION DU RAPPORT
// ========================================

function genererRapport() {

    const debut = document.getElementById("dateDebut").value;
    const fin = document.getElementById("dateFin").value;

    if (!verifierPeriode()) return;

    const donnees = chargerDonneesRapport();

    const ventes = donnees.ventes;
    const remboursements = donnees.remboursements;

    const ventesPeriode = ventes.filter(function(vente) {

        return dateDansPeriode(vente.date, debut, fin);
    });

    const remboursementsPeriode = remboursements.filter(function(remboursement) {

        return dateDansPeriode(remboursement.date, debut, fin);
    });

    rapportActuel = {
        ventes: ventesPeriode,
        remboursements: remboursementsPeriode
    };

    // Chiffre d'affaires de la période

    const chiffreAffaires = ventesPeriode.reduce(function(total, vente) {

        return total + (Number(vente.montantTotal) || 0);

    }, 0);

    // Paiements initiaux des ventes de la période

    const paiementsInitiaux = calculerPaiementsInitiaux(
        ventesPeriode,
        remboursements
    );

    // Remboursements réellement effectués pendant la période

    const totalRemboursements = remboursementsPeriode.reduce(
        function(total, remboursement) {

            return total + (Number(remboursement.montant) || 0);

        }, 0
    );

    // Total des encaissements pendant la période

    const montantEncaisse = paiementsInitiaux + totalRemboursements;

    // Dettes restantes des ventes de la période

    const dettesRestantes = ventesPeriode.reduce(function(total, vente) {

        return total + Math.max(
            0,
            Number(vente.resteAPayer) || 0
        );

    }, 0);

    // Bénéfice brut estimé

    const resultatBenefice = calculerBenefice(ventesPeriode);

    // Affichage des indicateurs

    afficherValeur(
        "chiffreAffaires",
        formaterMontant(chiffreAffaires)
    );

    afficherValeur(
        "montantEncaisse",
        formaterMontant(montantEncaisse)
    );

    afficherValeur(
        "dettesRestantes",
        formaterMontant(dettesRestantes)
    );

    afficherValeur(
        "totalRemboursements",
        formaterMontant(totalRemboursements)
    );

    afficherValeur(
        "beneficeEstime",
        formaterMontant(resultatBenefice.benefice)
    );

    afficherValeur("nombreVentes", ventesPeriode.length);

    afficherValeur(
        "nombreOperations",
        ventesPeriode.length + remboursementsPeriode.length
    );

    const titre = document.getElementById("titrePeriode");

    if (titre) {

        titre.textContent =
            (debut ? formaterDate(debut) : "Début") +
            " au " +
            (fin ? formaterDate(fin) : "Fin");
    }

    afficherTableauVentes(ventesPeriode);
    afficherTableauRemboursements(remboursementsPeriode);

    const noteBenefice = document.getElementById("noteBenefice");

    if (noteBenefice) {

        noteBenefice.textContent = resultatBenefice.incomplet

            ? "Attention : certaines lignes de vente ne possèdent pas de prix d'achat enregistré. Le bénéfice affiché est incomplet."

            : "Bénéfice brut estimé : chiffre d'affaires moins coût d'achat des produits. Les autres charges ne sont pas déduites.";
    }
}

// ========================================
// TABLEAU DES VENTES
// ========================================

function afficherTableauVentes(ventes) {

    const tableau = document.getElementById("tableauRapportVentes");

    if (!tableau) return;

    if (ventes.length === 0) {

        tableau.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center;padding:20px;">
                    Aucune vente pour cette période.
                </td>
            </tr>
        `;

        return;
    }

    tableau.innerHTML = ventes.map(function(vente) {

        const mode = vente.modePaiement === "cash"
            ? "Comptant"
            : "Crédit";

        return `
            <tr>
                <td>${echapperHTML(vente.numero || "-")}</td>
                <td>${formaterDateHeure(vente.date)}</td>
                <td>${echapperHTML(vente.client || "-")}</td>
                <td>${mode}</td>
                <td>${formaterMontant(vente.montantTotal)}</td>
                <td>${formaterMontant(vente.montantPaye)}</td>
                <td>${formaterMontant(vente.resteAPayer)}</td>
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
                <td colspan="4" style="text-align:center;padding:20px;">
                    Aucun remboursement pour cette période.
                </td>
            </tr>
        `;

        return;
    }

    tableau.innerHTML = remboursements.map(function(remboursement) {

        return `
            <tr>
                <td>${formaterDateHeure(remboursement.date)}</td>
                <td>${echapperHTML(remboursement.numeroVente || "-")}</td>
                <td>${echapperHTML(remboursement.client || "-")}</td>
                <td>${formaterMontant(remboursement.montant)}</td>
            </tr>
        `;

    }).join("");
}

// ========================================
// CREATION DU CONTENU CSV
// ========================================

function creerContenuCSV() {

    const debut = document.getElementById("dateDebut").value;
    const fin = document.getElementById("dateFin").value;

    const donnees = chargerDonneesRapport();

    const ventes = donnees.ventes;
    const remboursements = donnees.remboursements;

    const nomEtablissement =
        donnees.parametres.nom || "QUINCAILLERIE MANAGER";

    const ventesPeriode = ventes.filter(function(vente) {

        return dateDansPeriode(vente.date, debut, fin);
    });

    const remboursementsPeriode = remboursements.filter(function(remboursement) {

        return dateDansPeriode(remboursement.date, debut, fin);
    });

    const chiffreAffaires = ventesPeriode.reduce(function(total, vente) {

        return total + (Number(vente.montantTotal) || 0);

    }, 0);

    const paiementsInitiaux = calculerPaiementsInitiaux(
        ventesPeriode,
        remboursements
    );

    const totalRemboursements = remboursementsPeriode.reduce(
        function(total, remboursement) {

            return total + (Number(remboursement.montant) || 0);

        }, 0
    );

    const montantEncaisse = paiementsInitiaux + totalRemboursements;

    const dettesRestantes = ventesPeriode.reduce(function(total, vente) {

        return total + Math.max(
            0,
            Number(vente.resteAPayer) || 0
        );

    }, 0);

    const resultatBenefice = calculerBenefice(ventesPeriode);

    const lignes = [];

    lignes.push(["QUINCAILLERIE MANAGER"]);
    lignes.push([nomEtablissement]);
    lignes.push(["RAPPORT FINANCIER ET COMMERCIAL"]);

    lignes.push([
        "PERIODE",
        debut || "Toutes les dates",
        "AU",
        fin || "Toutes les dates"
    ]);

    lignes.push([
        "DATE D'EDITION",
        obtenirDateHeureLocale()
    ]);

    lignes.push([]);
    lignes.push(["RESUME FINANCIER"]);
    lignes.push(["INDICATEUR", "MONTANT / VALEUR"]);

    lignes.push(["Chiffre d'affaires", chiffreAffaires]);
    lignes.push(["Paiements initiaux", paiementsInitiaux]);
    lignes.push(["Remboursements de la période", totalRemboursements]);
    lignes.push(["Total des encaissements", montantEncaisse]);
    lignes.push(["Dettes restantes sur la période", dettesRestantes]);
    lignes.push(["Coût d'achat estimé", resultatBenefice.coutAchats]);
    lignes.push(["Bénéfice brut estimé", resultatBenefice.benefice]);
    lignes.push(["Nombre de ventes", ventesPeriode.length]);
    lignes.push(["Nombre de remboursements", remboursementsPeriode.length]);

    lignes.push([]);
    lignes.push(["HISTORIQUE DES VENTES"]);

    lignes.push([
        "DATE",
        "NUMERO",
        "CLIENT",
        "TELEPHONE",
        "MODE DE PAIEMENT",
        "TOTAL FBu",
        "PAYE FBu",
        "RESTE FBu",
        "STATUT"
    ]);

    let totalGeneral = 0;
    let totalPaye = 0;
    let totalReste = 0;

    ventesPeriode.forEach(function(vente) {

        const montant = Number(vente.montantTotal) || 0;
        const paye = Number(vente.montantPaye) || 0;
        const reste = Number(vente.resteAPayer) || 0;

        totalGeneral += montant;
        totalPaye += paye;
        totalReste += reste;

        lignes.push([
            vente.date || "",
            vente.numero || "",
            vente.client || "",
            vente.telephone || "",
            vente.modePaiement || "",
            montant,
            paye,
            reste,
            vente.statut || ""
        ]);
    });

    lignes.push([
        "",
        "",
        "",
        "",
        "TOTAL GENERAL",
        totalGeneral,
        totalPaye,
        totalReste,
        ""
    ]);

    lignes.push([]);
    lignes.push(["HISTORIQUE DES REMBOURSEMENTS"]);

    lignes.push([
        "DATE",
        "REFERENCE VENTE",
        "CLIENT",
        "TELEPHONE",
        "MONTANT REMBOURSE FBu"
    ]);

    let totalRembourse = 0;

    remboursementsPeriode.forEach(function(remboursement) {

        const montant = Number(remboursement.montant) || 0;

        totalRembourse += montant;

        lignes.push([
            remboursement.date || "",
            remboursement.numeroVente || "",
            remboursement.client || "",
            remboursement.telephone || "",
            montant
        ]);
    });

    lignes.push([
        "",
        "",
        "",
        "TOTAL GENERAL",
        totalRembourse
    ]);

    lignes.push([]);
    lignes.push(["FIN DU RAPPORT"]);
    lignes.push([nomEtablissement]);
    lignes.push(["Document généré par QUINCAILLERIE MANAGER"]);

    function formaterCellule(valeur) {

        if (typeof valeur === "number" && Number.isFinite(valeur)) {
            return String(valeur);
        }

        let texte = String(valeur ?? "");

        if (/^[\s]*[=+\-@]/.test(texte)) {
            texte = "'" + texte;
        }

        return '"' + texte.replace(/"/g, '""') + '"';
    }

    return "\uFEFF" + lignes.map(function(ligne) {

        return ligne.map(formaterCellule).join(";");

    }).join("\r\n");
}

// ========================================
// EXPORTATION CSV
// ========================================

function exporterRapportCSV() {

    if (!verifierPeriode()) return;

    const contenu = creerContenuCSV();

    const fichier = new Blob(
        [contenu],
        { type: "text/csv;charset=utf-8;" }
    );

    const nomFichier =
        "RAPPORT_QUINCAILLERIE_" +
        obtenirDateLocale() +
        ".csv";

    if (window.cordova) {

        sauvegarderCSVAndroid(fichier, nomFichier);

        return;
    }

    const url = URL.createObjectURL(fichier);

    const lien = document.createElement("a");

    lien.href = url;
    lien.download = nomFichier;

    document.body.appendChild(lien);

    lien.click();

    lien.remove();

    setTimeout(function() {

        URL.revokeObjectURL(url);

    }, 2000);
}

// ========================================
// ENREGISTREMENT CSV SUR ANDROID
// ========================================

function sauvegarderCSVAndroid(fichier, nomFichier) {

    if (
        !window.resolveLocalFileSystemURL ||
        !window.cordova ||
        !cordova.file
    ) {

        alert("Le service de fichiers Android n'est pas disponible.");

        return;
    }

    const dossier =
        cordova.file.externalDataDirectory ||
        cordova.file.dataDirectory;

    if (!dossier) {

        alert("Impossible de trouver le dossier de sauvegarde.");

        return;
    }

    window.resolveLocalFileSystemURL(

        dossier,

        function(repertoire) {

            repertoire.getFile(

                nomFichier,

                { create: true, exclusive: false },

                function(entreeFichier) {

                    entreeFichier.createWriter(

                        function(writer) {

                            writer.onerror = function(erreur) {

                                console.error(erreur);

                                alert("Erreur pendant l'enregistrement du CSV.");
                            };

                            writer.onwriteend = function() {

                                const chemin = entreeFichier.nativeURL;

                                if (
                                    window.plugins &&
                                    window.plugins.socialsharing
                                ) {

                                    try {

                                        const partage =
                                            window.plugins.socialsharing.share(
                                                "Voici le rapport de QUINCAILLERIE MANAGER.",
                                                "Rapport de la quincaillerie",
                                                chemin,
                                                null
                                            );

                                        if (
                                            partage &&
                                            typeof partage.then === "function"
                                        ) {

                                            partage.catch(function(erreur) {

                                                console.error(erreur);

                                                alert("Le fichier est enregistré, mais le partage a échoué.");
                                            });
                                        }

                                    } catch (erreur) {

                                        console.error(erreur);

                                        alert("Le fichier est enregistré, mais le partage a échoué.");
                                    }

                                } else {

                                    alert(
                                        "Le CSV est enregistré dans le stockage de l'application. Le service de partage est indisponible."
                                    );
                                }
                            };

                            writer.write(fichier);
                        },

                        function(erreur) {

                            console.error(erreur);

                            alert("Impossible de créer le fichier CSV.");
                        }
                    );
                },

                function(erreur) {

                    console.error(erreur);

                    alert("Impossible d'accéder au dossier de sauvegarde.");
                }
            );
        },

        function(erreur) {

            console.error(erreur);

            alert("Impossible d'ouvrir le stockage Android.");
        }
    );
}

// ========================================
// EXPORTATION PDF / IMPRESSION
// ========================================

function exporterRapportPDF() {

    if (!verifierPeriode()) return;

    genererRapport();

    const contenu = document.body.cloneNode(true);

    contenu.querySelectorAll(
        "button, script, nav, .no-print"
    ).forEach(function(element) {

        element.remove();
    });

    contenu.querySelectorAll("input").forEach(function(input) {

        const remplacement = document.createElement("span");

        remplacement.textContent = input.value || "-";

        input.replaceWith(remplacement);
    });

    let styles = `
        <style>
            body {
                font-family: Arial, sans-serif;
                color: #222;
                background: white;
                padding: 20px;
            }

            h1, h2, h3 {
                color: #123b68;
            }

            table {
                width: 100%;
                border-collapse: collapse;
                margin-bottom: 20px;
                font-size: 11px;
            }

            th, td {
                border: 1px solid #ccc;
                padding: 7px;
                text-align: left;
            }

            th {
                background: #e8f0fa;
            }

            @page {
                size: A4 landscape;
                margin: 12mm;
            }

            * {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
        </style>
    `;

    document.querySelectorAll("style").forEach(function(style) {

        styles += style.outerHTML;
    });

    const html = `
        <!DOCTYPE html>
        <html lang="fr">
        <head>
            <meta charset="UTF-8">
            <title>Rapport QUINCAILLERIE MANAGER</title>
            ${styles}
        </head>
        <body>
            ${contenu.innerHTML}
        </body>
        </html>
    `;

    if (
        window.cordova &&
        cordova.plugins &&
        cordova.plugins.printer
    ) {

        cordova.plugins.printer.print(
            html,
            {
                name: "Rapport QUINCAILLERIE MANAGER",
                orientation: "landscape",
                monochrome: false
            }
        );

        return;
    }

    const fenetre = window.open("", "_blank");

    if (!fenetre) {

        alert("Autorisez l'ouverture de fenêtres pour imprimer le rapport.");

        return;
    }

    fenetre.document.open();
    fenetre.document.write(html);
    fenetre.document.close();

    fenetre.onload = function() {
        fenetre.focus();

        fenetre.print();
    };
}
