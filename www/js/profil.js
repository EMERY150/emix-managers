
"use strict";

/* =====================================================
   EMIX MANAGER
   PROFIL DU CREATEUR
   VERSION FINALE SANS MODIFICATION
===================================================== */

(function () {

    const CLE_PROFIL = "emix_profil";

    const PROFIL_DEFAUT = {
        nom: "NIYOMUKIZA EMERY",
        email: "emeryniyomukiza8@gmail.com",
        telephone: "68389102"
    };

    /* =================================================
       LECTURE DES INFORMATIONS
    ================================================= */

    function lireProfil() {

        try {

            const donnees = localStorage.getItem(CLE_PROFIL);

            if (!donnees) {

                localStorage.setItem(
                    CLE_PROFIL,
                    JSON.stringify(PROFIL_DEFAUT)
                );

                return { ...PROFIL_DEFAUT };
            }

            const profil = JSON.parse(donnees);

            return {
                nom: profil.nom || PROFIL_DEFAUT.nom,
                email: profil.email || PROFIL_DEFAUT.email,
                telephone: profil.telephone || PROFIL_DEFAUT.telephone
            };

        } catch (erreur) {

            console.error("Erreur de lecture du profil :", erreur);

            return { ...PROFIL_DEFAUT };
        }
    }

    /* =================================================
       TROUVER LA BARRE SUPERIEURE
    ================================================= */

    function trouverBarre() {

        return document.querySelector(
            ".topbar, .dette-header, .history-header"
        );
    }

    /* =================================================
       GENERER LES INITIALES
    ================================================= */

    function obtenirInitiales(nom) {

        return nom
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(function (mot) {
                return mot.charAt(0).toUpperCase();
            })
            .join("");
    }

    /* =================================================
       SUPPRIMER LES ANCIENS ELEMENTS DE MODIFICATION
    ================================================= */

    function supprimerAnciensElements() {

        document.querySelectorAll(
            "#modifierProfil, " +
            ".emix-profile-actions, " +
            "#emixProfilModal, " +
            ".emix-profil-modal"
        ).forEach(function (element) {

            element.remove();

        });
    }

    /* =================================================
       CREER LE MENU DU PROFIL
    ================================================= */

    function creerMenu() {

        const barre = trouverBarre();

        if (!barre) {

            console.warn(
                "EMIX MANAGER : barre supérieure introuvable."
            );

            return;
        }

        supprimerAnciensElements();

        const boutonExistant =
            document.getElementById("emixProfileButton");

        const menuExistant =
            document.getElementById("emixProfileMenu");

        /* Si le menu existe déjà, actualiser ses informations */

        if (boutonExistant && menuExistant) {

            actualiserAffichage();

            return;
        }

        /* Supprimer les anciens éléments incomplets */

        if (boutonExistant) {
            boutonExistant.remove();
        }

        if (menuExistant) {
            menuExistant.remove();
        }

        /* Créer la zone du profil */

        let actions = barre.querySelector(".topbar-actions");

        if (!actions) {

            actions = document.createElement("div");

            actions.className = "topbar-actions";

            barre.appendChild(actions);
        }

        let profil = actions.querySelector(".emix-profile");

        if (!profil) {

            profil = document.createElement("div");

            profil.className = "emix-profile";

            profil.innerHTML = `

                <button
                    type="button"
                    class="emix-profile-button"
                    id="emixProfileButton"
                    aria-expanded="false"
                    aria-label="Afficher le profil du créateur">

                    <span class="emix-profile-avatar">

                        <svg
                            width="23"
                            height="23"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                            stroke-linecap="round"
                            stroke-linejoin="round">

                            <circle cx="12" cy="8" r="4"></circle>

                            <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"></path>

                        </svg>

                    </span>

                    <span class="profile-arrow">▼</span>

                </button>

                <div
                    class="emix-profile-menu"
                    id="emixProfileMenu">

                    <div class="emix-profile-header">

                        <div class="profile-large-avatar">
                            NE
                        </div>

                        <strong class="profil-nom"></strong>

                        <span class="profil-fonction">
                            Créateur et développeur de EMIX MANAGER
                        </span>

                    </div>

                    <div class="emix-profile-details">

                        <div class="emix-profile-detail profil-email"></div>

                        <div class="emix-profile-detail profil-telephone"></div>

                    </div>

                </div>

            `;

            actions.appendChild(profil);
        }

        actualiserAffichage();
    }

    /* =================================================
       ACTUALISER LES INFORMATIONS
    ================================================= */

    function actualiserAffichage() {

        const profil = lireProfil();

        document.querySelectorAll(".profil-nom").forEach(function (element) {

            element.textContent = profil.nom;

        });

        document.querySelectorAll(".profil-email").forEach(function (element) {

            element.textContent = "E-mail : " + profil.email;

        });

        document.querySelectorAll(".profil-telephone").forEach(function (element) {

            element.textContent = "Téléphone : " + profil.telephone;

        });

        document.querySelectorAll(".profile-large-avatar").forEach(function (element) {

            element.textContent = obtenirInitiales(profil.nom);

        });
    }

    /* =================================================
       OUVRIR / FERMER LE MENU
    ================================================= */

    function basculerMenu() {

        const menu =
            document.getElementById("emixProfileMenu");

        const bouton =
            document.getElementById("emixProfileButton");

        if (!menu || !bouton) {
            return;
        }

        const ouvert = menu.classList.contains("active");

        menu.classList.toggle("active", !ouvert);

        bouton.setAttribute(
            "aria-expanded",
            String(!ouvert)
        );
    }

    /* =================================================
       FERMER LE MENU
    ================================================= */

    function fermerMenu() {

        const menu =
            document.getElementById("emixProfileMenu");

        const bouton =
            document.getElementById("emixProfileButton");

        if (menu) {

            menu.classList.remove("active");

        }

        if (bouton) {

            bouton.setAttribute(
                "aria-expanded",
                "false"
            );

        }
    }

    /* =================================================
       GESTION DES CLICS
    ================================================= */

    document.addEventListener("click", function (event) {

        const bouton = event.target.closest(
            "#emixProfileButton"
        );

        const conteneur = document.querySelector(
            ".emix-profile"
        );

        if (bouton) {

            event.preventDefault();

            basculerMenu();

            return;
        }

        if (
            conteneur &&
            !conteneur.contains(event.target)
        ) {

            fermerMenu();

        }
    });

    /* =================================================
       FERMER AVEC LA TOUCHE ECHAP
    ================================================= */

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {

            fermerMenu();

        }

    });

    /* =================================================
       INITIALISATION
    ================================================= */

    function initialiserProfil() {

        creerMenu();

    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initialiserProfil
        );

    } else {

        initialiserProfil();

    }

})();
