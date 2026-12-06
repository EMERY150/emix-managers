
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

function dateDansPeriode(date, debut, fin) {

    if (!date) return false;

    const dateOperation = String(date).slice(0, 10);

    if (debut && dateOperation < debut) return false;
    if (fin && dateOperation > fin) return false;

    return true;
}

// ========================================
// LECTURE DES DONNEES
// ========================================

function lireDonnees(cle) {

    try {

        const donnees = JSON.parse(
            localStorage.getItem(cle)
        );

        if (cle === "quincaillerie_parametres") {

            return donnees &&
                   typeof donnees === "object" &&
                   !Array.isArray(donnees)
                ? donnees
                : {};
        }

        return Array.isArray(donnees)
            ? donnees
            : [];

    } catch (erreur) {

        console.error(
            "Erreur de lecture :",
            cle,
            erreur
        );

        return cle === "quincaillerie_parametres"
            ? {}
            : [];
    }
}

function chargerDonneesRapport() {

    return {
        ventes: lireDonnees("quincaillerie_ventes"),

        remboursements: lireDonnees(
            "quincaillerie_remboursements"
        ),

        parametres: lireDonnees(
            "quincaillerie_parametres"
        )
    };
}

// ========================================
// AFFICHAGE ET FORMATAGE
// ========================================

function afficherValeur(id, valeur) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = valeur;
    }
}

function formaterMontant(montant) {

    return (Number(montant) || 0).toLocaleString(
        "fr-FR",
        { maximumFractionDigits: 0 }
    ) + " FBu";
}

