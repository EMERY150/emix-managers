
/* ==========================================
   EMIX MANAGER - GESTION DES VENTES
   ========================================== */

document.addEventListener("DOMContentLoaded", initialiserVentes);

let produits = [];
let ventes = [];
let lignes = [];

const CLE_PRODUITS = "quincaillerie_produits";
const CLE_VENTES = "quincaillerie_ventes";
const CLE_MOUVEMENTS = "quincaillerie_mouvements";


/* ==========================================
   INITIALISATION
   ========================================== */

function initialiserVentes() {

    chargerDonnees();

    const conteneur = document.getElementById("lignesVente");

    if (conteneur) {
        conteneur.innerHTML = "";
    }

    document.getElementById("ajouterLigne")
        ?.addEventListener("click", ajouterLigne);

    document.getElementById("enregistrerVente")
        ?.addEventListener("click", enregistrerVente);

    document.getElementById("nouvelleVente")
        ?.addEventListener("click", reinitialiserVente);

    document.getElementById("modePaiement")
        ?.addEventListener("change", changerModePaiement);

    document.getElementById("montantPaye")
        ?.addEventListener("input", calculerTotal);

    document.getElementById("rechercheVente")
        ?.addEventListener("input", afficherHistoriqueVentes);

    ajouterLigne();

    changerModePaiement();

    afficherHistoriqueVentes();

}


/* ==========================================
   LECTURE DES DONNEES
   ========================================== */

function lireDonnees(cle) {

    try {

        const donnees = JSON.parse(localStorage.getItem(cle));

        return Array.isArray(donnees) ? donnees : [];

    } catch (erreur) {

        console.error("Erreur de lecture :", cle, erreur);

        return [];

    }

}


function chargerDonnees() {

    produits = lireDonnees(CLE_PRODUITS);

    ventes = lireDonnees(CLE_VENTES);

}


/* ==========================================
   SAUVEGARDE TRANSACTIONNELLE
   ========================================== */

function restaurerValeur(cle, valeur) {

    try {

        if (valeur === null) {

            localStorage.removeItem(cle);

        } else {

            localStorage.setItem(cle, valeur);

        }

    } catch (erreur) {

        console.error("Erreur de restauration :", erreur);

    }

}


function sauvegarderTransaction(
    produitsModifies,
    ventesModifiees,
    mouvements
) {

    const anciennesValeurs = {

        produits: localStorage.getItem(CLE_PRODUITS),

        ventes: localStorage.getItem(CLE_VENTES),

        mouvements: localStorage.getItem(CLE_MOUVEMENTS)

    };


    try {

        localStorage.setItem(
            CLE_PRODUITS,
            JSON.stringify(produitsModifies)
        );

        localStorage.setItem(
            CLE_VENTES,
            JSON.stringify(ventesModifiees)
        );

        localStorage.setItem(
            CLE_MOUVEMENTS,
            JSON.stringify(mouvements)
        );


        produits = produitsModifies;

        ventes = ventesModifiees;

        return true;


    } catch (erreur) {

        restaurerValeur(
            CLE_PRODUITS,
            anciennesValeurs.produits
        );

        restaurerValeur(
            CLE_VENTES,
            anciennesValeurs.ventes
        );

        restaurerValeur(
            CLE_MOUVEMENTS,
            anciennesValeurs.mouvements
        );

        console.error("Erreur de sauvegarde :", erreur);

        return false;

    }

}


/* ==========================================
   OUTILS
   ========================================== */

function echapperHTML(valeur) {

    return String(valeur ?? "").replace(/[&<>"']/g, caractere => ({

        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"

    })[caractere]);

}


function formaterArgent(montant) {

    return (Number(montant) || 0).toLocaleString("fr-FR") + " FBu";

}


function formaterDate(date) {

    const valeur = new Date(date);

    return isNaN(valeur.getTime())
        ? "-"
        : valeur.toLocaleString("fr-FR");

}


