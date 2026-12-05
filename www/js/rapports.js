
document.addEventListener("DOMContentLoaded", initialiserRapports);

// ========================================
// VARIABLES
// ========================================

let rapportActuel = {
    ventes: [],
    remboursements: []
};

// ========================================
// INITIALISATION
// ========================================

function initialiserRapports() {

    const dateDebut = document.getElementById("dateDebut");
    const dateFin = document.getElementById("dateFin");

    if (!dateDebut || !dateFin) return;

    const aujourdHui = new Date();

    const date = aujourdHui.toISOString().slice(0, 10);

    dateDebut.value = date.slice(0, 7) + "-01";
    dateFin.value = date;

    afficherNomEtablissement();

    genererRapport();
}

// ========================================
// LECTURE DES DONNEES
// ========================================

function lireDonnees(cle) {

    try {

        const donnees = JSON.parse(localStorage.getItem(cle));

        if (cle === "quincaillerie_parametres") {
            return donnees && typeof donnees === "object"
                ? donnees
                : {};
        }

        return Array.isArray(donnees) ? donnees : [];

    } catch (erreur) {

        console.error("Erreur de lecture :", cle, erreur);

        return cle === "quincaillerie_parametres" ? {} : [];
    }
}

// ========================================
// SAUVEGARDE DES DONNEES DU RAPPORT
// ========================================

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

    const element = document.getElementById("nomEtablissementRapport");

    if (element) {

        element.textContent =
            parametres.nom || "QUINCAILLERIE MANAGER";
    }
}

// ========================================
// FORMATAGE
// ========================================

function formaterMontant(montant) {

    return Number(montant || 0).toLocaleString("fr-FR", {
        maximumFractionDigits: 0
    }) + " FBu";
}

function formaterDate(date) {

    if (!date) return "-";

    const valeur = new Date(date);

    if (isNaN(valeur.getTime())) return "-";

    return valeur.toLocaleDateString("fr-FR");
}

