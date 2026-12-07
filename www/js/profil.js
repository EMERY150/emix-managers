
/* =========================================================
   EMIX MANAGER
   GESTION DU PROFIL UTILISATEUR
   Version : 3.0
   Compatible avec le menu existant de produits.html
   Stockage : localStorage
   ========================================================= */

(function () {
    "use strict";

    const CLE_PROFIL = "emix_profil";

    /* =====================================================
       ELEMENTS HTML
       ===================================================== */

    const boutonProfil = document.getElementById(
        "emixProfileButton"
    );

    const menuProfil = document.getElementById(
        "emixProfileMenu"
    );

    const boutonModifier = document.getElementById(
        "modifierProfil"
    );

    const elementNom = document.querySelector(
        ".profil-nom"
    );

    const elementEmail = document.querySelector(
        ".profil-email"
    );

    const elementTelephone = document.querySelector(
        ".profil-telephone"
    );

    const elementAvatar = document.querySelector(
        ".emix-profile-avatar"
    );

    /* =====================================================
       VERIFICATION
       ===================================================== */

    if (!boutonProfil || !menuProfil) {
        console.warn(
            "EMIX PROFIL : éléments HTML introuvables."
        );
        return;
    }

    /* =====================================================
       PROFIL PAR DEFAUT
       ===================================================== */

    const PROFIL_DEFAUT = {
        nom: elementNom
            ? elementNom.textContent.trim()
            : "NIYOMUKIZA EMERY",

        email: elementEmail
            ? elementEmail.textContent
                .replace(/^E-mail\s*:\s*/i, "")
                .trim()
            : "",

        telephone: elementTelephone
            ? elementTelephone.textContent
                .replace(/^Téléphone\s*:\s*/i, "")
                .trim()
            : "",

        fonction: "Administrateur"
    };

    /* =====================================================
       CHARGER LE PROFIL
       ===================================================== */

    function chargerProfil() {
        try {
            const donnees = localStorage.getItem(CLE_PROFIL);

            if (!donnees) {
                return { ...PROFIL_DEFAUT };
            }

            const profil = JSON.parse(donnees);

            if (
                !profil ||
                typeof profil !== "object" ||
                Array.isArray(profil)
            ) {
                return { ...PROFIL_DEFAUT };
            }

            return {
                ...PROFIL_DEFAUT,
                ...profil
            };

        } catch (erreur) {
            console.error(
                "Erreur chargement profil :",
                erreur
            );

            return { ...PROFIL_DEFAUT };
        }
    }

    /* =====================================================
       SAUVEGARDER LE PROFIL
       ===================================================== */

    function sauvegarderProfil(profil) {
        try {
            localStorage.setItem(
                CLE_PROFIL,
                JSON.stringify(profil)
            );

            return true;

        } catch (erreur) {
            console.error(
                "Erreur sauvegarde profil :",
                erreur
            );

            alert(
                "Impossible d'enregistrer les modifications."
            );

            return false;
        }
    }

    /* =====================================================
       CALCULER LES INITIALES
       ===================================================== */

    function obtenirInitiales(nom) {
        return String(nom || "EMIX")
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(function (mot) {
                return mot.charAt(0).toUpperCase();
            })
            .join("");
    }

    /* =====================================================
       AFFICHER LE PROFIL
       ===================================================== */

    function afficherProfil() {
        const profil = chargerProfil();

        if (elementNom) {
            elementNom.textContent = profil.nom;
        }

        if (elementEmail) {
            elementEmail.textContent =
                "E-mail : " + profil.email;
        }

        if (elementTelephone) {
            elementTelephone.textContent =
                "Téléphone : " + profil.telephone;
        }

        if (elementAvatar) {
            elementAvatar.textContent =
                obtenirInitiales(profil.nom);
        }

        const nomBouton = boutonProfil.querySelector(
            ".emix-profile-name"
        );

        if (nomBouton) {
            nomBouton.textContent = profil.nom;
        }
    }

    /* =====================================================
       OUVRIR LE MENU
       ===================================================== */

    function ouvrirMenu() {
        menuProfil.classList.add("active");
        menuProfil.style.display = "block";

        boutonProfil.setAttribute(
            "aria-expanded",
            "true"
        );
    }

    /* =====================================================
       FERMER LE MENU
       ===================================================== */

    function fermerMenu() {
        menuProfil.classList.remove("active");
        menuProfil.style.display = "none";

        boutonProfil.setAttribute(
            "aria-expanded",
            "false"
        );
    }

    /* =====================================================
       BASCULER LE MENU
       ===================================================== */

    function basculerMenu() {
        const estOuvert =
            menuProfil.style.display === "block";

        if (estOuvert) {
            fermerMenu();
        } else {
            afficherProfil();
            ouvrirMenu();
        }
    }

    /* =====================================================
       MODIFIER LE PROFIL
       ===================================================== */

    function modifierProfil() {
        const profil = chargerProfil();

        const nouveauNom = prompt(
            "Entrez votre nom complet :",
            profil.nom
        );

        if (nouveauNom === null) {
            return;
        }

        if (!nouveauNom.trim()) {
            alert("Le nom ne peut pas être vide.");
            return;
        }

        const nouvelEmail = prompt(
            "Entrez votre adresse e-mail :",
            profil.email
        );

        if (nouvelEmail === null) {
            return;
        }

        const nouveauTelephone = prompt(
            "Entrez votre numéro de téléphone :",
            profil.telephone
        );

        if (nouveauTelephone === null) {
            return;
        }

        profil.nom = nouveauNom.trim();
        profil.email = nouvelEmail.trim();
        profil.telephone = nouveauTelephone.trim();

        if (!sauvegarderProfil(profil)) {
            return;
        }

        afficherProfil();

        alert(
            "Votre profil a été modifié avec succès."
        );
    }

    /* =====================================================
       EVENEMENT : BOUTON PROFIL
       ===================================================== */

    boutonProfil.addEventListener(
        "click",
        function (event) {
            event.preventDefault();
            event.stopPropagation();

            basculerMenu();
        }
    );

    /* =====================================================
       EVENEMENT : MODIFIER LE PROFIL
       ===================================================== */

    if (boutonModifier) {
        boutonModifier.addEventListener(
            "click",
            function (event) {
                event.preventDefault();
                event.stopPropagation();

                modifierProfil();
            }
        );
    }

    /* =====================================================
       FERMER EN CLIQUANT A L'EXTERIEUR
       ===================================================== */

    document.addEventListener(
        "click",
        function (event) {
            const conteneur = boutonProfil.closest(
                ".emix-profile"
            );

            if (
                conteneur &&
                !conteneur.contains(event.target)
            ) {
                fermerMenu();
            }
        }
    );

    /* =====================================================
       FERMER AVEC LA TOUCHE ECHAP
       ===================================================== */

    document.addEventListener(
        "keydown",
        function (event) {
            if (event.key === "Escape") {
                fermerMenu();
            }
        }
    );

    /* =====================================================
       INITIALISATION
       ===================================================== */

    afficherProfil();
    fermerMenu();

    console.log(
        "EMIX MANAGER : profil initialisé correctement."
    );

})();
