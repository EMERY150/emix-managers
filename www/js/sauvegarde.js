
"use strict";

// ============================================
// EMIX
// MODULE SAUVEGARDE ET RESTAURATION
// ============================================

const CLES_SAUVEGARDE = [
    "quincaillerie_produits",
    "quincaillerie_clients",
    "quincaillerie_ventes",
    "quincaillerie_remboursements",
    "quincaillerie_mouvements",
    "quincaillerie_parametres"
];

const NOM_APPLICATION = "EMIX";
const ANCIEN_NOM_APPLICATION = "QUINCAILLERIE MANAGER";
const ANCIEN_NOM_APPLICATION_EMIX = "EMIX";

let sauvegardeEnCours = false;
let restaurationEnCours = false;

// ============================================
// INITIALISATION
// ============================================

document.addEventListener(
    "deviceready",
    initialiserSauvegarde,
    false
);

if (!window.cordova) {
    document.addEventListener(
        "DOMContentLoaded",
        initialiserSauvegarde,
        false
    );
}

function initialiserSauvegarde() {

    const boutonSauvegarde =
        document.getElementById("boutonSauvegarde");

    const boutonRestauration =
        document.getElementById("boutonRestauration");

    if (!boutonSauvegarde || !boutonRestauration) {
        console.error("Boutons de sauvegarde introuvables.");
        return;
    }

    if (boutonSauvegarde.dataset.initialise === "oui") {
        return;
    }

    boutonSauvegarde.dataset.initialise = "oui";
    boutonRestauration.dataset.initialise = "oui";

    boutonSauvegarde.addEventListener(
        "click",
        creerSauvegarde
    );

    boutonRestauration.addEventListener(
        "click",
        restaurerSauvegarde
    );

    console.log("Module de sauvegarde EMIX initialisé.");
}

// ============================================
// AFFICHAGE DES MESSAGES
// ============================================

function afficherMessage(message, type = "error") {

    const element = document.getElementById(
        "messageSauvegarde"
    );

    if (!element) return;

    element.textContent = message;

    element.style.color =
        type === "success" ? "#16803c" : "#dc2626";
}

// ============================================
// LECTURE DES DONNEES
// ============================================

function lireValeur(cle) {

    const valeur = localStorage.getItem(cle);

    if (valeur === null) {
        return cle === "quincaillerie_parametres"
            ? {}
            : [];
    }

    return JSON.parse(valeur);
}

function collecterDonnees() {

    const donnees = {};

    CLES_SAUVEGARDE.forEach(cle => {

        donnees[cle] = lireValeur(cle);

        if (cle === "quincaillerie_parametres") {

            if (
                donnees[cle] === null ||
                typeof donnees[cle] !== "object" ||
                Array.isArray(donnees[cle])
            ) {
                throw new Error(
                    "Paramètres de l'application invalides."
                );
            }

        } else if (!Array.isArray(donnees[cle])) {

            throw new Error(
                "Données invalides : " + cle
            );
        }
    });

    return donnees;
}

// ============================================
// CREATION DE L'OBJET DE SAUVEGARDE
// ============================================

function creerObjetSauvegarde() {

    return {
        application: NOM_APPLICATION,
        version: 1,
        dateSauvegarde: new Date().toISOString(),
        donnees: collecterDonnees()
    };
}

// ============================================
// CREATION DU FICHIER JSON
// ============================================

function creerSauvegarde() {

    if (sauvegardeEnCours) return;

    sauvegardeEnCours = true;

    const bouton = document.getElementById(
        "boutonSauvegarde"
    );

    if (bouton) bouton.disabled = true;

    try {

        const sauvegarde = creerObjetSauvegarde();

        const contenu = JSON.stringify(
            sauvegarde,
            null,
            2
        );

        const nomFichier =
            "EMIX_SAUVEGARDE_" +
            new Date().toISOString().replace(/[:.]/g, "-") +
            ".json";

        if (
            window.cordova &&
            window.cordova.file &&
            window.resolveLocalFileSystemURL
        ) {

            sauvegarderSurAndroid(
                nomFichier,
                contenu
            );

        } else {

            telechargerDansNavigateur(
                nomFichier,
                contenu
            );
        }

    } catch (erreur) {

        console.error(
            "Erreur de création de sauvegarde :",
            erreur
        );

        afficherMessage(
            "Impossible de préparer la sauvegarde : " +
            erreur.message,
            "error"
        );

        terminerSauvegarde();
    }
}

// ============================================
// SAUVEGARDE SUR ANDROID
// ============================================

