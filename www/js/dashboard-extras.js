"use strict";

/* ============================================
   EMIX MANAGER - TABLEAU DE BORD
   Graphique des 7 derniers jours, dernières ventes,
   produits à réapprovisionner, pastille d'alertes.
   Lecture seule des données (aucune modification).
   ============================================ */

(function () {

    var CLE_PRODUITS = "quincaillerie_produits";
    var CLE_VENTES = "quincaillerie_ventes";
    var SVG_NS = "http://www.w3.org/2000/svg";

    /* ---------- OUTILS ---------- */

    function lire(cle) {

        try {

            var contenu = localStorage.getItem(cle);

            if (!contenu) {
                return [];
            }

            var donnees = JSON.parse(contenu);

            return Array.isArray(donnees) ? donnees : [];

        } catch (erreur) {

            console.error("EMIX MANAGER - Erreur de lecture :", cle, erreur);

            return [];

        }

    }

    function nombre(valeur) {

        var resultat = Number(valeur);

        return Number.isFinite(resultat) ? resultat : 0;

    }

    function montant(valeur) {

        return nombre(valeur).toLocaleString("fr-FR") + " FBu";

    }

    function cleJour(date) {

        var mois = String(date.getMonth() + 1).padStart(2, "0");
        var jour = String(date.getDate()).padStart(2, "0");

        return date.getFullYear() + "-" + mois + "-" + jour;

    }

    function dateVente(vente) {

        var date = new Date(vente && vente.date);

        return isNaN(date.getTime()) ? null : date;

    }

    function vider(element) {

        while (element.firstChild) {
            element.removeChild(element.firstChild);
        }

    }

    function creer(nomBalise, classe, texte) {

        var element = document.createElement(nomBalise);

        if (classe) {
            element.className = classe;
        }

        if (texte !== undefined) {
            element.textContent = texte;
        }

        return element;

    }

    function abreger(valeur) {

        if (valeur >= 1000000) {
            return (Math.round(valeur / 100000) / 10).toLocaleString("fr-FR") + " M";
        }

        if (valeur >= 1000) {
            return (Math.round(valeur / 100) / 10).toLocaleString("fr-FR") + " k";
        }

        return String(Math.round(valeur));

    }

    function ligneVide(liste, message) {

        var li = creer("li");

        li.appendChild(creer("p", "empty", message));

        liste.appendChild(li);

    }

    /* ---------- GRAPHIQUE DES 7 DERNIERS JOURS ---------- */

    function dessinerGraphique(ventes) {

        var conteneur = document.getElementById("chartVentes");

        if (!conteneur) {
            return;
        }

        vider(conteneur);

        var jours = [];
        var index = {};
        var aujourdhui = new Date();

        for (var i = 6; i >= 0; i--) {

            var date = new Date(
                aujourdhui.getFullYear(),
                aujourdhui.getMonth(),
                aujourdhui.getDate() - i
            );

            var entree = { cle: cleJour(date), date: date, total: 0 };

            jours.push(entree);
            index[entree.cle] = entree;

        }

        ventes.forEach(function (vente) {

            var date = dateVente(vente);

            if (!date) {
                return;
            }

            var entree = index[cleJour(date)];

            if (entree) {
                entree.total += nombre(vente.montantTotal);
            }

        });

        var maximum = jours.reduce(function (m, j) {
            return Math.max(m, j.total);
        }, 0);

        if (maximum === 0) {
            conteneur.appendChild(
                creer("p", "empty", "Aucune vente enregistrée sur les 7 derniers jours.")
            );
            return;
        }

        var largeur = Math.max(300, Math.min(760, conteneur.clientWidth || 600));
        var hauteur = 230;
        var margeHaut = 26;
        var margeBas = 44;
        var zone = hauteur - margeHaut - margeBas;
        var pas = largeur / jours.length;
        var largeurBarre = Math.min(52, pas * 0.6);

        var svg = document.createElementNS(SVG_NS, "svg");

        svg.setAttribute("viewBox", "0 0 " + largeur + " " + hauteur);
        svg.setAttribute("class", "chart");
        svg.setAttribute("role", "img");
        svg.setAttribute(
            "aria-label",
            "Histogramme du montant des ventes sur les 7 derniers jours"
        );

        /* LIGNE DE BASE */

        var base = document.createElementNS(SVG_NS, "line");

        base.setAttribute("x1", 0);
        base.setAttribute("x2", largeur);
        base.setAttribute("y1", hauteur - margeBas);
        base.setAttribute("y2", hauteur - margeBas);
        base.setAttribute("stroke", "#d3e3f6");
        base.setAttribute("stroke-width", 2);

        svg.appendChild(base);

        jours.forEach(function (jour, position) {

            var estAujourdhui = position === jours.length - 1;
            var hauteurBarre = jour.total > 0
                ? Math.max(6, (jour.total / maximum) * zone)
                : 3;
            var x = position * pas + (pas - largeurBarre) / 2;
            var y = hauteur - margeBas - hauteurBarre;

            var barre = document.createElementNS(SVG_NS, "rect");

            barre.setAttribute("x", x);
            barre.setAttribute("y", y);
            barre.setAttribute("width", largeurBarre);
            barre.setAttribute("height", hauteurBarre);
            barre.setAttribute("rx", 8);
            barre.setAttribute(
                "fill",
                jour.total === 0 ? "#d3e3f6" : (estAujourdhui ? "#ffc400" : "#0b5bd3")
            );

            var titre = document.createElementNS(SVG_NS, "title");

            titre.textContent =
                jour.date.toLocaleDateString("fr-FR", {
                    weekday: "long",
                    day: "numeric",
                    month: "long"
                }) + " : " + montant(jour.total);

            barre.appendChild(titre);
            svg.appendChild(barre);

            if (jour.total > 0) {

                var valeur = document.createElementNS(SVG_NS, "text");

                valeur.setAttribute("x", x + largeurBarre / 2);
                valeur.setAttribute("y", y - 7);
                valeur.setAttribute("text-anchor", "middle");
                valeur.setAttribute("font-size", 14);
                valeur.setAttribute("font-weight", 700);
                valeur.setAttribute("fill", "#0a2a66");
                valeur.textContent = abreger(jour.total);

                svg.appendChild(valeur);

            }

            var etiquette = document.createElementNS(SVG_NS, "text");

            etiquette.setAttribute("x", x + largeurBarre / 2);
            etiquette.setAttribute("y", hauteur - 22);
            etiquette.setAttribute("text-anchor", "middle");
            etiquette.setAttribute("font-size", 14);
            etiquette.setAttribute("font-weight", estAujourdhui ? 800 : 500);
            etiquette.setAttribute("fill", estAujourdhui ? "#0a2a66" : "#5f7394");
            /* Abréviations Kirundi explicites pour les étiquettes sous le graphique.
               getDay(): dimanche=0, lundi=1, ... samedi=6. */
            var joursKirundiAbreges = ["Kmg", "Kwb", "Kbk", "Kgt", "Kkn", "Kgtu", "Kgat"];
            var langueGraphique = window.EmixLangue && typeof window.EmixLangue.obtenir === "function"
                ? window.EmixLangue.obtenir()
                : (function () {
                    try {
                        return localStorage.getItem("emix_langue") || "fr";
                    } catch (e) {
                        return "fr";
                    }
                })();
            etiquette.textContent = langueGraphique === "rn"
                ? joursKirundiAbreges[jour.date.getDay()]
                : jour.date.toLocaleDateString("fr-FR", { weekday: "short" });

            svg.appendChild(etiquette);

            var numero = document.createElementNS(SVG_NS, "text");

            numero.setAttribute("x", x + largeurBarre / 2);
            numero.setAttribute("y", hauteur - 6);
            numero.setAttribute("text-anchor", "middle");
            numero.setAttribute("font-size", 12);
            numero.setAttribute("fill", "#5f7394");
            numero.textContent = jour.date.getDate();

            svg.appendChild(numero);

        });

        conteneur.appendChild(svg);

    }

    /* ---------- DERNIERES VENTES ---------- */

    function afficherDernieresVentes(ventes) {

        var liste = document.getElementById("dernieresVentes");

        if (!liste) {
            return;
        }

        vider(liste);

        var recentes = ventes.slice().sort(function (a, b) {

            var da = dateVente(a);
            var db = dateVente(b);
            var ta = da ? da.getTime() : nombre(a && a.id);
            var tb = db ? db.getTime() : nombre(b && b.id);

            return tb - ta;

        }).slice(0, 5);

        if (recentes.length === 0) {
            ligneVide(liste, "Aucune vente enregistrée pour le moment.");
            return;
        }

        recentes.forEach(function (vente) {

            var li = creer("li");
            var principal = creer("div", "main");
            var date = dateVente(vente);

            principal.appendChild(creer("span", "name", vente.client || "Client comptant"));

            principal.appendChild(creer(
                "span",
                "meta",
                (vente.numero ? vente.numero + " - " : "") +
                (date ? date.toLocaleDateString("fr-FR") : "")
            ));

            var statut = String(vente.statut || "");
            var etiquette = null;

            if (statut === "payee") {
                etiquette = creer("span", "tag ok", "Payée");
            } else if (statut === "partielle") {
                etiquette = creer("span", "tag part", "Paiement partiel");
            } else if (statut === "non_payee") {
                etiquette = creer("span", "tag no", "Non payée");
            }

            if (etiquette) {
                principal.appendChild(etiquette);
            }

            li.appendChild(principal);
            li.appendChild(creer("span", "value", montant(vente.montantTotal)));

            liste.appendChild(li);

        });

    }

    /* ---------- PRODUITS FAIBLES ---------- */

    function produitsEnAlerte(produits) {

        return produits.filter(function (produit) {
            return nombre(produit.quantite) <= nombre(produit.stockMinimum);
        }).sort(function (a, b) {
            return nombre(a.quantite) - nombre(b.quantite);
        });

    }

    function afficherProduitsFaibles(alertes) {

        var liste = document.getElementById("produitsFaibles");

        if (!liste) {
            return;
        }

        vider(liste);

        if (alertes.length === 0) {
            ligneVide(liste, "Tous vos produits ont un stock suffisant.");
            return;
        }

        alertes.slice(0, 5).forEach(function (produit) {

            var li = creer("li");
            var principal = creer("div", "main");
            var quantite = nombre(produit.quantite);

            principal.appendChild(creer("span", "name", produit.nom || "Produit sans nom"));
            principal.appendChild(creer("span", "meta", "Stock minimum : " + nombre(produit.stockMinimum)));

            if (quantite <= 0) {
                principal.appendChild(creer("span", "tag no", "Rupture de stock"));
            } else {
                principal.appendChild(creer("span", "tag part", "Stock faible"));
            }

            li.appendChild(principal);
            li.appendChild(creer("span", "value", quantite.toLocaleString("fr-FR")));

            liste.appendChild(li);

        });

    }

    /* ---------- PASTILLES D'ALERTES ---------- */

    function afficherPastilles(nombreAlertes) {

        ["alertBadge", "alertBadgeBottom"].forEach(function (id) {

            var pastille = document.getElementById(id);

            if (!pastille) {
                return;
            }

            pastille.textContent = nombreAlertes > 99 ? "99+" : String(nombreAlertes);
            pastille.classList.toggle("visible", nombreAlertes > 0);

        });

    }

    /* ---------- ACTUALISATION ---------- */

    function actualiser() {

        try {

            var ventes = lire(CLE_VENTES);
            var alertes = produitsEnAlerte(lire(CLE_PRODUITS));

            dessinerGraphique(ventes);
            afficherDernieresVentes(ventes);
            afficherProduitsFaibles(alertes);
            afficherPastilles(alertes.length);

        } catch (erreur) {

            console.error("EMIX MANAGER - Erreur du tableau de bord :", erreur);

        }

    }

    document.addEventListener("DOMContentLoaded", actualiser);
    window.addEventListener("pageshow", actualiser);
    window.addEventListener("focus", actualiser);
    window.addEventListener("storage", actualiser);

    var minuterie = null;

    window.addEventListener("resize", function () {

        clearTimeout(minuterie);

        minuterie = setTimeout(actualiser, 200);

    });

    document.addEventListener("visibilitychange", function () {

        if (!document.hidden) {
            actualiser();
        }

    });

})();
