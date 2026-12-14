
document.addEventListener("DOMContentLoaded", initialiserStock);

let produits = [];
let mouvements = [];

function initialiserStock() {
    chargerDonnees();

    remplirListeProduits();
    afficherEtatStock();
    afficherHistorique();
    afficherStatistiquesStock();

    document.getElementById("stockForm")
        .addEventListener("submit", enregistrerMouvement);

    document.getElementById("rechercheStock")
        .addEventListener("input", afficherEtatStock);

    const filtreActiviteStock = document.getElementById("filtreActiviteStock");
    if (filtreActiviteStock) {
        filtreActiviteStock.addEventListener("change", afficherEtatStock);
    }

    document.getElementById("typeMouvement")
        .addEventListener("change", changerLibelleQuantite);

    document.getElementById("resetStock")
        .addEventListener("click", function () {
            document.getElementById("stockMessage").textContent = "";
            changerLibelleQuantite();
        });

    changerLibelleQuantite();
}

// CHARGEMENT DES DONNEES
function chargerDonnees() {
    try {
        produits = JSON.parse(
            localStorage.getItem("quincaillerie_produits")
        ) || [];

        mouvements = JSON.parse(
            localStorage.getItem("quincaillerie_mouvements")
        ) || [];

        if (!Array.isArray(produits)) produits = [];
        if (!Array.isArray(mouvements)) mouvements = [];

    } catch (erreur) {
        produits = [];
        mouvements = [];
        console.error("Erreur de chargement :", erreur);
    }
}

// SAUVEGARDE SECURISEE DES DEUX LISTES
function sauvegarderDonnees(produitsAvant, mouvementsAvant) {
    const ancienneValeurProduits =
        localStorage.getItem("quincaillerie_produits");

    const ancienneValeurMouvements =
        localStorage.getItem("quincaillerie_mouvements");

    try {
        localStorage.setItem(
            "quincaillerie_produits",
            JSON.stringify(produits)
        );

        localStorage.setItem(
            "quincaillerie_mouvements",
            JSON.stringify(mouvements)
        );

        return true;

    } catch (erreur) {
        // Restaurer les anciennes valeurs si une sauvegarde échoue
        try {
            if (ancienneValeurProduits === null) {
                localStorage.removeItem("quincaillerie_produits");
            } else {
                localStorage.setItem(
                    "quincaillerie_produits",
                    ancienneValeurProduits
                );
            }

            if (ancienneValeurMouvements === null) {
                localStorage.removeItem("quincaillerie_mouvements");
            } else {
                localStorage.setItem(
                    "quincaillerie_mouvements",
                    ancienneValeurMouvements
                );
            }
        } catch (erreurRestauration) {
            console.error("Erreur de restauration :", erreurRestauration);
        }

        produits = produitsAvant;
        mouvements = mouvementsAvant;

        console.error("Erreur de sauvegarde :", erreur);
        return false;
    }
}