function sauvegarderSurAndroid(nomFichier, contenu) {

    if (
        !cordova.file.externalDataDirectory &&
        !cordova.file.dataDirectory
    ) {

        afficherMessage(
            "Aucun dossier de sauvegarde Android disponible.",
            "error"
        );

        terminerSauvegarde();
        return;
    }

    // Dossier privé de l'application.
    // Le partage permettra d'envoyer le fichier
    // vers un emplacement accessible à l'utilisateur.

    const dossier =
        cordova.file.externalDataDirectory ||
        cordova.file.dataDirectory;

    window.resolveLocalFileSystemURL(

        dossier,

        function(repertoire) {

            repertoire.getFile(

                nomFichier,

                {
                    create: true,
                    exclusive: false
                },

                function(fichier) {

                    fichier.createWriter(

                        function(writer) {

                            writer.onerror = function(erreur) {

                                console.error(
                                    "Erreur écriture du fichier :",
                                    erreur
                                );

                                afficherMessage(
                                    "Échec de l'écriture de la sauvegarde.",
                                    "error"
                                );

                                terminerSauvegarde();
                            };

                            writer.onwriteend = function() {

                                const urlFichier =
                                    fichier.nativeURL ||
                                    fichier.toURL();

                                console.log(
                                    "Sauvegarde Android créée :",
                                    urlFichier
                                );

                                terminerSauvegarde();

                                partagerFichier(
                                    urlFichier
                                );
                            };

                            try {

                                const blob = new Blob(
                                    [contenu],
                                    {
                                        type: "application/json"
                                    }
                                );

                                writer.write(blob);

                            } catch (erreur) {

                                console.error(erreur);

                                afficherMessage(
                                    "Impossible d'écrire le fichier JSON.",
                                    "error"
                                );

                                terminerSauvegarde();
                            }
                        },

                        function(erreur) {

                            console.error(erreur);

                            afficherMessage(
                                "Impossible de créer le fichier JSON.",
                                "error"
                            );

                            terminerSauvegarde();
                        }
                    );
                },

                function(erreur) {

                    console.error(erreur);

                    afficherMessage(
                        "Impossible d'accéder au fichier de sauvegarde.",
                        "error"
                    );

                    terminerSauvegarde();
                }
            );
        },

        function(erreur) {

            console.error(erreur);

            afficherMessage(
                "Impossible d'accéder au dossier Android.",
                "error"
            );

            terminerSauvegarde();
        }
    );
}

// ============================================
// PARTAGE DU FICHIER ANDROID
// ============================================

function partagerFichier(urlFichier) {

    if (
        window.plugins &&
        window.plugins.socialsharing &&
        typeof window.plugins.socialsharing.share === "function"
    ) {

        try {

            window.plugins.socialsharing.share(

                "Voici la sauvegarde de vos données EMIX. Conservez ce fichier JSON.",

                "Sauvegarde EMIX",

                urlFichier,

                null,

                function() {

                    afficherMessage(
                        "Sauvegarde créée. Vous pouvez maintenant conserver ou partager le fichier.",
                        "success"
                    );

                    console.log("Partage Android terminé ou ouvert.");
                },

                function(erreur) {

                    console.error(
                        "Erreur de partage :",
                        erreur
                    );

                    afficherMessage(
                        "Le fichier a été créé, mais le partage a échoué. Vérifiez le plugin de partage.",
                        "error"
                    );
                }
            );

        } catch (erreur) {

            console.error(erreur);

            afficherMessage(
                "Fichier créé, mais impossible d'ouvrir le partage Android.",
                "error"
            );
        }

    } else {

        afficherMessage(
            "Sauvegarde créée dans le dossier privé de l'application. Le plugin de partage Android n'est pas installé.",
            "error"
        );
    }
}

// ============================================
// TERMINER LA SAUVEGARDE
// ============================================

function terminerSauvegarde() {

    sauvegardeEnCours = false;

    const bouton = document.getElementById(
        "boutonSauvegarde"
    );

    if (bouton) bouton.disabled = false;
}

// ============================================
// TELECHARGEMENT SUR ORDINATEUR
// ============================================

function telechargerDansNavigateur(nomFichier, contenu) {

    const fichier = new Blob(
        [contenu],
        {
            type: "application/json;charset=utf-8"
        }
    );

    const url = URL.createObjectURL(fichier);

    const lien = document.createElement("a");

    lien.href = url;
    lien.download = nomFichier;

    document.body.appendChild(lien);

    lien.click();

    lien.remove();

    setTimeout(function() {
        URL.revokeObjectURL(url);
    }, 2000);

    afficherMessage(
        "Téléchargement de la sauvegarde préparé.",
        "success"
    );

    terminerSauvegarde();
}

