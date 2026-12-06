
"use strict";

// ======================================================
// EMIX MANAGER
// SAUVEGARDE ET RESTAURATION
// Compatible navigateur et Cordova Android
// ======================================================

const CLES_SAUVEGARDE = [
    "quincaillerie_produits",
    "quincaillerie_clients",
    "quincaillerie_ventes",
    "quincaillerie_remboursements",
    "quincaillerie_mouvements",
    "quincaillerie_parametres"
];

let sauvegardeInitialisee = false;

// ======================================================
// INITIALISATION
// ======================================================

document.addEventListener("deviceready", initialiserSauvegarde, false);

document.addEventListener("DOMContentLoaded", function () {
    if (!window.cordova) {
        initialiserSauvegarde();
    }
});

function initialiserSauvegarde() {
    if (sauvegardeInitialisee) return;

    sauvegardeInitialisee = true;

    const boutonSauvegarde =
        document.getElementById("boutonSauvegarde");

    const boutonRestauration =
        document.getElementById("boutonRestauration");

    if (boutonSauvegarde) {
        boutonSauvegarde.addEventListener(
            "click",
            creerSauvegarde
        );
    }

    if (boutonRestauration) {
        boutonRestauration.addEventListener(
            "click",
            restaurerSauvegarde
        );
    }

    console.log("EMIX MANAGER : sauvegarde initialisée.");
}

// ======================================================
// OUTILS
// ======================================================

function lireValeur(cle) {
    const valeur = localStorage.getItem(cle);

    if (valeur === null) {
        return cle === "quincaillerie_parametres" ? {} : [];
    }

    return JSON.parse(valeur);
}

function obtenirDateFichier() {
    const date = new Date();

    const annee = date.getFullYear();
    const mois = String(date.getMonth() + 1).padStart(2, "0");
    const jour = String(date.getDate()).padStart(2, "0");
    const heure = String(date.getHours()).padStart(2, "0");
    const minute = String(date.getMinutes()).padStart(2, "0");
    const seconde = String(date.getSeconds()).padStart(2, "0");

    return `${annee}${mois}${jour}_${heure}${minute}${seconde}`;
}

function afficherMessage(message, type) {
    const element =
        document.getElementById("messageSauvegarde");

    if (!element) return;

    element.textContent = message;

    element.style.color =
        type === "success" ? "#16803c" :
        type === "warning" ? "#a56b00" :
        "#c62828";
}

function verrouillerBouton(id, verrouille, texte) {
    const bouton = document.getElementById(id);

    if (!bouton) return;

    bouton.disabled = verrouille;

    if (texte) {
        bouton.textContent = texte;
    }
}

// ======================================================
// PREPARATION DES DONNEES
// ======================================================

function preparerSauvegarde() {
    const donnees = {};

    CLES_SAUVEGARDE.forEach(function (cle) {
        donnees[cle] = lireValeur(cle);
    });

    return {
        application: "EMIX MANAGER",
        applicationCompatible: "QUINCAILLERIE MANAGER",
        version: 1,
        dateSauvegarde: new Date().toISOString(),
        donnees: donnees
    };
}

// ======================================================
// CREATION DE LA SAUVEGARDE
// ======================================================

function creerSauvegarde() {
    verrouillerBouton(
        "boutonSauvegarde",
        true,
        "Création en cours..."
    );

    try {
        const sauvegarde = preparerSauvegarde();

        const contenu = JSON.stringify(
            sauvegarde,
            null,
            2
        );

        const nomFichier =
            "EMIX_SAUVEGARDE_" +
            obtenirDateFichier() +
            ".json";

        // ANDROID CORDOVA
        if (
            window.cordova &&
            window.resolveLocalFileSystemURL &&
            window.cordova.file
        ) {
            creerFichierAndroid(
                nomFichier,
                contenu
            );

            return;
        }

        // NAVIGATEUR
        telechargerDansNavigateur(
            nomFichier,
            contenu
        );

    } catch (erreur) {
        console.error("Erreur sauvegarde :", erreur);

        afficherMessage(
            "Impossible de créer la sauvegarde : " +
            erreur.message,
            "error"
        );

        verrouillerBouton(
            "boutonSauvegarde",
            false,
            "Télécharger ma sauvegarde"
        );
    }
}

// ======================================================
// CREATION DU FICHIER SUR ANDROID
// ======================================================