function echapperHTML(valeur) {

    return String(valeur ?? "").replace(
        /[&<>"']/g,
        function(c) {

            const caracteres = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return caracteres[c];
        }
    );
}

function afficherNomEtablissement() {

    const parametres = lireDonnees(
        "quincaillerie_parametres"
    );

    afficherValeur(
        "nomEtablissementRapport",
        parametres.nom || "EMIX MANAGER"
    );
}

// ========================================
// VERIFICATION DE LA PERIODE
// ========================================

function verifierPeriode() {

    const dateDebut = document.getElementById("dateDebut");
    const dateFin = document.getElementById("dateFin");

    if (!dateDebut || !dateFin) return false;

    const debut = dateDebut.value;
    const fin = dateFin.value;

    if (debut && fin && debut > fin) {

        alert(
            "La date de dÃ©but doit Ãªtre antÃ©rieure Ã  la date de fin."
        );

        return false;
    }

    return true;
}

// ========================================
// PERIODES RAPIDES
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
// CALCUL DES REMBOURSEMENTS
// ========================================

function calculerRemboursementsParVente(remboursements) {

    const resultat = {};

    remboursements.forEach(function(remboursement) {

        const id = String(remboursement.venteId || "");

        if (!id) return;

        resultat[id] = (resultat[id] || 0) +
            (Number(remboursement.montant) || 0);
    });

    return resultat;
}

// ========================================
// CALCUL DES PAIEMENTS INITIAUX
// ========================================

function calculerPaiementsInitiaux(
    ventes,
    remboursements
) {

    const remboursementsParVente =
        calculerRemboursementsParVente(remboursements);

    return ventes.reduce(function(total, vente) {

        const id = String(vente.id || "");

        const rembourse =
            remboursementsParVente[id] || 0;

        const paiementInitial = Math.max(
            0,
            (Number(vente.montantPaye) || 0) - rembourse
        );

        return total + paiementInitial;

    }, 0);
}

// ========================================
// CALCUL DU BENEFICE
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

            const prixVente =
                Number(detail.prixUnitaire) || 0;

            chiffreAffaires += prixVente * quantite;

            if (
                detail.prixAchat === undefined ||
                detail.prixAchat === null ||
                detail.prixAchat === ""
            ) {

                lignesSansPrixAchat++;

            } else {

                coutAchats +=
                    (Number(detail.prixAchat) || 0) *
                    quantite;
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
// GENERATION DU RAPPORT
// ========================================

function genererRapport() {

    if (!verifierPeriode()) return;

    const debut = document.getElementById("dateDebut").value;
    const fin = document.getElementById("dateFin").value;

    const donnees = chargerDonneesRapport();

    const ventesPeriode = donnees.ventes.filter(
        function(vente) {
            return dateDansPeriode(
                vente.date,
                debut,
                fin
            );
        }
    );

    const remboursementsPeriode =
        donnees.remboursements.filter(
            function(remboursement) {
                return dateDansPeriode(
                    remboursement.date,
                    debut,
                    fin
                );
            }
        );

    rapportActuel = {
        ventes: ventesPeriode,
        remboursements: remboursementsPeriode
    };

    const chiffreAffaires = ventesPeriode.reduce(
        function(total, vente) {
            return total +
                (Number(vente.montantTotal) || 0);
        },
        0
    );

    const paiementsInitiaux =
        calculerPaiementsInitiaux(
            ventesPeriode,
            donnees.remboursements
        );

    const totalRemboursements =
        remboursementsPeriode.reduce(
            function(total, remboursement) {
                return total +
                    (Number(remboursement.montant) || 0);
            },
            0
        );

    const montantEncaisse =
        paiementsInitiaux + totalRemboursements;

    const dettesRestantes = ventesPeriode.reduce(
        function(total, vente) {
            return total + Math.max(
                0,
                Number(vente.resteAPayer) || 0
            );
        },
        0
    );

    const resultatBenefice =
        calculerBenefice(ventesPeriode);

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

    afficherValeur(
        "nombreVentes",
        ventesPeriode.length
    );

    afficherValeur(
        "nombreOperations",
        ventesPeriode.length +
        remboursementsPeriode.length
    );

    afficherValeur(
        "titrePeriode",
        (debut ? formaterDate(debut) : "DÃ©but") +
        " au " +
        (fin ? formaterDate(fin) : "Fin")
    );

    afficherTableauVentes(ventesPeriode);

    afficherTableauRemboursements(
        remboursementsPeriode
    );

    const note = document.getElementById("noteBenefice");

    if (note) {

        note.textContent = resultatBenefice.incomplet

            ? "Attention : certaines lignes ne possÃ¨dent pas de prix d'achat. Le bÃ©nÃ©fice affichÃ© est incomplet."

            : "BÃ©nÃ©fice brut estimÃ© : chiffre d'affaires moins coÃ»t d'achat. Les autres charges ne sont pas dÃ©duites.";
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
                <td colspan="7" style="text-align:center;padding:20px;">
                    Aucune vente pour cette pÃ©riode.
                </td>
            </tr>
        `;

        return;
    }

    tableau.innerHTML = ventes.map(function(vente) {

        const mode = vente.modePaiement === "cash"
            ? "Comptant"
            : "CrÃ©dit";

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
                    Aucun remboursement pour cette pÃ©riode.
                </td>
            </tr>
        `;

        return;
    }

    tableau.innerHTML = remboursements.map(
        function(remboursement) {

            return `
                <tr>
                    <td>${formaterDateHeure(remboursement.date)}</td>
                    <td>${echapperHTML(remboursement.numeroVente || "-")}</td>
                    <td>${echapperHTML(remboursement.client || "-")}</td>
                    <td>${formaterMontant(remboursement.montant)}</td>
                </tr>
            `;
        }
    ).join("");
}

// ========================================
// CREATION DU CSV
// ========================================

function creerContenuCSV() {

    const donnees = chargerDonneesRapport();

    const debut = document.getElementById("dateDebut").value;
    const fin = document.getElementById("dateFin").value;

    const ventes = donnees.ventes.filter(
        vente => dateDansPeriode(vente.date, debut, fin)
    );

    const remboursements = donnees.remboursements.filter(
        remboursement =>
            dateDansPeriode(remboursement.date, debut, fin)
    );

    const paiementsInitiaux =
        calculerPaiementsInitiaux(
            ventes,
            donnees.remboursements
        );

    const totalRemboursements = remboursements.reduce(
        (total, remboursement) =>
            total + (Number(remboursement.montant) || 0),
        0
    );

    const chiffreAffaires = ventes.reduce(
        (total, vente) =>
            total + (Number(vente.montantTotal) || 0),
        0
    );

    const montantEncaisse =
        paiementsInitiaux + totalRemboursements;

    const dettes = ventes.reduce(
        (total, vente) =>
            total + Math.max(
                0,
                Number(vente.resteAPayer) || 0
            ),
        0
    );

    const benefice = calculerBenefice(ventes);

    const lignes = [
        ["EMIX MANAGER"],
        [donnees.parametres.nom || "EMIX MANAGER"],
        ["RAPPORT FINANCIER"],
        ["PÃ©riode", debut, "au", fin],
        ["Date d'Ã©dition", obtenirDateHeureLocale()],
        [],
        ["RESUME FINANCIER"],
        ["Indicateur", "Montant"],
        ["Chiffre d'affaires", chiffreAffaires],
        ["Paiements initiaux", paiementsInitiaux],
        ["Remboursements", totalRemboursements],
        ["Total encaissÃ©", montantEncaisse],
        ["Dettes restantes", dettes],
        ["CoÃ»t d'achat estimÃ©", benefice.coutAchats],
        ["BÃ©nÃ©fice brut estimÃ©", benefice.benefice],
        [],
        ["HISTORIQUE DES VENTES"],
        [
            "Date",
            "NumÃ©ro",
            "Client",
            "TÃ©lÃ©phone",
            "Mode",
            "Total FBu",
            "PayÃ© FBu",
            "Reste FBu",
            "Statut"
        ]
    ];

    ventes.forEach(function(vente) {

        lignes.push([
            vente.date || "",
            vente.numero || "",
            vente.client || "",
            vente.telephone || "",
            vente.modePaiement || "",
            Number(vente.montantTotal) || 0,
            Number(vente.montantPaye) || 0,
            Number(vente.resteAPayer) || 0,
            vente.statut || ""
        ]);
    });

    lignes.push([]);
    lignes.push(["HISTORIQUE DES REMBOURSEMENTS"]);

    lignes.push([
        "Date",
        "RÃ©fÃ©rence vente",
        "Client",
        "TÃ©lÃ©phone",
        "Montant FBu"
    ]);

    remboursements.forEach(function(remboursement) {

        lignes.push([
            remboursement.date || "",
            remboursement.numeroVente || "",
            remboursement.client || "",
            remboursement.telephone || "",
            Number(remboursement.montant) || 0
        ]);
    });

    function formaterCellule(valeur) {

        if (
            typeof valeur === "number" &&
            Number.isFinite(valeur)
        ) {
            return String(valeur);
        }

        let texte = String(valeur ?? "");

        if (/^[\s]*[=+\-@]/.test(texte)) {
            texte = "'" + texte;
        }

        return '"' + texte.replace(/"/g, '""') + '"';
    }

    return "\uFEFF" + lignes.map(
        ligne => ligne.map(formaterCellule).join(";")
    ).join("\r\n");
}

// ========================================
// EXPORTATION CSV
// ========================================

function exporterRapportCSV() {

    if (!verifierPeriode()) return;

    try {

        const contenu = creerContenuCSV();

        const blob = new Blob(
            [contenu],
            { type: "text/csv;charset=utf-8;" }
        );

        const nomFichier =
            "RAPPORT_EMIX_" +
            obtenirDateLocale() +
            ".csv";

        if (window.cordova) {

            sauvegarderCSVAndroid(
                blob,
                nomFichier
            );

        } else {

            telechargerDansNavigateur(
                blob,
                nomFichier
            );
        }

    } catch (erreur) {

        console.error(erreur);

        alert("Impossible de gÃ©nÃ©rer le rapport CSV.");
    }
}

// ========================================
// TELECHARGEMENT NAVIGATEUR
// ========================================

function telechargerDansNavigateur(blob, nomFichier) {

    const url = URL.createObjectURL(blob);

    const lien = document.createElement("a");

    lien.href = url;
    lien.download = nomFichier;

    document.body.appendChild(lien);

    lien.click();

    lien.remove();

    setTimeout(function() {

        URL.revokeObjectURL(url);

    }, 3000);
}

// ========================================
// SAUVEGARDE CSV ANDROID
// ========================================

function sauvegarderCSVAndroid(blob, nomFichier) {

    if (
        !window.resolveLocalFileSystemURL ||
        !window.cordova ||
        !cordova.file
    ) {

        alert("Le service de fichiers Android est indisponible.");

        return;
    }

    const dossier =
        cordova.file.externalDataDirectory ||
        cordova.file.dataDirectory;

    if (!dossier) {

        alert("Dossier de sauvegarde introuvable.");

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

                                alert("Erreur d'Ã©criture du rapport CSV.");
                            };

                            writer.onwriteend = function() {

                                const chemin =
                                    entreeFichier.nativeURL;

                                partagerFichierCSV(chemin);
                            };

                            writer.write(blob);
                        },

                        function(erreur) {

                            console.error(erreur);

                            alert("Impossible de crÃ©er le fichier CSV.");
                        }
                    );
                },

                function(erreur) {

                    console.error(erreur);

                    alert("Impossible d'accÃ©der au fichier CSV.");
                }
            );
        },

        function(erreur) {

            console.error(erreur);

            alert("Impossible d'accÃ©der au stockage Android.");
        }
    );
}