// ============================================
// VALIDATION DU FICHIER JSON
// ============================================

function validerSauvegarde(objet) {

    if (!objet || typeof objet !== "object") {
        return false;
    }

    // Accepter les nouvelles et anciennes sauvegardes.
    if (
        objet.application !== NOM_APPLICATION &&
        objet.application !== ANCIEN_NOM_APPLICATION &&
        objet.application !== ANCIEN_NOM_APPLICATION_EMIX
    ) {
        return false;
    }

    if (
        !Number.isInteger(objet.version) ||
        objet.version !== 1
    ) {
        return false;
    }

    if (
        !objet.donnees ||
        typeof objet.donnees !== "object" ||
        Array.isArray(objet.donnees)
    ) {
        return false;
    }

    return CLES_SAUVEGARDE.every(cle => {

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

            return valeur !== null &&
                typeof valeur === "object" &&
                !Array.isArray(valeur);
        }

        return Array.isArray(valeur);
    });
}

// ============================================
// LECTURE DU FICHIER SELECTIONNE
// ============================================

function lireFichier(file) {

    return new Promise(function(resolve, reject) {

        const lecteur = new FileReader();

        lecteur.onload = function() {
            resolve(lecteur.result);
        };

        lecteur.onerror = function() {
            reject(
                new Error("Lecture du fichier impossible.")
            );
        };

        lecteur.onabort = function() {
            reject(
                new Error("Lecture du fichier annulée.")
            );
        };

        lecteur.readAsText(file);
    });
}

// ============================================
// RESTAURATION DES ANCIENNES DONNEES
// ============================================

function restaurerAnciennesDonnees(anciennesValeurs) {

    CLES_SAUVEGARDE.forEach(cle => {

        const ancienne = anciennesValeurs[cle];

        try {

            if (ancienne === null) {
                localStorage.removeItem(cle);
            } else {
                localStorage.setItem(cle, ancienne);
            }

        } catch (erreur) {

            console.error(
                "Erreur de restauration de " + cle,
                erreur
            );
        }
    });
}

// ============================================
// RESTAURATION DE LA SAUVEGARDE
// ============================================

async function restaurerSauvegarde() {

    if (restaurationEnCours) return;

    const input = document.getElementById(
        "fichierSauvegarde"
    );

    if (!input || !input.files || !input.files[0]) {

        afficherMessage(
            "Sélectionnez d'abord un fichier JSON.",
            "error"
        );

        return;
    }

    const fichier = input.files[0];

    if (!fichier.name.toLowerCase().endsWith(".json")) {

        afficherMessage(
            "Sélectionnez un fichier JSON valide.",
            "error"
        );

        return;
    }

    restaurationEnCours = true;

    const bouton = document.getElementById(
        "boutonRestauration"
    );

    if (bouton) bouton.disabled = true;

    try {

        afficherMessage(
            "Lecture du fichier en cours...",
            "success"
        );

        const contenu = await lireFichier(fichier);

        const sauvegarde = JSON.parse(contenu);

        if (!validerSauvegarde(sauvegarde)) {

            throw new Error(
                "Le fichier de sauvegarde est invalide ou incompatible."
            );
        }

        const confirmation = confirm(

            "ATTENTION !\n\n" +

            "La restauration remplacera les données actuelles :\n\n" +

            "- Produits\n" +
            "- Clients\n" +
            "- Ventes\n" +
            "- Remboursements\n" +
            "- Mouvements de stock\n" +
            "- Paramètres\n\n" +

            "Voulez-vous vraiment continuer ?"
        );

        if (!confirmation) {

            afficherMessage(
                "Restauration annulée.",
                "error"
            );

            return;
        }

        const anciennesValeurs = {};

        CLES_SAUVEGARDE.forEach(cle => {
            anciennesValeurs[cle] =
                localStorage.getItem(cle);
        });

        try {

            CLES_SAUVEGARDE.forEach(cle => {

                localStorage.setItem(
                    cle,
                    JSON.stringify(sauvegarde.donnees[cle])
                );
            });

        } catch (erreur) {

            restaurerAnciennesDonnees(
                anciennesValeurs
            );

            throw erreur;
        }

        input.value = "";

        afficherMessage(
            "Restauration réussie. Rechargez EMIX pour afficher les données.",
            "success"
        );

    } catch (erreur) {

        console.error(
            "Erreur de restauration :",
            erreur
        );

        afficherMessage(
            erreur.message ||
            "Fichier illisible ou restauration impossible.",
            "error"
        );

    } finally {

        restaurationEnCours = false;

        if (bouton) bouton.disabled = false;
    }
}
