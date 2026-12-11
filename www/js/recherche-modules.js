/* =========================================================
   RECHERCHE DES MODULES - EMIX MANAGER
   Recherche tolérante aux accents et à la casse.
   ========================================================= */
(function () {
    "use strict";

    function normaliser(texte) {
        return String(texte || "")
            .toLocaleLowerCase("fr")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();
    }

    function initialiserRechercheModules() {
        var bouton = document.getElementById("searchToggle");
        var panneau = document.getElementById("dashboardSearch");
        var champ = document.getElementById("moduleSearch");
        var cartes = Array.prototype.slice.call(
            document.querySelectorAll("#modulesGrid .module-card")
        );

        if (!bouton || !panneau || !champ || !cartes.length) {
            return;
        }

        // Evite d'installer les événements plusieurs fois.
        if (bouton.dataset.rechercheInitialisee === "true") {
            return;
        }
        bouton.dataset.rechercheInitialisee = "true";

        var messageVide = document.getElementById("aucunModuleRecherche");
        if (!messageVide) {
            messageVide = document.createElement("p");
            messageVide.id = "aucunModuleRecherche";
            messageVide.textContent = "Aucun module ne correspond à votre recherche.";
            messageVide.style.display = "none";
            messageVide.style.padding = "18px";
            messageVide.style.textAlign = "center";
            messageVide.style.color = "#64748b";
            var grille = document.getElementById("modulesGrid");
            grille.parentNode.insertBefore(messageVide, grille.nextSibling);
        }

        function filtrerModules() {
            var recherche = normaliser(champ.value);
            var nombreVisible = 0;

            cartes.forEach(function (carte) {
                var contenu = normaliser(carte.textContent);
                var correspond = recherche === "" || contenu.indexOf(recherche) !== -1;

                carte.classList.toggle("emix-search-hidden", !correspond);
                carte.style.display = correspond ? "" : "none";

                if (correspond) {
                    nombreVisible++;
                }
            });

            messageVide.style.display = nombreVisible === 0 ? "block" : "none";
        }

        function ouvrirRecherche() {
            panneau.classList.add("active");
            bouton.setAttribute("aria-expanded", "true");
            champ.focus();
        }

        function fermerRecherche() {
            panneau.classList.remove("active");
            bouton.setAttribute("aria-expanded", "false");
            champ.value = "";
            filtrerModules();
        }

        bouton.addEventListener("click", function (event) {
            event.preventDefault();
            if (panneau.classList.contains("active")) {
                fermerRecherche();
            } else {
                ouvrirRecherche();
            }
        });

        champ.addEventListener("input", filtrerModules);

        champ.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                fermerRecherche();
            }
        });

        // Si le champ est déjà rempli au chargement, appliquer le filtre.
        filtrerModules();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialiserRechercheModules);
    } else {
        initialiserRechercheModules();
    }
})();