// ========================================
// PARTAGE DU FICHIER
// ========================================

function partagerFichierCSV(chemin) {

    if (
        !window.plugins ||
        !window.plugins.socialsharing
    ) {

        alert(
            "Le rapport est enregistrÃ© dans le stockage de l'application, mais le partage est indisponible."
        );

        return;
    }

    try {

        const resultat =
            window.plugins.socialsharing.share(
                "Voici votre rapport EMIX MANAGER.",
                "Rapport commercial",
                chemin,
                null
            );

        if (
            resultat &&
            typeof resultat.then === "function"
        ) {

            resultat.then(function() {

                console.log("Partage terminÃ©.");

            }).catch(function(erreur) {

                console.error(erreur);

                alert("Le partage du rapport a Ã©chouÃ©.");
            });
        }

    } catch (erreur) {

        console.error(erreur);

        alert("Impossible d'ouvrir le partage Android.");
    }
}

// ========================================
// RAPPORT IMPRIMABLE
// ========================================

function creerHTMLRapportImprimable() {

    genererRapport();

    const debut = document.getElementById("dateDebut").value;
    const fin = document.getElementById("dateFin").value;

    const nom = lireDonnees(
        "quincaillerie_parametres"
    ).nom || "EMIX MANAGER";

    const ventes = rapportActuel.ventes;
    const remboursements = rapportActuel.remboursements;

    const lignesVentes = ventes.map(function(vente) {

        return `
            <tr>
                <td>${echapperHTML(vente.numero || "-")}</td>
                <td>${formaterDate(vente.date)}</td>
                <td>${echapperHTML(vente.client || "-")}</td>
                <td>${formaterMontant(vente.montantTotal)}</td>
                <td>${formaterMontant(vente.montantPaye)}</td>
                <td>${formaterMontant(vente.resteAPayer)}</td>
            </tr>
        `;

    }).join("");

    const lignesRemboursements = remboursements.map(
        function(remboursement) {

            return `
                <tr>
                    <td>${formaterDate(remboursement.date)}</td>
                    <td>${echapperHTML(remboursement.numeroVente || "-")}</td>
                    <td>${echapperHTML(remboursement.client || "-")}</td>
                    <td>${formaterMontant(remboursement.montant)}</td>
                </tr>
            `;
        }
    ).join("");

    return `
        <!DOCTYPE html>
        <html lang="fr">
        <head>
            <meta charset="UTF-8">

            <title>Rapport commercial</title>

            <style>
                body {
                    font-family: Arial, sans-serif;
                    padding: 20px;
                    color: #222;
                }

                h1, h2 {
                    color: #123b68;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-bottom: 25px;
                }

                th, td {
                    border: 1px solid #ccc;
                    padding: 8px;
                    font-size: 11px;
                    text-align: left;
                }

                th {
                    background: #e8f0fa;
                }

                @page {
                    size: A4 landscape;
                    margin: 12mm;
                }
            </style>
        </head>

        <body>

            <h1>${echapperHTML(nom)}</h1>

            <h2>RAPPORT COMMERCIAL ET FINANCIER</h2>

            <p>
                PÃ©riode :
                ${formaterDate(debut)}
                au
                ${formaterDate(fin)}
            </p>

            <p>
                Ã‰ditÃ© le : ${obtenirDateHeureLocale()}
            </p>

            <h2>Historique des ventes</h2>

            <table>
                <thead>
                    <tr>
                        <th>NumÃ©ro</th>
                        <th>Date</th>
                        <th>Client</th>
                        <th>Total</th>
                        <th>PayÃ©</th>
                        <th>Reste</th>
                    </tr>
                </thead>

                <tbody>
                    ${lignesVentes}
                </tbody>
            </table>

            <h2>Historique des remboursements</h2>

            <table>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Vente</th>
                        <th>Client</th>
                        <th>Montant</th>
                    </tr>
                </thead>

                <tbody>
                    ${lignesRemboursements}
                </tbody>
            </table>

            <p>Document gÃ©nÃ©rÃ© par EMIX MANAGER.</p>

        </body>
        </html>
    `;
}

// ========================================
// EXPORTATION PDF / IMPRESSION
// ========================================

function exporterRapportPDF() {

    if (!verifierPeriode()) return;

    try {

        const html = creerHTMLRapportImprimable();

        if (window.cordova) {

            alert(
                "Le rapport imprimable est prÃ©parÃ©. Pour obtenir un PDF sur Android, il faut utiliser une fonction de gÃ©nÃ©ration PDF compatible ou ouvrir ce document dans une application adaptÃ©e."
            );

            return;
        }

        const fenetre = window.open("", "_blank");

        if (!fenetre) {

            alert("Impossible d'ouvrir le rapport.");

            return;
        }

        fenetre.document.open();
        fenetre.document.write(html);
        fenetre.document.close();

        fenetre.onload = function() {

            fenetre.focus();
            fenetre.print();
        };

    } catch (erreur) {

        console.error(erreur);

        alert("Impossible de prÃ©parer le rapport imprimable.");
    }
}

