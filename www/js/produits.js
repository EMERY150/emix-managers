
/* ==========================================
   EMIX MANAGER
   MODULE DE GESTION DES PRODUITS
   Stockage : localStorage
   ========================================== */

const CLE_PRODUITS = "quincaillerie_produits";

/* ==========================================
   ELEMENTS HTML
   ========================================== */

const formulaire = document.getElementById("productForm");
const tableau = document.getElementById("productTable");
const recherche = document.getElementById("searchProduct");
const message = document.getElementById("productMessage");

const champId = document.getElementById("productId");
const champCode = document.getElementById("code");
const champNom = document.getElementById("nom");
const champCategorie = document.getElementById("categorie");
const champUnite = document.getElementById("unite");
const champPrixAchat = document.getElementById("prixAchat");
const champPrixVente = document.getElementById("prixVente");
const champQuantite = document.getElementById("quantite");
const champStockMinimum = document.getElementById("stockMinimum");

const boutonEnregistrer = document.getElementById("saveButton");
const boutonAnnuler = document.getElementById("cancelButton");


/* ==========================================
   1. CHARGER LES PRODUITS
   ========================================== */

function chargerProduits() {

    try {

        const donnees = localStorage.getItem(CLE_PRODUITS);

        if (!donnees) {
            return [];
        }

        const produits = JSON.parse(donnees);

        return Array.isArray(produits) ? produits : [];

    } catch (erreur) {

        console.error("Erreur de lecture :", erreur);
        return [];

    }

}


/* ==========================================
   2. ENREGISTRER LES PRODUITS
   ========================================== */

function sauvegarderProduits(produits) {

    try {

        localStorage.setItem(
            CLE_PRODUITS,
            JSON.stringify(produits)
        );

        return true;

    } catch (erreur) {

        console.error("Erreur de sauvegarde :", erreur);

        afficherMessage(
            "Impossible d'enregistrer les données.",
            "erreur"
        );

        return false;

    }

}


/* ==========================================
   3. AFFICHER LES MESSAGES
   ========================================== */

function afficherMessage(texte, type = "succes") {

    if (!message) {
        return;
    }

    message.textContent = texte;

    message.style.color =
        type === "erreur" ? "#c0392b" : "#16803c";

}


/* ==========================================
   4. FORMATER LES PRIX
   ========================================== */

