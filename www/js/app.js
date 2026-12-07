
"use strict";

// ============================================
// EMIX MANAGER - CONNEXION
// ============================================

const CLE_IDENTIFIANTS = "emix_identifiants";

document.addEventListener("deviceready", initialiserApplication, false);

if (!window.cordova) {
    document.addEventListener("DOMContentLoaded", initialiserApplication, false);
}

function initialiserApplication() {
    console.log("EMIX MANAGER est prête.");
    configurerConnexion();
}

function obtenirIdentifiants() {
    try {
        const donnees = localStorage.getItem(CLE_IDENTIFIANTS);

        if (donnees) {
            const identifiants = JSON.parse(donnees);

            if (identifiants.utilisateur && identifiants.motDePasse) {

                // Migration de l'ancien identifiant initial vers EMIX.
                // Les identifiants personnalisés sont conservés.
                if (
                    identifiants.utilisateur.toUpperCase() === "GUSTAVE" &&
                    identifiants.motDePasse === "12345678"
                ) {
                    const nouveauxIdentifiants = {
                        utilisateur: "EMIX",
                        motDePasse: "10000000"
                    };

                    localStorage.setItem(
                        CLE_IDENTIFIANTS,
                        JSON.stringify(nouveauxIdentifiants)
                    );

                    return nouveauxIdentifiants;
                }

                return identifiants;
            }
        }
    } catch (erreur) {
        console.error("Erreur de lecture des identifiants :", erreur);
    }

    // Identifiants initiaux EMIX MANAGER
    return {
        utilisateur: "EMIX",
        motDePasse: "10000000"
    };
}
function configurerConnexion() {
    const formulaire = document.getElementById("loginForm");

    if (!formulaire || formulaire.dataset.initialise === "oui") {
        return;
    }

    formulaire.dataset.initialise = "oui";
    formulaire.addEventListener("submit", traiterConnexion);
}

function traiterConnexion(event) {
    event.preventDefault();

    const champUtilisateur = document.getElementById("username");
    const champMotDePasse = document.getElementById("password");
    const bouton = document.getElementById("loginButton");

    if (!champUtilisateur || !champMotDePasse) {
        return;
    }

    const utilisateur = champUtilisateur.value.trim();
    const motDePasse = champMotDePasse.value;
    const identifiants = obtenirIdentifiants();

    afficherMessage("", "");

    if (!utilisateur || !motDePasse) {
        afficherMessage("Veuillez remplir tous les champs.", "error");
        return;
    }

    const utilisateurValide =
        utilisateur.toLowerCase() === identifiants.utilisateur.toLowerCase();

    const motDePasseValide =
        motDePasse === identifiants.motDePasse;

    if (utilisateurValide && motDePasseValide) {
        afficherMessage("Connexion réussie.", "success");

        if (bouton) {
            bouton.disabled = true;
            bouton.textContent = "CONNEXION...";
        }

        // Mémoriser uniquement le nom de l'utilisateur connecté
        try {
            sessionStorage.setItem("emix_utilisateur_connecte", utilisateur);
        } catch (erreur) {
            console.error("Session indisponible :", erreur);
        }

        afficherTransitionConnexion();

    } else {
        afficherMessage(
            "Nom d'utilisateur ou mot de passe incorrect.",
            "error"
        );

        champMotDePasse.value = "";
        champMotDePasse.focus();
    }
}

// ============================================
// TRANSITION EMIX DE 3 SECONDES
// ============================================

function afficherTransitionConnexion() {
    let overlay = document.getElementById("emixTransition");

    if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "emixTransition";

        overlay.innerHTML = `
            <div class="emix-transition-content">
                <img src="img/emix.png" alt="EMIX">
                <h2>EMIX MANAGER</h2>
                <p>Préparation de votre espace de gestion...</p>
                <div class="emix-loader"></div>
            </div>
        `;

        const style = document.createElement("style");

        style.textContent = `
            #emixTransition {
                position: fixed;
                inset: 0;
                z-index: 999999;
                background: #123B73;
                display: flex;
                justify-content: center;
                align-items: center;
                animation: emixFadeIn .35s ease;
            }

            .emix-transition-content {
                text-align: center;
                color: white;
                padding: 25px;
                animation: emixZoom 1s ease;
            }

            .emix-transition-content img {
                width: 125px;
                height: 125px;
                object-fit: contain;
                margin-bottom: 18px;
            }

            .emix-transition-content h2 {
                color: #F5C928;
                font-size: 25px;
                letter-spacing: 3px;
            }

            .emix-transition-content p {
                margin-top: 12px;
                font-size: 14px;
            }

            .emix-loader {
                width: 42px;
                height: 42px;
                border: 4px solid rgba(255,255,255,.25);
                border-top-color: #F5C928;
                border-radius: 50%;
                margin: 25px auto 0;
                animation: emixSpin .8s linear infinite;
            }

            @keyframes emixSpin {
                to { transform: rotate(360deg); }
            }

            @keyframes emixZoom {
                from { opacity: 0; transform: scale(.85); }
                to { opacity: 1; transform: scale(1); }
            }

            @keyframes emixFadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
        `;

        document.head.appendChild(style);
        document.body.appendChild(overlay);
    }

    overlay.style.display = "flex";

    setTimeout(function () {
        window.location.replace("dashboard.html");
    }, 3000);
}

// ============================================
// MESSAGES
// ============================================

function afficherMessage(texte, type) {
    const message = document.getElementById("message");

    if (!message) return;

    message.textContent = texte;
    message.className = "message " + (type || "");
}
