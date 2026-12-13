"use strict";

/* ==========================================
   EMIX MANAGER
   CHOIX DE LA LANGUE : Français / Kirundi
   - traduit les textes de la page et ceux affichés plus tard
   - traduit aussi les messages (alert / confirm)
   - le choix est mémorisé
   ========================================== */

(function () {

    var CLE = "emix_langue";
    var DICO = window.EMIX_RN || { mots: {}, jours: {}, mois: {} };
    var LANGUES = ["fr", "rn"];

    var langue = "fr";

    try {
        var enregistree = localStorage.getItem(CLE);
        langue = LANGUES.indexOf(enregistree) !== -1 ? enregistree : "fr";
    } catch (erreur) {
        langue = "fr";
    }

    /* ---------- DICTIONNAIRE (recherche sans tenir compte des majuscules) ---------- */

    var CARTE = {};

    Object.keys(DICO.mots).forEach(function (cle) {
        CARTE[cle.toLowerCase()] = DICO.mots[cle];
    });

    /* traductions propres à la page (même texte français, sens différent) */

    var NOM_PAGE = (location.pathname.split("/").pop() || "index.html")
        .replace(/\.html$/i, "").toLowerCase();

    var SURCHARGES = (DICO.pages || {})[NOM_PAGE] || {};

    Object.keys(SURCHARGES).forEach(function (cle) {
        CARTE[cle.toLowerCase()] = SURCHARGES[cle];
    });

    var EST_LETTRE = /[A-Za-zÀ-ÿ]/;

    function adapterCasse(original, traduction) {

        var lettres = original.replace(/[^A-Za-zÀ-ÿ]/g, "");

        if (lettres.length > 3 && original === original.toUpperCase()) {
            return traduction.toUpperCase();
        }

        var premiere = original.charAt(0);

        if (EST_LETTRE.test(premiere) && premiere === premiere.toLowerCase() &&
            premiere !== premiere.toUpperCase()) {
            return traduction.charAt(0).toLowerCase() + traduction.slice(1);
        }

        if (EST_LETTRE.test(premiere) && premiere === premiere.toUpperCase() &&
            premiere !== premiere.toLowerCase()) {
            return traduction.charAt(0).toUpperCase() + traduction.slice(1);
        }

        return traduction;

    }

    function chercher(texte) {

        var cle = texte.toLowerCase();

        if (Object.prototype.hasOwnProperty.call(CARTE, cle)) {
            return adapterCasse(texte, CARTE[cle]);
        }

        return null;

    }

    /* ---------- MODELES (textes avec des valeurs variables) ---------- */

    var JOURS_RE = Object.keys(DICO.jours).join("|");
    var MOIS_RE = Object.keys(DICO.mois).join("|");

    var DATE_LONGUE = new RegExp("^(?:(" + JOURS_RE + ") )?(\\d{1,2}|1er) (" + MOIS_RE + ") (\\d{4})$", "i");

    var MODELES = [
        [/^Veuillez renseigner : (.+)$/, function (m) { return "Raba wuzuze : " + traduire(m[1]); }],
        [/^Exemple : (.+)$/, function (m) { return "Akarorero : " + traduire(m[1]); }],
        [/^Ex\. (.+)$/, function (m) { return "Akarorero : " + traduire(m[1]); }],
        [/^(\d+) produit\(s\) nécessitent une vérification du stock\.$/, function (m) { return m[1] + " ibidandazwa bikeneye kugenzurwa mu bubiko."; }],
        [/^Expire dans (\d+) j$/, function (m) { return "Birata igihe mu misi " + m[1]; }],
        [/^Stock minimum : (.+)$/, function (m) { return "Ububiko buto : " + m[1]; }],
        [/^Stock : (.+)$/, function (m) { return "Ububiko : " + m[1]; }],
        [/^Stock insuffisant\. Disponible : (.+)$/, function (m) { return "Ibidandazwa ntibikwiye. Biriho : " + m[1]; }],
        [/^Stock insuffisant pour (.+)$/, function (m) { return "Ibidandazwa ntibikwiye kuri " + m[1]; }],
        [/^Produit périmé : (.+)\. La vente est impossible\.$/, function (m) { return "Ikidandazwa cataye igihe : " + m[1] + ". Urudandazwa ntirushoboka."; }],
        [/^Mouvement enregistré\. Nouveau stock : (.+)$/, function (m) { return "Ihinduka ryanditswe. Ibiri mu bubiko ubu : " + m[1]; }],
        [/^Péremption : (.+)$/, function (m) { return "Itariki yo kurengerwa : " + m[1]; }],
        [/^(\d+) ventes? enregistrée?s?$/, function (m) { return m[1] + " ivyagurishijwe vyanditswe"; }],
        [/^Version (.+)$/, function (m) { return "Verisiyo " + m[1]; }],
        [/^Confirmer la vente (\S+) \?$/, function (m) { return "Emeza urudandazwa " + m[1] + " ?"; }],
        [/^Total : (.+)$/, function (m) { return "Igiteranyo : " + m[1]; }],
        [/^Payé : (.+)$/, function (m) { return "Vyarishwe : " + m[1]; }],
        [/^Reste : (.+)$/, function (m) { return "Isigaye : " + m[1]; }],
        [/^Voulez-vous vraiment supprimer le client (.+) \?$/, function (m) { return "Urashaka vyanyavyo gukufuta umukiriya " + m[1] + " ?"; }],
        [/^Le tableau accepte (\d+) lignes maximum\.$/, function (m) { return "Imbonerahamwe yemera imirongo " + m[1] + " ntarengwa."; }],
        [/^Veuillez saisir la désignation de la ligne (.+)$/, function (m) { return "Raba wandike igisobanuro c'umurongo " + m[1]; }],
        [/^Complétez les quantités et le prix de la ligne (.+)$/, function (m) { return "Uzuza ingano n'igiciro c'umurongo " + m[1]; }],
        [/^Une proforma porte déjà le numéro (.+)\. La remplacer \?$/, function (m) { return "Proforma isanzwe ifise inomero " + m[1] + ". Urayisubirira ?"; }],
        [/^(EMIX MANAGER) - (.+)$/, function (m) { return m[1] + " - " + traduire(m[2]); }],
        [/^(.+) - (EMIX MANAGER|EMIX)$/, function (m) { return traduire(m[1]) + " - " + m[2]; }],
        [DATE_LONGUE, function (m) {

            var jour = m[1] ? (DICO.jours[m[1].toLowerCase()] || m[1]) + " " : "";
            var mois = DICO.mois[m[3].toLowerCase()] || m[3];

            return jour + m[2] + " " + mois + " " + m[4];

        }]
    ];

    /* ---------- TRADUCTION D'UN TEXTE ---------- */

    function traduireLigne(texte) {

        if (!texte || !/\S/.test(texte)) {
            return texte;
        }

        var debut = /^\s*/.exec(texte)[0];
        var fin = /\s*$/.exec(texte)[0];
        var corps = texte.trim().replace(/\s+/g, " ");

        if (!EST_LETTRE.test(corps)) {
            return texte;
        }

        var resultat = chercher(corps);

        /* modèles à valeurs variables */

        if (resultat === null) {

            for (var i = 0; i < MODELES.length; i++) {

                var m = MODELES[i][0].exec(corps);

                if (m) {
                    resultat = MODELES[i][1](m);
                    break;
                }

            }

        }

        /* sans décorations : "← Retour", "Nom *", "Total :" */

        if (resultat === null) {

            var morceaux = /^([^A-Za-zÀ-ÿ0-9«]*)(.*?)((?:\s*[*:.…!?]+)*)$/.exec(corps);

            if (morceaux && morceaux[2]) {

                var coeur = chercher(morceaux[2]);

                if (coeur === null) {

                    for (var j = 0; j < MODELES.length; j++) {

                        var n = MODELES[j][0].exec(morceaux[2]);

                        if (n) {
                            coeur = MODELES[j][1](n);
                            break;
                        }

                    }

                }

                if (coeur !== null) {
                    resultat = morceaux[1] + coeur + morceaux[3];
                }

            }

        }

        return resultat === null ? texte : debut + resultat + fin;

    }

    function traduire(texte) {

        if (typeof texte !== "string") {
            return texte;
        }

        /* les messages à plusieurs lignes sont traduits ligne par ligne */

        var entier = traduireLigne(texte);

        if (entier === texte && texte.indexOf("\n") !== -1) {
            return texte.split("\n").map(traduireLigne).join("\n");
        }

        return entier;

    }

    /* ---------- APPLICATION SUR LA PAGE ---------- */

    var noeuds = new Set();
    var elements = new Set();
    var ATTRIBUTS = ["placeholder", "title", "aria-label", "alt"];
    var IGNORES = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1 };

    function ignorer(element) {

        return !element ||
            IGNORES[element.nodeName] === 1 ||
            (element.closest && element.closest("[data-no-i18n]") !== null);

    }

    function traiterTexte(noeud) {

        if (!noeud || ignorer(noeud.parentNode)) {
            return;
        }

        var fiche = noeud.__emix;

        if (langue !== "rn") {
            return;
        }

        if (fiche && fiche.derniere === noeud.nodeValue) {
            return;
        }

        var original = noeud.nodeValue;
        var traduit = traduire(original);

        if (traduit !== original) {

            noeud.nodeValue = traduit;
            noeud.__emix = { original: original, derniere: traduit };
            noeuds.add(noeud);

        } else {

            delete noeud.__emix;

        }

    }

    function traiterAttributs(element) {

        if (langue !== "rn" || element.nodeType !== 1 ||
            element.nodeName === "SCRIPT" || element.nodeName === "STYLE" ||
            element.closest("[data-no-i18n]") !== null) {
            return;
        }

        ATTRIBUTS.forEach(function (nom) {

            if (!element.hasAttribute(nom)) {
                return;
            }

            var valeur = element.getAttribute(nom);
            var fiches = element.__emixAttr || (element.__emixAttr = {});

            if (fiches[nom] && fiches[nom].derniere === valeur) {
                return;
            }

            var traduit = traduire(valeur);

            if (traduit !== valeur) {

                element.setAttribute(nom, traduit);
                fiches[nom] = { original: valeur, derniere: traduit };
                elements.add(element);

            } else {

                delete fiches[nom];

            }

        });

    }

    function parcourir(racine) {

        if (!racine) {
            return;
        }

        if (racine.nodeType === 3) {
            traiterTexte(racine);
            return;
        }

        if (racine.nodeType !== 1) {
            return;
        }

        traiterAttributs(racine);

        if (ignorer(racine)) {
            return;
        }

        var marcheur = document.createTreeWalker(racine, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null);
        var courant = marcheur.nextNode();

        while (courant) {

            if (courant.nodeType === 3) {
                traiterTexte(courant);
            } else {
                traiterAttributs(courant);
            }

            courant = marcheur.nextNode();

        }

    }

    function restaurer() {

        noeuds.forEach(function (noeud) {

            var fiche = noeud.__emix;

            if (fiche && noeud.nodeValue === fiche.derniere) {
                noeud.nodeValue = fiche.original;
            }

            delete noeud.__emix;

        });

        noeuds.clear();

        elements.forEach(function (element) {

            var fiches = element.__emixAttr || {};

            Object.keys(fiches).forEach(function (nom) {

                if (element.getAttribute(nom) === fiches[nom].derniere) {
                    element.setAttribute(nom, fiches[nom].original);
                }

            });

            delete element.__emixAttr;

        });

        elements.clear();

    }

    /* ---------- TITRE DE LA PAGE ---------- */

    var titreFrancais = null;

    function appliquerTitre() {

        if (titreFrancais === null) {
            titreFrancais = document.title;
        }

        document.title = langue === "rn" ? traduire(titreFrancais) : titreFrancais;

    }

    /* ---------- SURVEILLANCE DES CHANGEMENTS DE LA PAGE ---------- */

    var observateur = null;

    function demarrerObservation() {

        if (observateur || !document.body) {
            return;
        }

        observateur = new MutationObserver(function (changements) {

            if (langue !== "rn") {
                return;
            }

            changements.forEach(function (changement) {

                if (changement.type === "characterData") {
                    traiterTexte(changement.target);
                } else if (changement.type === "attributes") {
                    traiterAttributs(changement.target);
                } else {
                    Array.prototype.forEach.call(changement.addedNodes, parcourir);
                }

            });

        });

        observateur.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ATTRIBUTS
        });

    }

    /* ---------- BOUTON DE CHOIX DE LA LANGUE ---------- */

    var bouton = null;

    function mettreAJourBouton() {

        if (!bouton) {
            return;
        }

        var versKirundi = langue === "fr";
        var libelle = versKirundi ? "Kirundi" : "Igifaransa";
        var court = versKirundi ? "RN" : "FR";

        bouton.setAttribute("aria-label", versKirundi ? "Passer en Kirundi" : "Hitamwo Igifaransa");
        bouton.setAttribute("title", versKirundi ? "Passer en Kirundi" : "Hitamwo Igifaransa");

        if (bouton.getAttribute("data-forme") === "rond") {
            bouton.querySelector("span").textContent = court;
        } else {
            bouton.querySelector("span").textContent = libelle;
        }

    }

    function creerBouton() {

        if (bouton || !document.body) {
            return;
        }

        var barre = document.querySelector(".appbar-actions");

        bouton = document.createElement("button");
        bouton.type = "button";
        bouton.id = "emixLangue";
        bouton.setAttribute("data-no-i18n", "");
        bouton.innerHTML =
            '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/>' +
            '<path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>' +
            "<span></span>";

        if (barre) {

            bouton.className = "round-button emix-langue-rond";
            bouton.setAttribute("data-forme", "rond");
            barre.insertBefore(bouton, barre.firstChild);

        } else {

            bouton.className = "emix-langue";
            bouton.setAttribute("data-forme", "pilule");
            document.body.appendChild(bouton);

        }

        var style = document.createElement("style");

        style.textContent =
            ".emix-langue{position:fixed;right:14px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9000;" +
            "display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:0 18px 0 14px;border-radius:24px;" +
            "border:2px solid #0a4fc4;background:#fff;color:#0a2a66;font:700 15px/1 'Segoe UI',system-ui,Arial,sans-serif;" +
            "cursor:pointer;box-shadow:0 6px 18px rgba(6,26,64,.28)}" +
            ".emix-langue:hover{background:#eef4fb}" +
            ".emix-langue svg,.emix-langue-rond svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;" +
            "stroke-linecap:round;stroke-linejoin:round}" +
            ".emix-langue-rond{width:auto!important;min-width:42px;padding:0 12px!important;gap:6px;display:inline-flex;" +
            "align-items:center;font:800 12px/1 'Segoe UI',system-ui,Arial,sans-serif}" +
            ".emix-langue-rond svg{width:18px;height:18px}" +
            ".choix-langue{display:flex;gap:12px;flex-wrap:wrap;margin-top:14px}" +
            ".choix-langue button.btn-secondary{flex:1 1 160px;min-height:52px;padding:0 18px;border-radius:14px;" +
            "border:2px solid #d5dce5;background:#fff;color:#063b70;font:700 16px/1 'Segoe UI',system-ui,Arial,sans-serif;cursor:pointer;box-shadow:none}" +
            ".choix-langue button.btn-secondary.actif{background:#0b5bd3;border-color:#0b5bd3;color:#fff}" +
            "@media print{.emix-langue,.emix-langue-rond{display:none!important}}";

        document.head.appendChild(style);

        bouton.addEventListener("click", function () {
            changerLangue(langue === "fr" ? "rn" : "fr");
        });

        mettreAJourBouton();

    }

    /* ---------- CHOIX DE LA LANGUE DANS LES PAGES (boutons data-choix-langue) ---------- */

    function mettreAJourSelecteurs() {

        var boutons = document.querySelectorAll("[data-choix-langue]");

        Array.prototype.forEach.call(boutons, function (b) {

            var cible = b.getAttribute("data-choix-langue");
            var actif = cible === langue;

            b.classList.toggle("actif", actif);
            b.setAttribute("aria-pressed", actif ? "true" : "false");

            b.textContent = cible === "fr"
                ? (langue === "rn" ? "Igifaransa" : "Français")
                : (langue === "rn" ? "Ikirundi" : "Kirundi");

            if (!b.__emixLie) {

                b.__emixLie = true;

                b.addEventListener("click", function () {
                    changerLangue(cible);
                });

            }

        });

    }

    /* ---------- CHANGEMENT DE LANGUE ---------- */

    function changerLangue(nouvelle) {

        if (LANGUES.indexOf(nouvelle) === -1) {
            return;
        }

        langue = nouvelle;

        try {
            localStorage.setItem(CLE, langue);
        } catch (erreur) {
            console.error("EMIX MANAGER - Langue non mémorisée :", erreur);
        }

        document.documentElement.setAttribute("lang", langue);

        restaurer();

        if (langue === "rn") {
            parcourir(document.body);
        }

        appliquerTitre();
        mettreAJourBouton();
        mettreAJourSelecteurs();

        document.dispatchEvent(new CustomEvent("emix:langue", { detail: { langue: langue } }));

    }

    /* ---------- MESSAGES (alert, confirm, prompt) ---------- */

    ["alert", "confirm", "prompt"].forEach(function (nom) {

        var origine = window[nom];

        if (typeof origine !== "function") {
            return;
        }

        window[nom] = function (message) {

            var arguments2 = Array.prototype.slice.call(arguments);

            if (langue === "rn" && arguments2.length > 0) {
                arguments2[0] = traduire(String(arguments2[0]));
            }

            return origine.apply(window, arguments2);

        };

    });

    /* ---------- DEMARRAGE ---------- */

    function demarrer() {

        document.documentElement.setAttribute("lang", langue);

        creerBouton();
        mettreAJourSelecteurs();
        demarrerObservation();

        if (langue === "rn") {
            parcourir(document.body);
        }

        appliquerTitre();

    }


    /* ---------- DATES EN KIRUNDI : FORMATAGE REEL DANS TOUS LES MODULES ---------- */
    var JOURS_KIRUNDI = ["Kuwamungu", "Kuwambere", "Kuwakabiri", "Kuwagatatu", "Kuwakane", "Kuwagatanu", "Kuwagatandatu"];
    var MOIS_KIRUNDI = ["Nzero", "Ruhuhuma", "Ntwarante", "Ndamukiza", "Rusama", "Ruhenshi", "Mukakaro", "Myandagaro", "Nyakanga", "Gitugutu", "Munyonyo", "Kigarama"];

    function dateKirundi(date, options, avecHeure) {
        if (!(date instanceof Date) || isNaN(date.getTime())) return "";
        options = options || {};
        var resultat = "";
        if (options.weekday === "long" || options.weekday === "short" || options.weekday === "narrow") {
            resultat += JOURS_KIRUNDI[date.getDay()] + " ";
        }
        resultat += date.getDate() + " " + MOIS_KIRUNDI[date.getMonth()] + " " + date.getFullYear();

        var heureDemandee = avecHeure && (
            !Object.keys(options).length || options.hour || options.minute || options.second ||
            options.timeStyle
        );
        if (heureDemandee) {
            var heure = String(date.getHours()).padStart(2, "0");
            var minute = String(date.getMinutes()).padStart(2, "0");
            resultat += " " + heure + ":" + minute;
            if (!Object.keys(options).length || options.second || options.timeStyle === "long" || options.timeStyle === "full") {
                resultat += ":" + String(date.getSeconds()).padStart(2, "0");
            }
        }
        return resultat;
    }

    var dateLocaleOriginal = Date.prototype.toLocaleDateString;
    var dateHeureOriginal = Date.prototype.toLocaleString;

    Date.prototype.toLocaleDateString = function(locales, options) {
        var locale = Array.isArray(locales) ? locales[0] : locales;
        if (langue === "rn" && (!locale || locale === "fr" || locale === "fr-FR")) {
            return dateKirundi(this, options, false);
        }
        return dateLocaleOriginal.call(this, locales, options);
    };

    Date.prototype.toLocaleString = function(locales, options) {
        var locale = Array.isArray(locales) ? locales[0] : locales;
        if (langue === "rn" && (!locale || locale === "fr" || locale === "fr-FR")) {
            return dateKirundi(this, options, true);
        }
        return dateHeureOriginal.call(this, locales, options);
    };

    window.EmixLangue = {
        obtenir: function () { return langue; },
        definir: changerLangue,
        traduire: function (texte) { return langue === "rn" ? traduire(texte) : texte; }
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", demarrer);
    } else {
        demarrer();
    }

})();