function formaterDateHeure(date) {

    if (!date) return "-";

    const valeur = new Date(date);

    if (isNaN(valeur.getTime())) return "-";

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

// ========================================
// CHOIX RAPIDE DE PERIODE
// ========================================

function choisirPeriode(type) {

    const aujourdHui = new Date();

    const fin = aujourdHui.toISOString().slice(0, 10);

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

        (Array.isArray(vente.details) ? vente.details : [])
            .forEach(function(detail) {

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
                        Number(detail.prixAchat) * quantite;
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

    const debut = document.getElementById("dateDebut").value;
    const fin = document.getElementById("dateFin").value;

    if (debut && fin && debut > fin) {

        alert("La date de début doit être antérieure à la date de fin.");

        return;
    }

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

    const remboursementsParVente =
        calculerRemboursementsParVente(remboursements);

    // CHIFFRE D'AFFAIRES

    const chiffreAffaires = ventesPeriode.reduce(function(total, vente) {

        return total + (Number(vente.montantTotal) || 0);

    }, 0);

    // ENCAISSEMENTS INITIAUX

    const montantEncaisse = ventesPeriode.reduce(function(total, vente) {

        const rembourse =
            remboursementsParVente[String(vente.id)] || 0;

        const paiementInitial = Math.max(
            0,
            (Number(vente.montantPaye) || 0) - rembourse
        );

        return total + paiementInitial;

    }, 0);

    // DETTES ACTUELLES SUR TOUTES LES VENTES

    const dettesRestantes = ventes.reduce(function(total, vente) {

        return total + Math.max(
            0,
            Number(vente.resteAPayer) || 0
        );

    }, 0);

    // REMBOURSEMENTS DE LA PERIODE

    const totalRemboursements = remboursementsPeriode.reduce(
        function(total, remboursement) {

            return total + (Number(remboursement.montant) || 0);

        }, 0
    );

    // BENEFICE

    const resultatBenefice = calculerBenefice(ventesPeriode);

    const benefice = resultatBenefice.benefice;

    // STATISTIQUES

    afficherValeur("chiffreAffaires", formaterMontant(chiffreAffaires));

    afficherValeur("montantEncaisse", formaterMontant(montantEncaisse));

    afficherValeur("dettesRestantes", formaterMontant(dettesRestantes));

    afficherValeur(
        "totalRemboursements",
        formaterMontant(totalRemboursements)
    );

    afficherValeur(
        "beneficeEstime",
        formaterMontant(benefice)
    );

    afficherValeur("nombreVentes", ventesPeriode.length);

    afficherValeur(
        "nombreOperations",
        ventesPeriode.length + remboursementsPeriode.length
    );

    // TITRE DE LA PERIODE

    const titre = document.getElementById("titrePeriode");

    if (titre) {

        titre.textContent =
            (debut ? formaterDate(debut) : "Début") +
            " au " +
            (fin ? formaterDate(fin) : "Fin");
    }

    // AFFICHAGE DES TABLEAUX

    afficherTableauVentes(ventesPeriode);

    afficherTableauRemboursements(remboursementsPeriode);

    // NOTE SUR LE BENEFICE

    const noteBenefice = document.getElementById("noteBenefice");

    if (noteBenefice) {

        noteBenefice.textContent = resultatBenefice.incomplet
            ? "Attention : certaines anciennes lignes de vente ne possèdent pas de prix d'achat enregistré. Le bénéfice affiché est incomplet."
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

        let mode = vente.modePaiement === "cash"
            ? "Comptant"
            : "Crédit";

        return `
            <tr>
                <td>${echapperHTML(vente.numero)}</td>

                <td>${formaterDateHeure(vente.date)}</td>

                <td>${echapperHTML(vente.client)}</td>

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
// EXPORTATION CSV
// ========================================

function exporterRapportCSV() {

    const debut = document.getElementById("dateDebut").value;
    const fin = document.getElementById("dateFin").value;

    if (debut && fin && debut > fin) {

        alert("La date de début doit être antérieure à la date de fin.");

        return;
    }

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

    const remboursementsParVente =
        calculerRemboursementsParVente(remboursements);

    const chiffreAffaires = ventesPeriode.reduce(function(total, vente) {

        return total + (Number(vente.montantTotal) || 0);

    }, 0);

    const montantEncaisse = ventesPeriode.reduce(function(total, vente) {

        const rembourse =
            remboursementsParVente[String(vente.id)] || 0;

        return total + Math.max(
            0,
            (Number(vente.montantPaye) || 0) - rembourse
        );

    }, 0);

    const dettesRestantes = ventes.reduce(function(total, vente) {

        return total + Math.max(
            0,
            Number(vente.resteAPayer) || 0
        );

    }, 0);

    const totalRemboursements = remboursementsPeriode.reduce(
        function(total, remboursement) {

            return total + (Number(remboursement.montant) || 0);

        }, 0
    );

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
        new Date().toLocaleString("fr-FR")
    ]);

    lignes.push([]);

    lignes.push(["RESUME FINANCIER"]);
    lignes.push(["INDICATEUR", "MONTANT / VALEUR"]);

    lignes.push(["Chiffre d'affaires", chiffreAffaires]);
    lignes.push(["Paiements initiaux", montantEncaisse]);
    lignes.push(["Remboursements de la période", totalRemboursements]);
    lignes.push(["Dettes restantes sur toutes les ventes", dettesRestantes]);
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

    const contenu = "\uFEFF" + lignes.map(function(ligne) {

        return ligne.map(formaterCellule).join(";");

    }).join("\r\n");

    const fichier = new Blob(
        [contenu],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(fichier);

    const lien = document.createElement("a");

    lien.href = url;

    lien.download =
        "RAPPORT_QUINCAILLERIE_" +
        new Date().toISOString().slice(0, 10) +
        ".csv";

    document.body.appendChild(lien);

    lien.click();

    document.body.removeChild(lien);

    setTimeout(function() {

        URL.revokeObjectURL(url);

    }, 1000);

    alert("Rapport CSV téléchargé avec succès !");
}