function afficherMessage(message, type = "success") {

    const element = document.getElementById("venteMessage");

    if (!element) return;

    element.textContent = message;

    element.className = "vente-message " + type;

}


/* ==========================================
   AJOUT D'UNE LIGNE DE PRODUIT
   ========================================== */

/* ============================================
   PRODUITS PERIMES (pharmacie, restaurant...)
   ============================================ */

function produitEstPerime(produit) {

    const date = String(produit?.attributs?.peremption || "");

    const morceaux = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);

    if (!morceaux) {
        return false;
    }

    const limite = new Date(
        Number(morceaux[1]),
        Number(morceaux[2]) - 1,
        Number(morceaux[3])
    );

    const maintenant = new Date();

    const aujourdhui = new Date(
        maintenant.getFullYear(),
        maintenant.getMonth(),
        maintenant.getDate()
    );

    return limite.getTime() < aujourdhui.getTime();

}

function ajouterLigne() {

    const conteneur = document.getElementById("lignesVente");

    if (!conteneur) return;


    const ligne = {

        id: Date.now() + Math.random(),

        produitId: "",

        quantite: 1,

        prix: 0

    };


    lignes.push(ligne);


    const tr = document.createElement("tr");

    tr.dataset.id = String(ligne.id);


    tr.innerHTML = `

        <td>

            <div class="vente-produit-tools">
                <input type="search" class="recherche-produit-vente" placeholder="Rechercher un produit..." aria-label="Rechercher un produit">
                <select class="tri-produit-vente" aria-label="Trier les produits">
                    <option value="az">Trier : A à Z</option>
                    <option value="za">Trier : Z à A</option>
                </select>
            </div>
            <select class="produit-select">
                <option value="">Sélectionner un produit</option>
            </select>

        </td>


        <td>

            <input
                type="number"
                class="quantite-ligne"
                min="1"
                step="1"
                value="1"
            >

        </td>


        <td>

            <input
                type="number"
                class="prix-ligne"
                min="1"
                step="1"
                value="0"
            >

        </td>


        <td>

            <strong class="sous-total">0 FBu</strong>

        </td>


        <td>

            <button
                type="button"
                class="supprimer-ligne vente-btn danger"
            >
                Supprimer
            </button>

        </td>

    `;


    conteneur.appendChild(tr);

    // Recherche instantanée et tri alphabétique dans la sélection des produits.
    const selectProduit = tr.querySelector(".produit-select");
    const rechercheProduit = tr.querySelector(".recherche-produit-vente");
    const triProduit = tr.querySelector(".tri-produit-vente");
    const activitesVente = [
        ["pharmacie", "💊 Pharmacie"],
        ["boutique", "🛍️ Boutique"],
        ["quincaillerie", "🔧 Quincaillerie"],
        ["restaurant", "🍽️ Restaurant"],
        ["bar", "🍺 Bar / Cabaret"],
        ["non_classe", "📦 Produits non classés"]
    ];

    function remplirProduitsVente() {
        const valeurAvantFiltre = selectProduit.value;
        const terme = String(rechercheProduit.value || "").trim().toLocaleLowerCase();
        const ordre = triProduit.value;
        selectProduit.innerHTML = '<option value="">Sélectionner un produit</option>';

        activitesVente.forEach(([type, libelle]) => {
            const groupe = produits.filter(p => {
                const activite = ["pharmacie", "boutique", "quincaillerie", "restaurant", "bar"].includes(p.typeActivite) ? p.typeActivite : "non_classe";
                return activite === type && String(p.nom || "").toLocaleLowerCase().includes(terme);
            }).sort((a, b) => {
                const comparaison = String(a.nom || "").localeCompare(String(b.nom || ""), "fr", {sensitivity:"base", numeric:true});
                return ordre === "za" ? -comparaison : comparaison;
            });
            if (!groupe.length) return;
            const optgroup = document.createElement("optgroup");
            optgroup.label = libelle;
            groupe.forEach(produit => {
                const option = document.createElement("option");
                option.value = String(produit.id);
                option.textContent = `${produit.nom} - Stock : ${Number(produit.quantite) || 0}${produitEstPerime(produit) ? " (PÉRIMÉ)" : ""}`;
                optgroup.appendChild(option);
            });
            selectProduit.appendChild(optgroup);
        });
        if (valeurAvantFiltre && [...selectProduit.options].some(o => o.value === valeurAvantFiltre)) {
            selectProduit.value = valeurAvantFiltre;
        }
    }

    rechercheProduit.addEventListener("input", remplirProduitsVente);
    triProduit.addEventListener("change", remplirProduitsVente);
    remplirProduitsVente();

    selectProduit
        .addEventListener("change", function () {

            const produit = produits.find(
                p => String(p.id) === this.value
            );

            if (produit) {

                tr.querySelector(".prix-ligne").value =
                    Number(produit.prixVente) || 0;

            }

            actualiserLigne(ligne.id);

        });


    tr.querySelector(".quantite-ligne")
        .addEventListener("input", function () {

            actualiserLigne(ligne.id);

        });


    tr.querySelector(".prix-ligne")
        .addEventListener("input", function () {

            actualiserLigne(ligne.id);

        });


    tr.querySelector(".supprimer-ligne")
        .addEventListener("click", function () {

            lignes = lignes.filter(l => l.id !== ligne.id);

            tr.remove();

            calculerTotal();

        });


    calculerTotal();

}