// SECURISER LES TEXTES
function echapperHTML(valeur) {
    return String(valeur ?? "").replace(/[&<>"']/g, function (caractere) {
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

// FORMAT DES QUANTITES
function formaterQuantite(valeur) {
    return Number(valeur || 0).toLocaleString("fr-FR", {
        maximumFractionDigits: 2
    });
}

// FORMAT DES DATES
function formaterDate(date) {
    const valeur = new Date(date);

    if (isNaN(valeur.getTime())) return "-";

    return valeur.toLocaleString("fr-FR");
}

// TYPES D'ACTIVITE : compatibilité avec les anciennes fiches
function typeActiviteProduit(produit) {
    const types = ["pharmacie", "boutique", "quincaillerie", "restaurant", "bar"];
    return types.includes(produit.typeActivite) ? produit.typeActivite : "non_classe";
}

function libelleActivite(type) {
    const noms = {
        pharmacie: "💊 Pharmacie",
        boutique: "🛍️ Boutique",
        quincaillerie: "🔧 Quincaillerie",
        restaurant: "🍽️ Restaurant",
        bar: "🍺 Bar / Cabaret",
        non_classe: "📁 Produits non classés"
    };
    return noms[type] || "Quincaillerie";
}

// LISTE DES PRODUITS
function remplirListeProduits() {
    const select = document.getElementById("produitStock");

    select.innerHTML = '<option value="">Choisir un produit</option>';

    const ordre = ["pharmacie", "boutique", "quincaillerie", "restaurant", "bar", "non_classe"];
    ordre.forEach(function (type) {
        const groupe = produits.filter(function (produit) {
            return typeActiviteProduit(produit) === type;
        });
        if (!groupe.length) return;

        const optgroup = document.createElement("optgroup");
        optgroup.label = libelleActivite(type);

        groupe.forEach(function (produit) {
            const option = document.createElement("option");
            option.value = produit.id;
            option.textContent =
                (produit.code || "") + " - " +
                (produit.nom || "Produit sans nom") +
                " (Stock : " + formaterQuantite(produit.quantite) + ")";
            optgroup.appendChild(option);
        });
        select.appendChild(optgroup);
    });
}

// LIBELLE ET VALIDATION DE LA QUANTITE
function changerLibelleQuantite() {
    const type = document.getElementById("typeMouvement").value;
    const label = document.getElementById("labelQuantite");
    const input = document.getElementById("quantiteMouvement");

    if (type === "entree") {
        label.textContent = "Quantité à ajouter";
        input.placeholder = "Exemple : 10";
        input.min = "0.01";

    } else if (type === "sortie") {
        label.textContent = "Quantité à retirer";
        input.placeholder = "Exemple : 5";
        input.min = "0.01";

    } else {
        label.textContent = "Nouvelle quantité réelle";
        input.placeholder = "Exemple : 25 (ou 0)";
        input.min = "0";
    }
}

// ENREGISTRER UN MOUVEMENT
function enregistrerMouvement(event) {
    event.preventDefault();

    chargerDonnees();

    const produitId = document.getElementById("produitStock").value;
    const type = document.getElementById("typeMouvement").value;

    const quantiteSaisie = Number(
        document.getElementById("quantiteMouvement").value
    );

    const motif = document.getElementById("motifMouvement")
        .value.trim();

    if (!produitId) {
        afficherMessage("Veuillez choisir un produit.", "red");
        return;
    }

    if (!["entree", "sortie", "ajustement"].includes(type)) {
        afficherMessage("Type de mouvement invalide.", "red");
        return;
    }

    if (
        !Number.isFinite(quantiteSaisie) ||
        quantiteSaisie < 0 ||
        ((type === "entree" || type === "sortie") && quantiteSaisie === 0)
    ) {
        afficherMessage("Veuillez saisir une quantité valide.", "red");
        return;
    }

    const produit = produits.find(function (element) {
        return String(element.id) === String(produitId);
    });

    if (!produit) {
        afficherMessage("Produit introuvable.", "red");
        return;
    }

    const ancienneQuantite = Number(produit.quantite);

    if (!Number.isFinite(ancienneQuantite) || ancienneQuantite < 0) {
        afficherMessage("La quantité actuelle du produit est invalide.", "red");
        return;
    }

    let nouvelleQuantite = ancienneQuantite;
    let quantiteMouvement = quantiteSaisie;

    if (type === "entree") {
        nouvelleQuantite = ancienneQuantite + quantiteSaisie;
    }

    if (type === "sortie") {
        if (quantiteSaisie > ancienneQuantite) {
            afficherMessage(
                "Stock insuffisant. Disponible : " +
                formaterQuantite(ancienneQuantite),
                "red"
            );
            return;
        }

        nouvelleQuantite = ancienneQuantite - quantiteSaisie;
    }

    if (type === "ajustement") {
        nouvelleQuantite = quantiteSaisie;

        quantiteMouvement = Math.abs(
            nouvelleQuantite - ancienneQuantite
        );
    }

    if (!Number.isFinite(nouvelleQuantite)) {
        afficherMessage("Quantité finale invalide.", "red");
        return;
    }

    // COPIES POUR POUVOIR ANNULER EN CAS D'ERREUR
    const produitsAvant = JSON.parse(JSON.stringify(produits));
    const mouvementsAvant = JSON.parse(JSON.stringify(mouvements));

    produit.quantite = nouvelleQuantite;

    const mouvement = {
        id: Date.now(),
        produitId: produit.id,
        produitNom: produit.nom,
        codeProduit: produit.code || "",
        type: type,
        quantite: quantiteMouvement,
        ancienneQuantite: ancienneQuantite,
        nouvelleQuantite: nouvelleQuantite,
        motif: motif || "Aucune observation",
        date: new Date().toISOString()
    };

    mouvements.unshift(mouvement);

    if (!sauvegarderDonnees(produitsAvant, mouvementsAvant)) {
        afficherMessage(
            "Erreur : impossible d'enregistrer les données. Vérifiez l'espace disponible.",
            "red"
        );
        return;
    }

    // ACTUALISER L'INTERFACE
    remplirListeProduits();
    afficherEtatStock();
    afficherHistorique();
    afficherStatistiquesStock();

    document.getElementById("stockForm").reset();
    changerLibelleQuantite();

    afficherMessage(
        "Mouvement enregistré. Nouveau stock : " +
        formaterQuantite(nouvelleQuantite),
        "green"
    );
}

// AFFICHER UN MESSAGE
function afficherMessage(texte, couleur) {
    const message = document.getElementById("stockMessage");

    message.textContent = texte;
    message.style.color = couleur;
}

// ETAT DU STOCK
function obtenirEtatStock(produit) {
    const quantite = Number(produit.quantite) || 0;
    const seuil = Number(produit.stockMinimum) || 0;

    if (quantite <= 0) {
        return {
            texte: "Rupture",
            classe: "stock-empty"
        };
    }

    if (quantite <= seuil) {
        return {
            texte: "Stock faible",
            classe: "stock-alert"
        };
    }

    return {
        texte: "Normal",
        classe: "stock-normal"
    };
}

// AFFICHER LE STOCK
function afficherEtatStock() {
    chargerDonnees();

    const tableau = document.getElementById("tableStock");

    const recherche = document.getElementById("rechercheStock")
        .value.trim().toLowerCase();

    const filtre = document.getElementById("filtreActiviteStock");
    const typeChoisi = filtre ? filtre.value : "all";

    const resultat = produits.filter(function (produit) {
        const code = String(produit.code || "").toLowerCase();
        const nom = String(produit.nom || "").toLowerCase();
        const correspondRecherche = code.includes(recherche) || nom.includes(recherche);
        const correspondType = typeChoisi === "all" || typeActiviteProduit(produit) === typeChoisi;
        return correspondRecherche && correspondType;
    });

    if (resultat.length === 0) {
        tableau.innerHTML = `
            <tr>
                <td colspan="7" class="stock-empty-row">
                    Aucun produit trouvé.
                </td>
            </tr>
        `;
        return;
    }

    function ligneStock(produit) {
        const etat = obtenirEtatStock(produit);
        return `
            <tr>
                <td>${echapperHTML(produit.code || "-")}</td>
                <td>${echapperHTML(produit.nom || "-")}</td>
                <td>${echapperHTML(produit.categorie || "-")}</td>
                <td>${echapperHTML(produit.unite || "-")}</td>
                <td>${formaterQuantite(produit.quantite)}</td>
                <td>${formaterQuantite(produit.stockMinimum)}</td>
                <td><span class="stock-badge ${etat.classe}">${etat.texte}</span></td>
            </tr>
        `;
    }

    if (typeChoisi === "all") {
        const groupesHTML = [];
        ["pharmacie", "boutique", "quincaillerie", "restaurant", "bar", "non_classe"].forEach(function (type) {
            const groupe = resultat.filter(function (produit) {
                return typeActiviteProduit(produit) === type;
            });
            if (groupe.length) {
                groupesHTML.push(
                    `<tr><td colspan="7" style="background:#eaf1f8;color:#063b70;font-weight:700;">${libelleActivite(type)} — ${groupe.length} produit(s)</td></tr>` +
                    groupe.map(ligneStock).join("")
                );
            }
        });
        tableau.innerHTML = groupesHTML.join("");
    } else {
        tableau.innerHTML = resultat.map(ligneStock).join("");
    }
}

// HISTORIQUE DES MOUVEMENTS
function afficherHistorique() {
    chargerDonnees();

    const tableau = document.getElementById("historiqueStock");

    if (mouvements.length === 0) {
        tableau.innerHTML = `
            <tr>
                <td colspan="7" class="stock-empty-row">
                    Aucun mouvement enregistré.
                </td>
            </tr>
        `;
        return;
    }

    tableau.innerHTML = mouvements.map(function (mouvement) {
        let typeTexte = "Ajustement";
        let classe = "stock-adjust";

        if (mouvement.type === "entree") {
            typeTexte = "Entrée";
            classe = "stock-in";
        } else if (mouvement.type === "sortie") {
            typeTexte = "Sortie";
            classe = "stock-out";
        }

        return `
            <tr>
                <td>${formaterDate(mouvement.date)}</td>
                <td>${echapperHTML(mouvement.produitNom || "-")}</td>
                <td class="${classe}">${typeTexte}</td>
                <td>${formaterQuantite(mouvement.quantite)}</td>
                <td>${formaterQuantite(mouvement.ancienneQuantite)}</td>
                <td>${formaterQuantite(mouvement.nouvelleQuantite)}</td>
                <td>${echapperHTML(mouvement.motif || "-")}</td>
            </tr>
        `;
    }).join("");
}

// STATISTIQUES
function afficherStatistiquesStock() {
    chargerDonnees();

    const totalProduits = produits.length;

    const nombreAlertes = produits.filter(function (produit) {
        const quantite = Number(produit.quantite) || 0;
        const seuil = Number(produit.stockMinimum) || 0;

        return quantite > 0 && quantite <= seuil;
    }).length;

    const nombreRuptures = produits.filter(function (produit) {
        return Number(produit.quantite) <= 0;
    }).length;

    const quantiteTotale = produits.reduce(function (total, produit) {
        return total + (Number(produit.quantite) || 0);
    }, 0);

    document.getElementById("nombreProduits").textContent =
        totalProduits;

    document.getElementById("nombreAlertes").textContent =
        nombreAlertes;

    document.getElementById("nombreRuptures").textContent =
        nombreRuptures;

    document.getElementById("quantiteTotale").textContent =
        formaterQuantite(quantiteTotale);
}