function normaliserNomProduit(valeur) {
    return String(valeur || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .replace(/\s+/g, " ")
        .toLocaleLowerCase("fr");
}

function formaterPrix(montant) {

    return Number(montant).toLocaleString("fr-FR") + " FBu";

}


/* ==========================================
   5. SECURISER L'AFFICHAGE HTML
   ========================================== */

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


/* ==========================================
   6. AFFICHER LA LISTE DES PRODUITS
   ========================================== */

function afficherProduits() {

    if (!tableau || !recherche) {
        return;
    }

    const produits = chargerProduits();

    const terme = recherche.value.trim().toLowerCase();

    const resultats = produits.filter(function (produit) {

        return (
            String(produit.nom || "").toLowerCase().includes(terme) ||
            String(produit.code || "").toLowerCase().includes(terme) ||
            String(produit.categorie || "").toLowerCase().includes(terme)
        );

    });

    const filtreActivite = document.getElementById("filterActivityProducts")
        ? document.getElementById("filterActivityProducts").value
        : "all";

    function typeProduitNormalise(produit) {
        return ["pharmacie", "boutique", "quincaillerie", "restaurant", "bar"]
            .includes(produit.typeActivite) ? produit.typeActivite : "non_classe";
    }

    const nomsActivites = {
        pharmacie: "💊 Pharmacie",
        boutique: "🛍️ Boutique",
        quincaillerie: "🔧 Quincaillerie",
        restaurant: "🍽️ Restaurant",
        bar: "🍺 Bar / Cabaret",
        non_classe: "📁 Produits non classés"
    };

    const ordreActivites = ["pharmacie", "boutique", "quincaillerie", "restaurant", "bar", "non_classe"];

    const resultatsFiltres = resultats.filter(function (produit) {
        return filtreActivite === "all" || typeProduitNormalise(produit) === filtreActivite;
    });

    const modeTri = document.getElementById("sortProducts")
        ? document.getElementById("sortProducts").value
        : "az";

    resultatsFiltres.sort(function (a, b) {
        if (modeTri === "za") {
            return String(b.nom || "").localeCompare(String(a.nom || ""), "fr", { sensitivity: "base", numeric: true });
        }
        if (modeTri === "stockAsc") {
            return Number(a.quantite || 0) - Number(b.quantite || 0);
        }
        if (modeTri === "stockDesc") {
            return Number(b.quantite || 0) - Number(a.quantite || 0);
        }
        return String(a.nom || "").localeCompare(String(b.nom || ""), "fr", { sensitivity: "base", numeric: true });
    });

    if (resultatsFiltres.length === 0) {

        tableau.innerHTML = `
            <tr>
                <td colspan="7" style="padding:20px;text-align:center;">
                    Aucun produit trouvé.
                </td>
            </tr>
        `;

        return;

    }

    const afficherLigneProduit = function (produit) {

        const stockFaible =
            Number(produit.quantite) <= Number(produit.stockMinimum);

        const peremption = window.EmixActivites
            ? window.EmixActivites.statutPeremption(produit)
            : null;

        let statut = stockFaible
            ? '<span class="statut-tag statut-faible">Stock faible</span>'
            : '<span class="statut-tag statut-ok">Disponible</span>';

        if (peremption) {
            statut += '<br><span class="statut-tag statut-' +
                peremption.niveau + '">' +
                echapperHTML(peremption.texte) + '</span>';
        }

        const detailsProduit = window.EmixActivites
            ? window.EmixActivites.resume(produit)
            : "";

        const typeNormalise = typeProduitNormalise(produit);
        const typeProduit = typeNormalise === "non_classe"
            ? "À classer"
            : (window.EmixActivites ? window.EmixActivites.libelleType(typeNormalise) : typeNormalise);

        return `
            <tr style="border-bottom:1px solid #e2e8f0;">

                <td style="padding:12px;">
                    ${echapperHTML(produit.code || "-")}
                </td>

                <td style="padding:12px;">
                    <strong>${echapperHTML(produit.nom)}</strong>
                    <br>
                    <small>${echapperHTML(produit.categorie || "")}</small>
                    ${typeProduit ? `<span class="produit-type">${echapperHTML(typeProduit)}</span>` : ""}
                    ${detailsProduit ? `<span class="produit-detail">${echapperHTML(detailsProduit)}</span>` : ""}
                </td>

                <td style="padding:12px;">
                    ${formaterPrix(produit.prixAchat)}
                </td>

                <td style="padding:12px;">
                    ${formaterPrix(produit.prixVente)}
                </td>

                <td style="padding:12px;">
                    ${echapperHTML(produit.quantite)}
                    ${echapperHTML(produit.unite)}
                </td>

                <td style="padding:12px;">
                    ${statut}
                </td>

                <td style="padding:12px;">

                    <button
                        type="button"
                        onclick="modifierProduit('${echapperHTML(produit.id)}')"
                        style="width:auto;padding:8px 12px;margin:3px;background:#0879c9;">
                        Modifier
                    </button>

                    <button
                        type="button"
                        onclick="supprimerProduit('${echapperHTML(produit.id)}')"
                        style="width:auto;padding:8px 12px;margin:3px;background:#c0392b;">
                        Supprimer
                    </button>

                </td>

            </tr>
        `;

    };

    let produitsAffiches = resultatsFiltres;
    if (filtreActivite === "all") {
        const groupes = [];
        ordreActivites.forEach(function (type) {
            const groupe = produitsAffiches.filter(function (produit) {
                return typeProduitNormalise(produit) === type;
            });
            if (groupe.length) {
                groupes.push(
                    `<tr class="activity-group-row"><td colspan="7" style="background:#eaf1f8;color:#123B73;font-weight:700;padding:12px;">${nomsActivites[type]} — ${groupe.length} produit(s)</td></tr>` +
                    groupe.map(afficherLigneProduit).join("")
                );
            }
        });
        tableau.innerHTML = groupes.join("");
    } else {
        tableau.innerHTML = produitsAffiches.map(afficherLigneProduit).join("");
    }

}


/* ==========================================
   7. REINITIALISER LE FORMULAIRE
   ========================================== */

function reinitialiserFormulaire() {

    if (!formulaire) {
        return;
    }

    formulaire.reset();

    champId.value = "";

    champStockMinimum.value = 5;

    if (window.EmixActivites) {
        window.EmixActivites.vider();
    }

    boutonEnregistrer.textContent = "ENREGISTRER LE PRODUIT";

    boutonAnnuler.style.display = "none";

    message.textContent = "";

}


/* ==========================================
   8. AJOUTER OU MODIFIER UN PRODUIT
   ========================================== */

if (formulaire) {

    formulaire.addEventListener("submit", function (event) {

        event.preventDefault();

        let id = champId.value.trim();

        /* Le code est généré après la détection d'une fiche existante. */
        let code = champCode.value.trim();
        const nom = champNom.value.trim();
        const categorie = champCategorie.value.trim();
        const unite = champUnite.value;

        const prixAchat = Number(champPrixAchat.value);
        const prixVente = Number(champPrixVente.value);
        const quantite = Number(champQuantite.value);
        const stockMinimum = Number(champStockMinimum.value);


        /* VERIFIER LE NOM */

        if (!nom) {

            afficherMessage(
                "Veuillez saisir le nom du produit.",
                "erreur"
            );

            return;

        }


        /* VERIFIER LES CHAMPS PROPRES AU TYPE D'ACTIVITE */

        const erreurActivite = window.EmixActivites
            ? window.EmixActivites.valider()
            : "";

        if (erreurActivite) {
            afficherMessage(erreurActivite, "erreur");
            return;
        }

        const typeActivite = window.EmixActivites
            ? window.EmixActivites.courante()
            : "quincaillerie";

        const attributs = window.EmixActivites
            ? window.EmixActivites.lireChamps()
            : {};

        /* VERIFIER LES PRIX ET LES QUANTITES */

        if (
            !Number.isFinite(prixAchat) ||
            !Number.isFinite(prixVente) ||
            !Number.isInteger(quantite) ||
            !Number.isInteger(stockMinimum) ||
            prixAchat < 0 ||
            prixVente < 0 ||
            quantite < 0 ||
            stockMinimum < 0
        ) {

            afficherMessage(
                "Veuillez vérifier les prix et les quantités.",
                "erreur"
            );

            return;

        }


        /* VERIFIER LE PRIX DE VENTE */

        if (prixVente < prixAchat) {

            const confirmation = confirm(
                "Attention : le prix de vente est inférieur au prix d'achat. Continuer ?"
            );

            if (!confirmation) {
                return;
            }

        }


        const produits = chargerProduits();

        /* REUTILISER LA FICHE EXISTANTE SI LE PRODUIT EST A ZERO */
        const nomNormalise = normaliserNomProduit(nom);
        const indexNomExistant = produits.findIndex(function (produit) {
            return normaliserNomProduit(produit.nom) === nomNormalise;
        });

        if (!id && indexNomExistant !== -1) {
            const produitExistant = produits[indexNomExistant];
            const quantiteExistante = Number(produitExistant.quantite ?? 0);

            if (quantiteExistante > 0) {
                afficherMessage(
                    "Ce produit existe déjà avec une quantité en stock. Utilisez Modifier pour mettre à jour sa fiche.",
                    "erreur"
                );
                return;
            }

            id = String(produitExistant.id);
            champId.value = id;

            /* Conserver le code de la fiche à réapprovisionner. */
            if (!code) {
                code = String(produitExistant.code || "");
                champCode.value = code;
            }
        }

        /* Générer un code uniquement pour une nouvelle fiche. */
        if (!code && window.EmixActivites) {
            code = window.EmixActivites.genererCode();
            champCode.value = code;
        }


        /* ======================================
           VERIFIER LE CODE UNIQUE
           ====================================== */

        const codeNormalise = code.trim().toLocaleLowerCase("fr");

        const codeExiste = codeNormalise !== "" &&
            produits.some(function (produit) {

                const codeEnregistre = String(
                    produit.code || ""
                ).trim().toLocaleLowerCase("fr");

                const memeCode = codeEnregistre === codeNormalise;

                const autreProduit =
                    String(produit.id) !== String(id);

                return memeCode && autreProduit;

            });


        if (codeExiste) {

            afficherMessage(
                "Ce code produit existe déjà. Utilisez un autre code.",
                "erreur"
            );

            return;

        }


        /* ======================================
           9. MODIFICATION D'UN PRODUIT
           ====================================== */

        if (id) {

            const index = produits.findIndex(function (produit) {

                return String(produit.id) === String(id);

            });


            if (index === -1) {

                afficherMessage(
                    "Produit introuvable.",
                    "erreur"
                );

                return;

            }


            const ancienneQuantite = Number(
                produits[index].quantite
            );


            produits[index] = {

                ...produits[index],

                code,
                nom,
                categorie,
                unite,
                prixAchat,
                prixVente,
                quantite, stockMinimum, typeActivite, attributs }; if (!sauvegarderProduits(produits)) { return; } /* ENREGISTRER LE CHANGEMENT DE STOCK */

            if (ancienneQuantite !== quantite) {

                enregistrerMouvementLocal(

                    produits[index].id,

                    "ajustement",

                    Math.abs(quantite - ancienneQuantite),

                    ancienneQuantite,

                    quantite,

                    "Modification de la quantité"

                );

            }


            afficherMessage(
                "Produit modifié avec succès."
            );


        } else {


            /* ======================================
               10. NOUVEAU PRODUIT
               ====================================== */

            const nouveauProduit = {

                id: Date.now(),

                code,
                nom,
                categorie,
                unite,

                prixAchat,
                prixVente,

                quantite,
                stockMinimum, typeActivite, attributs, dateCreation: new Date().toISOString()

            };


            produits.push(nouveauProduit);


            if (!sauvegarderProduits(produits)) {
                return;
            }


            /* ENREGISTRER LE STOCK INITIAL */

            if (quantite > 0) {

                enregistrerMouvementLocal(

                    nouveauProduit.id,

                    "entree",

                    quantite,

                    0,

                    quantite,

                    "Stock initial"

                );

            }


            afficherMessage(
                "Produit ajouté avec succès."
            );

        }


        /* Le message de confirmation doit rester visible après la remise à zéro. */
        const texteConfirmation = message ? message.textContent : "";
        const couleurConfirmation = message ? message.style.color : "";

        reinitialiserFormulaire();

        if (message && texteConfirmation) {
            message.textContent = texteConfirmation;
            message.style.color = couleurConfirmation;
        }


        afficherProduits();

    });

}


/* ==========================================
   11. MODIFIER UN PRODUIT
   ========================================== */

function modifierProduit(id) {

    const produits = chargerProduits();

    const produit = produits.find(function (element) {

        return String(element.id) === String(id);

    });


    if (!produit) {

        afficherMessage(
            "Produit introuvable.",
            "erreur"
        );

        return;

    }


    if (window.EmixActivites) {
        window.EmixActivites.charger(produit);
    }

    champId.value = produit.id;

    champCode.value = produit.code || "";
    champNom.value = produit.nom || "";
    champCategorie.value = produit.categorie || "";
    if (window.EmixActivites) {
        window.EmixActivites.definirUnite(produit.unite);
    } else {
        champUnite.value = produit.unite || "";
    }

    champPrixAchat.value = produit.prixAchat ?? 0;
    champPrixVente.value = produit.prixVente ?? 0;

    champQuantite.value = produit.quantite ?? 0;
    champStockMinimum.value = produit.stockMinimum ?? 5;


    boutonEnregistrer.textContent =
        "ENREGISTRER LES MODIFICATIONS";

    boutonAnnuler.style.display = "block";


    afficherMessage(
        "Modification du produit sélectionné."
    );


    window.scrollTo({

        top: 0,

        behavior: "smooth"

    });

}


/* ==========================================
   12. SUPPRIMER UN PRODUIT
   ========================================== */

function supprimerProduit(id) {

    const confirmation = confirm(
        "Voulez-vous vraiment supprimer ce produit ?"
    );


    if (!confirmation) {
        return;
    }


    const produits = chargerProduits();


    const nouveauxProduits = produits.filter(function (produit) {

        return String(produit.id) !== String(id);

    });


    if (!sauvegarderProduits(nouveauxProduits)) {
        return;
    }


    afficherMessage(
        "Produit supprimé avec succès."
    );


    afficherProduits();

}


/* ==========================================
   13. HISTORIQUE LOCAL DES MOUVEMENTS
   ========================================== */

function enregistrerMouvementLocal(

    produitId,
    type,
    quantite,
    ancienneQuantite,
    nouvelleQuantite,
    motif

) {

    const CLE_MOUVEMENTS = "quincaillerie_mouvements";

    let mouvements = [];


    try {

        mouvements = JSON.parse(
            localStorage.getItem(CLE_MOUVEMENTS) || "[]"
        );


        if (!Array.isArray(mouvements)) {
            mouvements = [];
        }

    } catch (erreur) {

        mouvements = [];

    }


    mouvements.push({

        id: Date.now() + Math.random(),

        produitId,
        type,
        quantite,
        ancienneQuantite,
        nouvelleQuantite,
        motif,

        date: new Date().toISOString()

    });


    try {

        localStorage.setItem(

            CLE_MOUVEMENTS,

            JSON.stringify(mouvements)

        );

    } catch (erreur) {

        console.error(
            "Erreur historique stock :",
            erreur
        );

    }

}


/* ==========================================
   14. RECHERCHE
   ========================================== */

if (recherche) {

    recherche.addEventListener(
        "input",
        afficherProduits
    );

}

const filtreActiviteProduits = document.getElementById("filterActivityProducts");
if (filtreActiviteProduits) {
    filtreActiviteProduits.addEventListener("change", afficherProduits);
}

const selectTriProduits = document.getElementById("sortProducts");
if (selectTriProduits) {
    selectTriProduits.addEventListener("change", afficherProduits);
}


/* ==========================================
   15. ANNULER UNE MODIFICATION
   ========================================== */

if (boutonAnnuler) {

    boutonAnnuler.addEventListener("click", function () {

        reinitialiserFormulaire();

    });

}


/* ==========================================
   16. INITIALISATION
   ========================================== */

afficherProduits();


/* EXPORT DES FONCTIONS POUR LES BOUTONS HTML */

window.modifierProduit = modifierProduit;
window.supprimerProduit = supprimerProduit;


console.log("Module Produits initialisé.");