/* ==========================================
   ACTUALISATION D'UNE LIGNE
   ========================================== */

function actualiserLigne(id) {

    const ligne = lignes.find(l => l.id === id);

    const tr = [...document.querySelectorAll("#lignesVente tr")]
        .find(element => element.dataset.id === String(id));


    if (!ligne || !tr) return;


    ligne.produitId = tr.querySelector(".produit-select").value;


    ligne.quantite = Number(
        tr.querySelector(".quantite-ligne").value
    ) || 0;


    ligne.prix = Number(
        tr.querySelector(".prix-ligne").value
    ) || 0;


    const sousTotal = ligne.quantite * ligne.prix;


    tr.querySelector(".sous-total").textContent =
        formaterArgent(sousTotal);


    calculerTotal();

}


/* ==========================================
   CALCUL DU TOTAL
   ========================================== */

function calculerTotal() {

    const total = lignes.reduce(function (somme, ligne) {

        return somme + ligne.quantite * ligne.prix;

    }, 0);


    const mode = document.getElementById("modePaiement")?.value;

    const champPaye = document.getElementById("montantPaye");


    if (mode === "cash" && champPaye) {

        champPaye.value = total;

    }


    const montantPaye = Number(champPaye?.value) || 0;

    const reste = Math.max(0, total - montantPaye);


    const totalElement = document.getElementById("montantTotal");

    const payeElement = document.getElementById("montantPayeAffiche");

    const resteElement = document.getElementById("resteAPayer");


    if (totalElement) {

        totalElement.textContent = formaterArgent(total);

    }

    if (payeElement) {

        payeElement.textContent = formaterArgent(montantPaye);

    }

    if (resteElement) {

        resteElement.textContent = formaterArgent(reste);

    }


    return total;

}


/* ==========================================
   MODE DE PAIEMENT
   ========================================== */

function changerModePaiement() {

    const mode = document.getElementById("modePaiement")?.value;

    const montant = document.getElementById("montantPaye");

    const information = document.getElementById("informationPaiement");


    if (!montant) return;


    if (mode === "cash") {

        montant.readOnly = true;

        if (information) {

            information.textContent =
                "Le paiement au comptant doit être intégral.";

        }

    } else {

        montant.readOnly = false;

        if (information) {

            information.textContent =
                "Indiquez le montant déjà payé. Le reste sera enregistré comme dette.";

        }

    }


    calculerTotal();

}


/* ==========================================
   NUMERO DE VENTE
   ========================================== */