function creerFichierAndroid(nomFichier, contenu) {
    const dossier =
        cordova.file.externalDataDirectory ||
        cordova.file.dataDirectory;

    if (!dossier) {
        afficherMessage(
            "Le stockage Android n'est pas disponible.",
            "error"
        );

        verrouillerBouton(
            "boutonSauvegarde",
            false,
            "Télécharger ma sauvegarde"
        );

        return;
    }

    window.resolveLocalFileSystemURL(
        dossier,

        function (repertoire) {
            repertoire.getFile(
                nomFichier,
                {
                    create: true,
                    exclusive: true
                },

                function (fichier) {
                    fichier.createWriter(

                        function (writer) {
                            writer.onerror = function (erreur) {
                                console.error(erreur);

                                afficherMessage(
                                    "Erreur pendant l'écriture du fichier.",
                                    "error"
                                );

                                verrouillerBouton(
                                    "boutonSauvegarde",
                                    false,
                                    "Télécharger ma sauvegarde"
                                );
                            };

                            writer.onwriteend = function () {
                                partagerFichierAndroid(
                                    fichier.nativeURL ||
                                    fichier.toURL(),
                                    nomFichier
                                );
                            };

                            const blob = new Blob(
                                [contenu],
                                {
                                    type: "application/json"
                                }
                            );

                            writer.write(blob);
                        },

                        function (erreur) {
                            console.error(erreur);

                            afficherMessage(
                                "Impossible de créer le fichier.",
                                "error"
                            );

                            verrouillerBouton(
                                "boutonSauvegarde",
                                false,
                                "Télécharger ma sauvegarde"
                            );
                        }
                    );
                },

                function (erreur) {
                    console.error(erreur);

                    afficherMessage(
                        "Impossible d'accéder au dossier de sauvegarde.",
                        "error"
                    );

                    verrouillerBouton(
                        "boutonSauvegarde",
                        false,
                        "Télécharger ma sauvegarde"
                    );
                }
            );
        },

        function (erreur) {
            console.error(erreur);

            afficherMessage(
                "Impossible d'accéder au stockage Android.",
                "error"
            );

            verrouillerBouton(
                "boutonSauvegarde",
                false,
                "Télécharger ma sauvegarde"
            );
        }
    );
}

// ======================================================
// PARTAGE DU FICHIER ANDROID
// ======================================================

function partagerFichierAndroid(chemin, nomFichier) {
    const social =
        window.plugins &&
        window.plugins.socialsharing;

    if (!social || typeof social.share !== "function") {
        afficherMessage(
            "Fichier créé dans le stockage privé de l'application, " +
            "mais le partage Android est indisponible.",
            "warning"
        );

        verrouillerBouton(
            "boutonSauvegarde",
            false,
            "Télécharger ma sauvegarde"
        );

        return;
    }

    social.share(
        "Sauvegarde EMIX MANAGER",
        nomFichier,
        chemin,
        null,

        function () {
            afficherMessage(
                "Sauvegarde créée. Choisissez une application " +
                "pour enregistrer ou envoyer votre fichier.",
                "success"
            );

            verrouillerBouton(
                "boutonSauvegarde",
                false,
                "Télécharger ma sauvegarde"
            );
        },

        function (erreur) {
            console.error("Partage :", erreur);

            afficherMessage(
                "Le fichier a été créé, mais le partage a échoué. " +
                "Réessayez.",
                "warning"
            );

            verrouillerBouton(
                "boutonSauvegarde",
                false,
                "Télécharger ma sauvegarde"
            );
        }
    );
}

// ======================================================
// TELECHARGEMENT NAVIGATEUR
// ======================================================

function telechargerDansNavigateur(nomFichier, contenu) {
    const blob = new Blob(
        [contenu],
        {
            type: "application/json;charset=utf-8"
        }
    );

    const url = URL.createObjectURL(blob);

    const lien = document.createElement("a");

    lien.href = url;
    lien.download = nomFichier;

    document.body.appendChild(lien);
    lien.click();
    lien.remove();

    setTimeout(function () {
        URL.revokeObjectURL(url);
    }, 2000);

    afficherMessage(
        "Sauvegarde créée avec succès.",
        "success"
    );

    verrouillerBouton(
        "boutonSauvegarde",
        false,
        "Télécharger ma sauvegarde"
    );
}

