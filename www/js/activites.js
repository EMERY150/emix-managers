"use strict";

/* ==========================================
   EMIX MANAGER
   TYPES D'ACTIVITE : pharmacie, boutique,
   quincaillerie, restaurant
   Adapte le formulaire des produits :
   catégories, unités, champs spécifiques,
   libellés et alertes de péremption.
   ========================================== */

(function () {

    var CLE_TYPE = "emix_type_activite";
    var TYPE_PAR_DEFAUT = "quincaillerie";

    var ACTIVITES = {

        quincaillerie: {
            prefixe: "FER",
            libelle: "Quincaillerie",
            icone: "🔧",
            aide: "Matériaux, outillage, plomberie, électricité.",
            labels: {
                code: "Code du produit (automatique)",
                nom: "Nom du produit *",
                prixAchat: "Prix d'achat (FBu) *",
                quantite: "Quantité initiale *"
            },
            exemples: {
                code: "Exemple : FER001",
                nom: "Exemple : Ciment",
                categorie: "Exemple : Matériaux",
                prixAchat: "Exemple : 25000",
                prixVente: "Exemple : 30000",
                quantite: "Exemple : 50"
            },
            categories: [
                "Matériaux de construction", "Outillage", "Plomberie",
                "Électricité", "Peinture", "Fer et métaux", "Visserie", "Sécurité"
            ],
            unites: ["pièce", "sac", "kg", "mètre", "litre", "boîte", "paquet"],
            seuil: 5,
            alerteJours: 0,
            champs: [
                { id: "marque", label: "Marque / fournisseur", type: "text", exemple: "Exemple : Hima Cement" },
                { id: "dimension", label: "Dimension / spécification", type: "text", exemple: "Exemple : Ø 12 mm, 50 kg" }
            ]
        },

        pharmacie: {
            prefixe: "MED",
            libelle: "Pharmacie",
            icone: "💊",
            aide: "Médicaments, soins et matériel médical, avec suivi des dates de péremption.",
            labels: {
                code: "Code du médicament (automatique)",
                nom: "Nom du médicament ou du produit *",
                prixAchat: "Prix d'achat (FBu) *",
                quantite: "Quantité initiale *"
            },
            exemples: {
                code: "Exemple : MED001",
                nom: "Exemple : Paracétamol 500 mg",
                categorie: "Exemple : Antalgiques",
                prixAchat: "Exemple : 1500",
                prixVente: "Exemple : 2000",
                quantite: "Exemple : 100"
            },
            categories: [
                "Antalgiques", "Antibiotiques", "Antipaludiques", "Anti-inflammatoires",
                "Vitamines et compléments", "Antiseptiques et pansements", "Hygiène et soins",
                "Matériel médical", "Médicaments pour enfants"
            ],
            unites: ["boîte", "plaquette", "comprimé", "flacon", "tube", "ampoule", "sachet", "pièce"],
            seuil: 10,
            alerteJours: 90,
            champs: [
                { id: "dci", label: "Nom générique (DCI)", type: "text", exemple: "Exemple : Paracétamol" },
                {
                    id: "forme", label: "Forme", type: "select",
                    options: ["", "Comprimé", "Gélule", "Sirop", "Injectable", "Pommade / crème", "Gouttes", "Suppositoire", "Autre"]
                },
                { id: "dosage", label: "Dosage", type: "text", exemple: "Exemple : 500 mg" },
                { id: "lot", label: "Numéro de lot", type: "text", exemple: "Exemple : LOT2412A" },
                { id: "peremption", label: "Date de péremption *", type: "date", requis: true },
                {
                    id: "ordonnance", label: "Vente sur ordonnance", type: "select",
                    options: ["Non", "Oui"]
                }
            ]
        },

        boutique: {
            prefixe: "BOU",
            libelle: "Boutique",
            icone: "🛍️",
            aide: "Vêtements, chaussures, alimentation, cosmétiques et accessoires.",
            labels: {
                code: "Code de l'article (automatique)",
                nom: "Nom de l'article *",
                prixAchat: "Prix d'achat (FBu) *",
                quantite: "Quantité initiale *"
            },
            exemples: {
                code: "Exemple : BOU001",
                nom: "Exemple : Chemise homme",
                categorie: "Exemple : Vêtements",
                prixAchat: "Exemple : 12000",
                prixVente: "Exemple : 18000",
                quantite: "Exemple : 20"
            },
            categories: [
                "Vêtements", "Chaussures", "Alimentation", "Boissons", "Cosmétiques",
                "Électronique", "Papeterie", "Accessoires", "Maison"
            ],
            unites: ["pièce", "paquet", "boîte", "carton", "kg", "litre"],
            seuil: 5,
            alerteJours: 30,
            champs: [
                { id: "marque", label: "Marque", type: "text", exemple: "Exemple : Nike" },
                { id: "taille", label: "Taille / pointure", type: "text", exemple: "Exemple : M, 42" },
                { id: "couleur", label: "Couleur", type: "text", exemple: "Exemple : Bleu" },
                { id: "peremption", label: "Date limite (produits alimentaires)", type: "date" }
            ]
        },

        restaurant: {
            prefixe: "PLA",
            libelle: "Restaurant",
            icone: "🍽️",
            aide: "Plats, boissons, desserts et ingrédients. La quantité correspond aux portions disponibles.",
            labels: {
                code: "Code du plat / article (automatique)",
                nom: "Plat, boisson ou ingrédient *",
                prixAchat: "Coût de revient (FBu) *",
                quantite: "Quantité disponible (portions, bouteilles, kg) *"
            },
            exemples: {
                code: "Exemple : PLA001",
                nom: "Exemple : Brochettes de chèvre",
                categorie: "Exemple : Plats",
                prixAchat: "Exemple : 3000",
                prixVente: "Exemple : 6000",
                quantite: "Exemple : 30"
            },
            categories: [
                "Entrées", "Plats principaux", "Grillades", "Boissons chaudes", "Boissons fraîches",
                "Bières et alcools", "Desserts", "Ingrédients et matières premières"
            ],
            unites: ["portion", "plat", "bouteille", "verre", "tasse", "kg", "litre", "pièce"],
            seuil: 5,
            alerteJours: 3,
            champs: [
                {
                    id: "typeArticle", label: "Type d'article", type: "select",
                    options: ["Plat", "Boisson", "Dessert", "Entrée (début de repas)", "Ingrédient / matière première"]
                },
                { id: "description", label: "Description / composition", type: "text", exemple: "Exemple : Servi avec frites et salade" },
                { id: "peremption", label: "Date limite de consommation", type: "date" }
            ]
        },
        bar: {
            prefixe: "BAR",
            libelle: "Bar / Cabaret",
            icone: "🍺",
            aide: "Bières, vins, spiritueux, cocktails et boissons. La quantité correspond aux bouteilles, canettes ou verres en stock.",
            labels: {
                code: "Code de la boisson (automatique)",
                nom: "Nom de la boisson ou de l'article *",
                prixAchat: "Prix d'achat (FBu) *",
                quantite: "Quantité en stock (bouteilles, canettes, verres) *"
            },
            exemples: {
                code: "Généré automatiquement",
                nom: "Exemple : Primus 72 cl",
                categorie: "Exemple : Bières",
                prixAchat: "Exemple : 2000",
                prixVente: "Exemple : 3000",
                quantite: "Exemple : 48"
            },
            categories: [
                "Bières", "Vins", "Whisky et spiritueux", "Liqueurs", "Cocktails",
                "Boissons gazeuses", "Jus et eaux", "Boissons énergisantes",
                "Snacks et grillades", "Cigarettes et divers"
            ],
            unites: ["bouteille", "canette", "verre", "shot", "cocktail", "casier", "carton", "pièce", "portion"],
            seuil: 12,
            alerteJours: 30,
            champs: [
                {
                    id: "typeArticle", label: "Type de boisson", type: "select",
                    options: ["Bière", "Vin", "Whisky / spiritueux", "Liqueur", "Cocktail", "Boisson gazeuse", "Jus / eau", "Boisson énergisante", "Snack / nourriture", "Autre"]
                },
                { id: "marque", label: "Marque", type: "text", exemple: "Exemple : Brarudi" },
                { id: "contenance", label: "Contenance", type: "text", exemple: "Exemple : 72 cl" },
                { id: "degre", label: "Degré d'alcool (%)", type: "text", exemple: "Exemple : 5" },
                { id: "peremption", label: "Date limite de consommation", type: "date" }
            ]
        }
    };

    var ORDRE = ["pharmacie", "boutique", "quincaillerie", "restaurant", "bar"];

    /* ---------- ETAT ---------- */

    function lireTypeEnregistre() {

        try {
            var type = localStorage.getItem(CLE_TYPE);
            return ACTIVITES[type] ? type : TYPE_PAR_DEFAUT;
        } catch (erreur) {
            return TYPE_PAR_DEFAUT;
        }

    }

    var typeCourant = lireTypeEnregistre();

    function courante() {
        return typeCourant;
    }

    function config(type) {
        return ACTIVITES[type] || ACTIVITES[TYPE_PAR_DEFAUT];
    }

    function libelleType(type) {
        return config(type).libelle;
    }

    /* ---------- OUTILS ---------- */

    function el(id) {
        return document.getElementById(id);
    }

    function creer(balise, classe, texte) {

        var element = document.createElement(balise);

        if (classe) {
            element.className = classe;
        }

        if (texte !== undefined) {
            element.textContent = texte;
        }

        return element;

    }

    function jourLocal(valeur) {

        var morceaux = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(valeur || ""));

        if (!morceaux) {
            return null;
        }

        return new Date(Number(morceaux[1]), Number(morceaux[2]) - 1, Number(morceaux[3]));

    }

    function formaterDate(valeur) {

        var date = jourLocal(valeur);

        return date ? date.toLocaleDateString("fr-FR") : "";

    }


    /* ---------- CODE PRODUIT AUTOMATIQUE ---------- */

    function lireProduits() {

        try {

            var donnees = JSON.parse(localStorage.getItem("quincaillerie_produits") || "[]");

            return Array.isArray(donnees) ? donnees : [];

        } catch (erreur) {

            return [];

        }

    }

    function genererCode(type) {

        var prefixe = config(type || typeCourant).prefixe;
        var motif = new RegExp("^" + prefixe + "(\\d+)$", "i");
        var maximum = 0;

        lireProduits().forEach(function (produit) {

            var resultat = motif.exec(String(produit.code || "").trim());

            if (resultat) {
                maximum = Math.max(maximum, parseInt(resultat[1], 10));
            }

        });

        return prefixe + String(maximum + 1).padStart(3, "0");

    }

    function remplirCode() {

        var champ = el("code");

        if (champ && !el("productId").value) {
            champ.value = genererCode();
        }

    }

    /* ---------- CHAMPS SPECIFIQUES ---------- */

    function conteneurChamps() {
        return el("champsActivite");
    }

    function lireChamps() {

        var attributs = {};
        var conteneur = conteneurChamps();

        if (!conteneur) {
            return attributs;
        }

        config(typeCourant).champs.forEach(function (champ) {

            var saisie = el("attr_" + champ.id);

            if (saisie && String(saisie.value).trim() !== "") {
                attributs[champ.id] = String(saisie.value).trim();
            }

        });

        return attributs;

    }

    function construireChamps(valeurs) {

        var conteneur = conteneurChamps();

        if (!conteneur) {
            return;
        }

        valeurs = valeurs || {};

        while (conteneur.firstChild) {
            conteneur.removeChild(conteneur.firstChild);
        }

        config(typeCourant).champs.forEach(function (champ) {

            var bloc = creer("div", "product-field");
            var etiquette = creer("label", "", champ.label);
            var saisie;

            etiquette.setAttribute("for", "attr_" + champ.id);

            if (champ.type === "select") {

                saisie = document.createElement("select");

                champ.options.forEach(function (option) {

                    var o = document.createElement("option");

                    o.value = option;
                    o.textContent = option === "" ? "Non précisé" : option;
                    saisie.appendChild(o);

                });

            } else {

                saisie = document.createElement("input");
                saisie.type = champ.type;

                if (champ.exemple) {
                    saisie.placeholder = champ.exemple;
                }

            }

            saisie.id = "attr_" + champ.id;

            if (valeurs[champ.id] !== undefined) {
                saisie.value = valeurs[champ.id];
            }

            bloc.appendChild(etiquette);
            bloc.appendChild(saisie);
            conteneur.appendChild(bloc);

        });

    }

    /* ---------- LIBELLES, CATEGORIES, UNITES ---------- */

    function definirUnite(valeur) {

        var select = el("unite");

        if (!select) {
            return;
        }

        var texte = String(valeur || "");

        if (texte === "") {
            select.selectedIndex = 0;
            return;
        }

        var existe = Array.prototype.some.call(select.options, function (option) {
            return option.value === texte;
        });

        if (!existe) {

            var option = document.createElement("option");

            option.value = texte;
            option.textContent = texte.charAt(0).toUpperCase() + texte.slice(1);
            select.appendChild(option);

        }

        select.value = texte;

    }

    function appliquerLibelles(reinitialiserUnite) {

        var cfg = config(typeCourant);

        var etiquettes = {
            code: "code",
            nom: "nom",
            prixAchat: "prixAchat",
            quantite: "quantite"
        };

        Object.keys(etiquettes).forEach(function (cle) {

            var etiquette = document.querySelector('label[for="' + etiquettes[cle] + '"]');

            if (etiquette) {
                etiquette.textContent = cfg.labels[cle];
            }

        });

        ["nom", "categorie", "prixAchat", "prixVente", "quantite"].forEach(function (id) {

            var champ = el(id);

            if (champ && cfg.exemples[id]) {
                champ.placeholder = cfg.exemples[id];
            }

        });

        /* CATEGORIES SUGGEREES */

        var liste = el("listeCategories");

        if (liste) {

            while (liste.firstChild) {
                liste.removeChild(liste.firstChild);
            }

            cfg.categories.forEach(function (categorie) {

                var option = document.createElement("option");

                option.value = categorie;
                liste.appendChild(option);

            });

        }

        /* UNITES */

        var select = el("unite");

        if (select) {

            var actuelle = select.value;

            while (select.firstChild) {
                select.removeChild(select.firstChild);
            }

            cfg.unites.forEach(function (unite) {

                var option = document.createElement("option");

                option.value = unite;
                option.textContent = unite.charAt(0).toUpperCase() + unite.slice(1);
                select.appendChild(option);

            });

            definirUnite(
                !reinitialiserUnite && cfg.unites.indexOf(actuelle) !== -1
                    ? actuelle
                    : cfg.unites[0]
            );

        }

        var aide = el("activiteAide");

        if (aide) {
            aide.textContent = cfg.aide;
        }

    }

    function marquerChoix() {

        var boutons = document.querySelectorAll("#activiteChoix .activity-chip");

        Array.prototype.forEach.call(boutons, function (bouton) {

            var actif = bouton.getAttribute("data-type") === typeCourant;

            bouton.classList.toggle("active", actif);
            bouton.setAttribute("aria-pressed", actif ? "true" : "false");

        });

    }

    /* ---------- CHANGEMENT DE TYPE ---------- */

    function definir(type, options) {

        if (!ACTIVITES[type]) {
            return;
        }

        options = options || {};

        var valeursActuelles = lireChamps();
        var changement = type !== typeCourant;

        typeCourant = type;

        if (!options.sansMemoriser) {

            try {
                localStorage.setItem(CLE_TYPE, type);
            } catch (erreur) {
                console.error("EMIX MANAGER - Type d'activité non mémorisé :", erreur);
            }

        }

        appliquerLibelles(changement);
        construireChamps(valeursActuelles);
        marquerChoix();
        remplirCode();

        var seuil = el("stockMinimum");

        if (seuil && changement && !el("productId").value) {
            seuil.value = config(type).seuil;
        }

        document.dispatchEvent(new CustomEvent("emix:activite", { detail: { type: type } }));

    }

    /* ---------- INTERFACE DE CHOIX ---------- */

    function construireChoix() {

        var zone = el("activiteChoix");

        if (!zone) {
            return;
        }

        ORDRE.forEach(function (type) {

            var cfg = config(type);
            var bouton = creer("button", "btn-secondary activity-chip");

            bouton.type = "button";
            bouton.setAttribute("data-type", type);

            bouton.appendChild(creer("span", "activity-icon", cfg.icone));
            bouton.appendChild(creer("span", "activity-name", cfg.libelle));

            bouton.addEventListener("click", function () {
                definir(type);
            });

            zone.appendChild(bouton);

        });

    }

    /* ---------- CHARGER / VIDER (utilisés par produits.js) ---------- */

    function charger(produit) {

        var type = produit && ACTIVITES[produit.typeActivite]
            ? produit.typeActivite
            : typeCourant;

        typeCourant = type;

        try {
            localStorage.setItem(CLE_TYPE, type);
        } catch (erreur) {
            /* sans conséquence */
        }

        appliquerLibelles();
        construireChamps((produit && produit.attributs) || {});
        marquerChoix();

    }

    function vider() {

        appliquerLibelles(true);
        construireChamps({});
        remplirCode();

        var seuil = el("stockMinimum");

        if (seuil) {
            seuil.value = config(typeCourant).seuil;
        }

    }

    function valider() {

        var champs = config(typeCourant).champs;

        for (var i = 0; i < champs.length; i++) {

            var champ = champs[i];
            var saisie = el("attr_" + champ.id);

            if (champ.requis && saisie && String(saisie.value).trim() === "") {
                return "Veuillez renseigner : " + champ.label.replace(" *", "") + ".";
            }

        }

        return "";

    }

    /* ---------- AFFICHAGE DANS LA LISTE ---------- */

    function resume(produit) {

        var attributs = (produit && produit.attributs) || {};
        var cfg = config(produit && produit.typeActivite ? produit.typeActivite : typeCourant);
        var morceaux = [];

        cfg.champs.forEach(function (champ) {

            var valeur = attributs[champ.id];

            if (!valeur || champ.id === "peremption") {
                return;
            }

            if (champ.id === "ordonnance") {
                if (valeur === "Oui") {
                    morceaux.push("Sur ordonnance");
                }
                return;
            }

            morceaux.push(valeur);

        });

        if (attributs.peremption) {
            morceaux.push("Péremption : " + formaterDate(attributs.peremption));
        }

        return morceaux.join(" • ");

    }

    function statutPeremption(produit) {

        var attributs = (produit && produit.attributs) || {};
        var date = jourLocal(attributs.peremption);

        if (!date) {
            return null;
        }

        var aujourdhui = new Date();
        var debut = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), aujourdhui.getDate());
        var jours = Math.round((date.getTime() - debut.getTime()) / 86400000);

        if (jours < 0) {
            return { niveau: "perime", texte: "Périmé" };
        }

        var cfg = config(produit.typeActivite || typeCourant);

        if (cfg.alerteJours > 0 && jours <= cfg.alerteJours) {
            return {
                niveau: "bientot",
                texte: jours === 0 ? "Expire aujourd'hui" : "Expire dans " + jours + " j"
            };
        }

        return null;

    }

    /* ---------- DEMARRAGE ---------- */

    function demarrer() {

        construireChoix();
        appliquerLibelles(true);
        construireChamps({});
        marquerChoix();
        remplirCode();

        var seuil = el("stockMinimum");

        if (seuil && !el("productId").value) {
            seuil.value = config(typeCourant).seuil;
        }

    }

    window.EmixActivites = {
        courante: courante,
        definir: definir,
        charger: charger,
        vider: vider,
        valider: valider,
        lireChamps: lireChamps,
        definirUnite: definirUnite,
        resume: resume,
        statutPeremption: statutPeremption,
        libelleType: libelleType,
        genererCode: genererCode
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", demarrer);
    } else {
        demarrer();
    }

})();