function genererNumeroVente() {

    const date = new Date();

    const prefixe = "VTE-" +

        date.getFullYear() +

        String(date.getMonth() + 1).padStart(2, "0") +

        String(date.getDate()).padStart(2, "0");


    const nombre = ventes.filter(v =>

        String(v.numero || "").startsWith(prefixe)

    ).length + 1;


    return prefixe + "-" + String(nombre).padStart(3, "0");

}


/* ==========================================
   ENREGISTREMENT DE LA VENTE
   ========================================== */

function enregistrerVente() {

    chargerDonnees();


    if (lignes.length === 0) {

        afficherMessage(
            "Ajoutez au moins un produit.",
            "error"
        );

        return;

    }


    const mode = document.getElementById("modePaiement").value;

    const nomClient = document.getElementById("nomClient").value.trim();

    const telephone = document.getElementById("telephoneClient").value.trim();


    const total = calculerTotal();


    const montantPaye = mode === "cash"

        ? total

        : Number(document.getElementById("montantPaye").value);


    /* VALIDATION DU TOTAL */

    if (!Number.isSafeInteger(total) || total <= 0) {

        afficherMessage(
            "Le montant total doit être un nombre entier positif.",
            "error"
        );

        return;

    }


    /* CLIENT OBLIGATOIRE POUR LE CREDIT */

    if (mode === "credit" && !nomClient) {

        afficherMessage(
            "Le nom du client est obligatoire pour une vente à crédit.",
            "error"
        );

        return;

    }


    /* VALIDATION DU PAIEMENT */

    if (
        !Number.isSafeInteger(montantPaye) ||
        montantPaye < 0 ||
        montantPaye > total
    ) {

        afficherMessage(
            "Vérifiez le montant payé.",
            "error"
        );

        return;

    }


    if (mode === "cash" && montantPaye !== total) {

        afficherMessage(
            "Le paiement comptant doit être intégral.",
            "error"
        );

        return;

    }


    /* ======================================
       VERIFICATION DES PRODUITS
       ====================================== */

    const quantitesDemandees = {};


    for (const ligne of lignes) {

        if (
            !ligne.produitId ||
            !Number.isSafeInteger(ligne.quantite) ||
            ligne.quantite <= 0 ||
            !Number.isSafeInteger(ligne.prix) ||
            ligne.prix <= 0
        ) {

            afficherMessage(
                "Vérifiez les produits, quantités et prix.",
                "error"
            );

            return;

        }


        const produit = produits.find(

            p => String(p.id) === String(ligne.produitId)

        );


        if (!produit) {

            afficherMessage(
                "Un produit sélectionné est introuvable.",
                "error"
            );

            return;

        }


        const idProduit = String(produit.id);


        quantitesDemandees[idProduit] =

            (quantitesDemandees[idProduit] || 0) + ligne.quantite;

    }


    /* ======================================
       VERIFICATION DU STOCK DISPONIBLE
       ====================================== */

    for (const idPerime in quantitesDemandees) {

        const produitPerime = produits.find(
            p => String(p.id) === idPerime
        );

        if (produitPerime && produitEstPerime(produitPerime)) {

            afficherMessage(
                "Produit périmé : " + produitPerime.nom +
                ". La vente est impossible.",
                "error"
            );

            return;

        }

    }

    for (const id in quantitesDemandees) {

        const produit = produits.find(

            p => String(p.id) === id

        );


        if (
            !produit ||
            quantitesDemandees[id] > Number(produit.quantite)
        ) {

            afficherMessage(

                "Stock insuffisant pour " +
                (produit?.nom || "un produit") +
                ". Disponible : " +
                (produit?.quantite ?? 0),

                "error"

            );

            return;

        }

    }


    /* ======================================
       PREPARATION DE LA VENTE
       ====================================== */

    const dateVente = new Date().toISOString();

    const numeroVente = genererNumeroVente();

    const reste = total - montantPaye;


    const details = lignes.map(function (ligne) {

        const produit = produits.find(

            p => String(p.id) === String(ligne.produitId)

        );


        const prixAchat = Number(produit.prixAchat) || 0;


        return {

            produitId: produit.id,

            typeActivite: (["pharmacie", "boutique", "quincaillerie", "restaurant", "bar"].includes(produit.typeActivite)
                ? produit.typeActivite : "non_classe"),

            code: produit.code || "",

            nom: produit.nom,

            unite: produit.unite || "",

            quantite: ligne.quantite,

            prixUnitaire: ligne.prix,

            prixAchat: prixAchat,

            sousTotal: ligne.quantite * ligne.prix,

            coutTotal: prixAchat * ligne.quantite,

            benefice: (ligne.prix - prixAchat) * ligne.quantite

        };

    });


    const nouvelleVente = {

        id: Date.now(),

        numero: numeroVente,

        date: dateVente,

        client: nomClient || "Client comptant",

        telephone: telephone,

        modePaiement: mode,

        montantTotal: total,

        montantPaye: montantPaye,

        resteAPayer: reste,

        statut: reste === 0

            ? "payee"

            : montantPaye > 0

                ? "partielle"

                : "non_payee",

        details: details

    };


    /* ======================================
       MISE A JOUR DU STOCK
       ====================================== */

    const produitsModifies = produits.map(function (produit) {

        const quantiteVendue =

            quantitesDemandees[String(produit.id)] || 0;


        if (quantiteVendue === 0) {

            return produit;

        }


        return {

            ...produit,

            quantite: Number(produit.quantite) - quantiteVendue

        };

    });


    /* ======================================
       ENREGISTREMENT DES MOUVEMENTS
       ====================================== */

    const mouvements = lireDonnees(CLE_MOUVEMENTS);


    details.forEach(function (detail) {

        const ancienProduit = produits.find(

            p => String(p.id) === String(detail.produitId)

        );


        const nouveauProduit = produitsModifies.find(

            p => String(p.id) === String(detail.produitId)

        );


        mouvements.push({

            id: Date.now() + Math.random(),

            produitId: detail.produitId,

            produitNom: detail.nom,

            codeProduit: detail.code,

            type: "sortie",

            quantite: detail.quantite,

            ancienneQuantite: Number(ancienProduit.quantite),

            nouvelleQuantite: Number(nouveauProduit.quantite),

            motif: "Vente " + numeroVente,

            date: dateVente

        });

    });


    /* ======================================
       CONFIRMATION
       ====================================== */

    const confirmation = confirm(

        "Confirmer la vente " + numeroVente + " ?\n\n" +

        "Total : " + formaterArgent(total) + "\n" +

        "Payé : " + formaterArgent(montantPaye) + "\n" +

        "Reste : " + formaterArgent(reste)

    );


    if (!confirmation) return;


    const ventesModifiees = [...ventes, nouvelleVente];


    /* ======================================
       SAUVEGARDE
       ====================================== */

    if (!sauvegarderTransaction(

        produitsModifies,

        ventesModifiees,

        mouvements

    )) {

        afficherMessage(
            "Erreur : la vente n'a pas été sauvegardée.",
            "error"
        );

        return;

    }


    /* ======================================
       RECU ET FINALISATION
       ====================================== */

    afficherRecu(nouvelleVente);

    reinitialiserVente();

    afficherHistoriqueVentes();


    afficherMessage(

        reste > 0

            ? "Vente enregistrée. Le reste est enregistré comme dette."

            : "Vente enregistrée avec succès.",

        "success"

    );

}