// ======================================================
// VALIDATION DU FICHIER
// ======================================================

function validerSauvegarde(objet) {
    if (!objet || typeof objet !== "object") {
        return false;
    }

    const applicationValide =
        objet.application === "EMIX MANAGER" ||
        objet.application === "QUINCAILLERIE MANAGER";

    if (!applicationValide) {
        return false;
    }

    if (
        !objet.donnees ||
        typeof objet.donnees !== "object" ||
        Array.isArray(objet.donnees)
    ) {
        return false;
    }

    return CLES_SAUVEGARDE.every(function (cle) {
        if (
            !Object.prototype.hasOwnProperty.call(
                objet.donnees,
                cle
            )
        ) {
            return false;
        }

        const valeur = objet.donnees[cle];

        if (cle === "quincaillerie_parametres") {
            return (
                valeur !== null &&
                typeof valeur === "object" &&
                !Array.isArray(valeur)
            );
        }

        return Array.isArray(valeur);
    });
}

// ======================================================
// LECTURE DU FICHIER DE RESTAURATION
// ======================================================

function lireFichierTexte(fichier) {
    return new Promise(function (resolve, reject) {
        const lecteur = new FileReader();

        lecteur.onload = function () {
            resolve(lecteur.result);
        };

        lecteur.onerror = function () {
            reject(
                new Error("Impossible de lire le fichier sélectionné.")
            );
        };

        lecteur.readAsText(fichier);
    });
}

// ======================================================
// RESTAURATION
// ======================================================

async function restaurerSauvegarde() {
    const input =
        document.getElementById("fichierSauvegarde");

    if (
        !input ||
        !input.files ||
        !input.files[0]
    ) {
        afficherMessage(
            "Sélectionnez d'abord un fichier de sauvegarde JSON.",
            "error"
        );

        return;
    }

    verrouillerBouton(
        "boutonRestauration",
        true,
        "Lecture en cours..."
    );

    try {
        const fichier = input.files[0];

        if (
            fichier.size > 50 * 1024 * 1024
        ) {
            throw new Error(
                "Le fichier dépasse la taille maximale autorisée de 50 Mo."
            );
        }

        const contenu = await lireFichierTexte(fichier);

        const sauvegarde = JSON.parse(contenu);

        if (!validerSauvegarde(sauvegarde)) {
            throw new Error(
                "Le fichier sélectionné n'est pas une sauvegarde EMIX valide."
            );
        }

        const confirmation = confirm(
            "ATTENTION !\n\n" +
            "La restauration remplacera toutes les données actuelles.\n\n" +
            "Voulez-vous vraiment continuer ?"
        );

        if (!confirmation) {
            return;
        }

        restaurerAnciennesDonnees(
            sauvegarde.donnees
        );

        input.value = "";

        afficherMessage(
            "Restauration réussie. Fermez puis rouvrez EMIX MANAGER " +
            "pour actualiser les données.",
            "success"
        );

    } catch (erreur) {
        console.error("Erreur restauration :", erreur);

        afficherMessage(
            "Erreur : " + erreur.message,
            "error"
        );

    } finally {
        verrouillerBouton(
            "boutonRestauration",
            false,
            "Restaurer les données"
        );
    }
}

// ======================================================
// ENREGISTREMENT SECURISE
// ======================================================

function restaurerAnciennesDonnees(nouvellesDonnees) {
    const anciennesValeurs = {};

    CLES_SAUVEGARDE.forEach(function (cle) {
        anciennesValeurs[cle] =
            localStorage.getItem(cle);
    });

    try {
        CLES_SAUVEGARDE.forEach(function (cle) {
            localStorage.setItem(
                cle,
                JSON.stringify(nouvellesDonnees[cle])
            );
        });

    } catch (erreur) {
        console.error(
            "Erreur d'enregistrement, annulation :",
            erreur
        );

        CLES_SAUVEGARDE.forEach(function (cle) {
            try {
                const ancienne = anciennesValeurs[cle];

                if (ancienne === null) {
                    localStorage.removeItem(cle);
                } else {
                    localStorage.setItem(cle, ancienne);
                }

            } catch (erreurRestauration) {
                console.error(erreurRestauration);
            }
        });

        throw new Error(
            "Impossible d'enregistrer les données. " +
            "Les anciennes données ont été restaurées autant que possible."
        );
    }
}
