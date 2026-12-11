"use strict";

/* ============================================
   EMIX MANAGER - TABLEAU DE BORD
   Interface : année, menu "Plus"
   (la recherche est gérée par recherche-modules.js)
   ============================================ */

(function () {

    function initialiser() {

        /* ANNEE DU PIED DE PAGE */

        var annee = document.getElementById("anneeActuelle");

        if (annee) {
            annee.textContent = new Date().getFullYear();
        }

        /* MENU PLUS */

        var menu = document.getElementById("moreMenu");

        var boutons = [
            document.getElementById("moreButton"),
            document.getElementById("moreButtonTop")
        ].filter(Boolean);

        if (!menu || boutons.length === 0) {
            return;
        }

        function definirEtat(ouvert) {

            menu.classList.toggle("active", ouvert);

            boutons.forEach(function (bouton) {
                bouton.setAttribute("aria-expanded", ouvert ? "true" : "false");
            });

        }

        boutons.forEach(function (bouton) {

            bouton.addEventListener("click", function (evenement) {

                evenement.stopPropagation();

                definirEtat(!menu.classList.contains("active"));

            });

        });

        document.addEventListener("click", function (evenement) {

            if (!menu.contains(evenement.target)) {
                definirEtat(false);
            }

        });

        document.addEventListener("keydown", function (evenement) {

            if (evenement.key === "Escape") {
                definirEtat(false);
            }

        });

    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialiser);
    } else {
        initialiser();
    }

})();