/* ==========================================
   REINITIALISATION DE LA VENTE
   ========================================== */

function reinitialiserVente() {

    document.getElementById("nomClient").value = "";

    document.getElementById("telephoneClient").value = "";

    document.getElementById("modePaiement").value = "cash";

    document.getElementById("montantPaye").value = "0";


    document.getElementById("lignesVente").innerHTML = "";


    lignes = [];


    chargerDonnees();

    ajouterLigne();

    changerModePaiement();

}


/* ==========================================
   HISTORIQUE DES VENTES
   ========================================== */

function afficherHistoriqueVentes() {

    const tableau = document.getElementById("historiqueVentes");

    if (!tableau) return;


    const recherche = (

        document.getElementById("rechercheVente")?.value || ""

    ).toLowerCase().trim();


    const resultats = [...ventes]

        .filter(function (vente) {

            return (

                String(vente.numero || "").toLowerCase().includes(recherche) ||

                String(vente.client || "").toLowerCase().includes(recherche) ||

                String(vente.telephone || "").toLowerCase().includes(recherche)

            );

        })

        .sort(function (a, b) {

            return new Date(b.date) - new Date(a.date);

        });


    if (resultats.length === 0) {

        tableau.innerHTML = `

            <tr>

                <td colspan="8" class="vente-empty">

                    Aucune vente trouvée.

                </td>

            </tr>

        `;

        return;

    }


    tableau.innerHTML = resultats.map(function (vente) {


        const statut = vente.statut === "payee"

            ? "Payée"

            : vente.statut === "partielle"

                ? "Partiellement payée"

                : "Non payée";


        const classe = vente.statut === "payee"

            ? "vente-payee"

            : vente.statut === "partielle"

                ? "vente-partielle"

                : "vente-impayee";


        return `

            <tr>

                <td>${echapperHTML(vente.numero)}</td>

                <td>${echapperHTML(formaterDate(vente.date))}</td>

                <td>${echapperHTML(vente.client)}</td>

                <td>${formaterArgent(vente.montantTotal)}</td>

                <td>${formaterArgent(vente.montantPaye)}</td>

                <td>${formaterArgent(vente.resteAPayer)}</td>

                <td>

                    <span class="vente-badge ${classe}">

                        ${statut}

                    </span>

                </td>

                <td>

                    <button
                        type="button"
                        class="vente-btn"
                        onclick="imprimerRecuParId(${Number(vente.id)})"
                    >
                        Reçu
                    </button>

                </td>

            </tr>

        `;

    }).join("");

}


/* ==========================================
   IMPRESSION DU RECU
   ========================================== */

function imprimerRecuParId(id) {

    const vente = ventes.find(

        v => Number(v.id) === Number(id)

    );


    if (vente) {

        afficherRecu(vente);

    }

}


function afficherRecu(vente) {

    const zone = document.getElementById("zoneRecu");

    if (!zone) return;


    zone.innerHTML = `

        <div class="recu-impression">

            <h2>EMIX MANAGER</h2>

            <h3>REÇU DE VENTE</h3>


            <p>

                <strong>Numéro :</strong>

                ${echapperHTML(vente.numero)}

            </p>


            <p>

                <strong>Date :</strong>

                ${echapperHTML(formaterDate(vente.date))}

            </p>


            <p>

                <strong>Client :</strong>

                ${echapperHTML(vente.client)}

            </p>


            <p>

                <strong>Téléphone :</strong>

                ${echapperHTML(vente.telephone || "-")}

            </p>


            <hr>


            <table>

                <thead>

                    <tr>

                        <th>Produit</th>

                        <th>Qté</th>

                        <th>Prix</th>

                        <th>Total</th>

                    </tr>

                </thead>


                <tbody>

                    ${(vente.details || []).map(function (detail) {

                        return `

                            <tr>

                                <td>${echapperHTML(detail.nom)}</td>

                                <td>${Number(detail.quantite)}</td>

                                <td>${formaterArgent(detail.prixUnitaire)}</td>

                                <td>${formaterArgent(detail.sousTotal)}</td>

                            </tr>

                        `;

                    }).join("")}

                </tbody>

            </table>


            <hr>


            <p>

                <strong>Total :</strong>

                ${formaterArgent(vente.montantTotal)}

            </p>


            <p>

                <strong>Payé :</strong>

                ${formaterArgent(vente.montantPaye)}

            </p>


            <p>

                <strong>Reste :</strong>

                ${formaterArgent(vente.resteAPayer)}

            </p>


            <p>

                <strong>Statut :</strong>

                ${echapperHTML(vente.statut)}

            </p>


            <hr>


            <p>Merci pour votre confiance !</p>

        </div>

    `;


    window.print();

}
