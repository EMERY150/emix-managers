
document.addEventListener("DOMContentLoaded", initialiserVentes);

let produits = [];
let ventes = [];
let lignes = [];

// ======================================
// INITIALISATION
// ======================================

function initialiserVentes() {
    chargerDonnees();

    document.getElementById("ajouterLigne")
        ?.addEventListener("click", ajouterLigne);

    document.getElementById("enregistrerVente")
        ?.addEventListener("click", enregistrerVente);

    document.getElementById("nouvelleVente")
        ?.addEventListener("click", reinitialiserVente);

    document.getElementById("modePaiement")
        ?.addEventListener("change", changerModePaiement);

    document.getElementById("rechercheVente")
        ?.addEventListener("input", afficherHistoriqueVentes);

    ajouterLigne();
    changerModePaiement();
    afficherHistoriqueVentes();
}

// ======================================
// LECTURE DES DONNEES
// ======================================

function lireDonnees(cle) {
    try {
        const donnees = JSON.parse(localStorage.getItem(cle));
        return Array.isArray(donnees) ? donnees : [];
    } catch (erreur) {
        console.error(erreur);
        return [];
    }
}

function chargerDonnees() {
    produits = lireDonnees("quincaillerie_produits");
    ventes = lireDonnees("quincaillerie_ventes");
}

function sauvegarderTransaction(produitsModifies, ventesModifiees, mouvements) {
    const anciennesValeurs = {
        produits: localStorage.getItem("quincaillerie_produits"),
        ventes: localStorage.getItem("quincaillerie_ventes"),
        mouvements: localStorage.getItem("quincaillerie_mouvements")
    };

    try {
        localStorage.setItem(
            "quincaillerie_produits",
            JSON.stringify(produitsModifies)
        );

        localStorage.setItem(
            "quincaillerie_ventes",
            JSON.stringify(ventesModifiees)
        );

        localStorage.setItem(
            "quincaillerie_mouvements",
            JSON.stringify(mouvements)
        );

        produits = produitsModifies;
        ventes = ventesModifiees;

        return true;

    } catch (erreur) {
        restaurerValeur("quincaillerie_produits", anciennesValeurs.produits);
        restaurerValeur("quincaillerie_ventes", anciennesValeurs.ventes);
        restaurerValeur("quincaillerie_mouvements", anciennesValeurs.mouvements);

        console.error("Erreur de sauvegarde :", erreur);
        return false;
    }
}

function restaurerValeur(cle, ancienneValeur) {
    try {
        if (ancienneValeur === null) {
            localStorage.removeItem(cle);
        } else {
            localStorage.setItem(cle, ancienneValeur);
        }
    } catch (erreur) {
        console.error("Erreur de restauration :", erreur);
    }
}

// ======================================
// OUTILS
// ======================================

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

    if (isNaN(valeur.getTime())) return "-";

    return valeur.toLocaleString("fr-FR");
}

function afficherMessage(message, type = "success") {
    const element = document.getElementById("venteMessage");

    if (!element) return;

    element.textContent = message;
    element.className = "message " + type;
}

// ======================================
// AJOUT D'UNE LIGNE
// ======================================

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

    const bloc = document.createElement("div");
    bloc.className = "ligne-vente";
    bloc.dataset.id = ligne.id;

    bloc.innerHTML = `
        <div class="ligne-champ">
            <label>Produit</label>
            <select class="produit-select">
                <option value="">Sélectionner un produit</option>
                ${produits.map(p => `
                    <option value="${echapperHTML(p.id)}">
                        ${echapperHTML(p.nom)} -
                        Stock : ${Number(p.quantite) || 0}
                    </option>
                `).join("")}
            </select>
        </div>

        <div class="ligne-champ">
            <label>Quantité</label>
            <input type="number" class="quantite-ligne"
                   min="1" step="1" value="1">
        </div>

        <div class="ligne-champ">
            <label>Prix unitaire</label>
            <input type="number" class="prix-ligne"
                   min="0" step="1" value="0">
        </div>

        <div class="ligne-champ">
            <label>Sous-total</label>
            <strong class="sous-total">0 FBu</strong>
        </div>

        <button type="button" class="supprimer-ligne">
            Supprimer
        </button>
    `;

    conteneur.appendChild(bloc);

    bloc.querySelector(".produit-select")
        .addEventListener("change", function() {
            const produit = produits.find(
                p => String(p.id) === this.value
            );

            const prix = bloc.querySelector(".prix-ligne");

            if (produit) {
                prix.value = Number(produit.prixVente) || 0;
            }

            actualiserLigne(ligne.id);
        });

    bloc.querySelector(".quantite-ligne")
        .addEventListener("input", () => actualiserLigne(ligne.id));

    bloc.querySelector(".prix-ligne")
        .addEventListener("input", () => actualiserLigne(ligne.id));

    bloc.querySelector(".supprimer-ligne")
        .addEventListener("click", function() {
            lignes = lignes.filter(l => l.id !== ligne.id);
            bloc.remove();
            calculerTotal();
        });

    calculerTotal();
}

// ======================================
// ACTUALISATION DES LIGNES
// ======================================

function actualiserLigne(id) {
    const ligne = lignes.find(l => l.id === id);
    const bloc = document.querySelector(
        `.ligne-vente[data-id="${id}"]`
    );

    if (!ligne || !bloc) return;

    ligne.produitId = bloc.querySelector(".produit-select").value;
    ligne.quantite = Number(
        bloc.querySelector(".quantite-ligne").value
    ) || 0;

    ligne.prix = Number(
        bloc.querySelector(".prix-ligne").value
    ) || 0;

    const sousTotal = ligne.quantite * ligne.prix;

    bloc.querySelector(".sous-total").textContent =
        formaterArgent(sousTotal);

    calculerTotal();
}

// ======================================
// CALCUL DU TOTAL
// ======================================

function calculerTotal() {
    const total = lignes.reduce((somme, ligne) => {
        return somme + (
            (Number(ligne.quantite) || 0) *
            (Number(ligne.prix) || 0)
        );
    }, 0);

    const mode = document.getElementById("modePaiement")?.value;
    const montantPaye = Number(
        document.getElementById("montantPaye")?.value
    ) || 0;

    const reste = Math.max(0, total - montantPaye);

    document.getElementById("montantTotal").textContent =
        formaterArgent(total);

    document.getElementById("montantPayeAffiche").textContent =
        formaterArgent(montantPaye);

    document.getElementById("resteAPayer").textContent =
        formaterArgent(reste);

    return total;
}

// ======================================
// MODE DE PAIEMENT
// ======================================

function changerModePaiement() {
    const mode = document.getElementById("modePaiement")?.value;
    const montant = document.getElementById("montantPaye");
    const information = document.getElementById("informationPaiement");

    if (!montant) return;

    if (mode === "cash") {
        montant.readOnly = true;
        montant.value = calculerTotal();

        if (information) {
            information.textContent =
                "Le paiement au comptant doit être intégral.";
        }
    } else {
        montant.readOnly = false;

        if (information) {
            information.textContent =
                "Indiquez le montant déjà payé par le client.";
        }
    }

    calculerTotal();
}

// ======================================
// NUMERO DE VENTE
// ======================================

function genererNumeroVente() {
    const date = new Date();

    const annee = date.getFullYear();
    const mois = String(date.getMonth() + 1).padStart(2, "0");
    const jour = String(date.getDate()).padStart(2, "0");

    const prefixe = `VTE-${annee}${mois}${jour}`;

    const nombre = ventes.filter(v =>
        String(v.numero || "").startsWith(prefixe)
    ).length + 1;

    return `${prefixe}-${String(nombre).padStart(3, "0")}`;
}

// ======================================
// ENREGISTREMENT D'UNE VENTE
// ======================================

function enregistrerVente() {
    chargerDonnees();

    if (lignes.length === 0) {
        afficherMessage("Ajoutez au moins un produit.", "error");
        return;
    }

    const mode = document.getElementById("modePaiement").value;
    const nomClient = document.getElementById("nomClient").value.trim();
    const telephone = document.getElementById("telephoneClient").value.trim();

    const total = lignes.reduce((somme, ligne) => {
        return somme + ligne.quantite * ligne.prix;
    }, 0);

    const montantPaye = mode === "cash"
        ? total
        : Number(document.getElementById("montantPaye").value);

    if (!Number.isFinite(total) || total <= 0) {
        afficherMessage("Le montant total est invalide.", "error");
        return;
    }

    if (mode === "credit" && !nomClient) {
        afficherMessage("Le nom du client est obligatoire pour une vente à crédit.", "error");
        return;
    }

    if (!Number.isFinite(montantPaye) ||
        montantPaye < 0 ||
        montantPaye > total) {
        afficherMessage("Vérifiez le montant payé.", "error");
        return;
    }

    if (mode === "cash" && montantPaye !== total) {
        afficherMessage("Le paiement comptant doit être intégral.", "error");
        return;
    }

    // Vérification des quantités cumulées
    const quantitesDemandees = {};

    for (const ligne of lignes) {
        if (!ligne.produitId ||
            !Number.isInteger(ligne.quantite) ||
            ligne.quantite <= 0 ||
            !Number.isFinite(ligne.prix) ||
            ligne.prix <= 0) {
            afficherMessage("Vérifiez les produits, quantités et prix.", "error");
            return;
        }

        const produit = produits.find(
            p => String(p.id) === String(ligne.produitId)
        );

        if (!produit) {
            afficherMessage("Un produit sélectionné n'existe plus.", "error");
            return;
        }

        quantitesDemandees[ligne.produitId] =
            (quantitesDemandees[ligne.produitId] || 0) +
            ligne.quantite;
    }

    for (const id in quantitesDemandees) {
        const produit = produits.find(
            p => String(p.id) === String(id)
        );

        if (quantitesDemandees[id] > Number(produit.quantite)) {
            afficherMessage(
                `Stock insuffisant pour ${produit.nom}. Disponible : ${produit.quantite}`,
                "error"
            );
            return;
        }
    }

    const dateVente = new Date().toISOString();
    const numeroVente = genererNumeroVente();
    const reste = total - montantPaye;

    const details = lignes.map(ligne => {
        const produit = produits.find(
            p => String(p.id) === String(ligne.produitId)
        );

        const prixAchat = Number(produit.prixAchat) || 0;
        const coutTotal = prixAchat * ligne.quantite;

        return {
            produitId: produit.id,
            code: produit.code || "",
            nom: produit.nom,
            unite: produit.unite || "",
            quantite: ligne.quantite,
            prixUnitaire: ligne.prix,
            prixAchat: prixAchat,
            sousTotal: ligne.quantite * ligne.prix,
            coutTotal: coutTotal,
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
        statut: reste === 0 ? "payee" :
            montantPaye > 0 ? "partielle" : "non_payee",
        details: details
    };

    const produitsModifies = produits.map(produit => {
        const quantiteVendue =
            quantitesDemandees[produit.id] || 0;

        if (quantiteVendue === 0) return produit;

        return {
            ...produit,
            quantite: Number(produit.quantite) - quantiteVendue
        };
    });

    const mouvements = lireDonnees("quincaillerie_mouvements");

    details.forEach(detail => {
        const produit = produits.find(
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
            ancienneQuantite: Number(produit.quantite),
            nouvelleQuantite: Number(nouveauProduit.quantite),
            motif: "Vente " + numeroVente,
            date: dateVente
        });
    });

    const ventesModifiees = [...ventes, nouvelleVente];

    const confirmation = confirm(
        `Confirmer la vente ${numeroVente} ?\n\n` +
        `Total : ${formaterArgent(total)}\n` +
        `Payé : ${formaterArgent(montantPaye)}\n` +
        `Reste : ${formaterArgent(reste)}`
    );

    if (!confirmation) return;

    if (!sauvegarderTransaction(
        produitsModifies,
        ventesModifiees,
        mouvements
    )) {
        afficherMessage("Erreur : la vente n'a pas été sauvegardée.", "error");
        return;
    }

    afficherMessage("Vente enregistrée avec succès.");

    afficherRecu(nouvelleVente);
    reinitialiserVente();
    afficherHistoriqueVentes();
}

// ======================================
// NOUVELLE VENTE
// ======================================

function reinitialiserVente() {
    document.getElementById("nomClient").value = "";
    document.getElementById("telephoneClient").value = "";
    document.getElementById("montantPaye").value = "";

    document.getElementById("lignesVente").innerHTML = "";

    lignes = [];

    chargerDonnees();
    ajouterLigne();
    changerModePaiement();

    afficherMessage("");
}

// ======================================
// HISTORIQUE DES VENTES
// ======================================

function afficherHistoriqueVentes() {
    const tableau = document.getElementById("historiqueVentes");

    if (!tableau) return;

    const recherche = (
        document.getElementById("rechercheVente")?.value || ""
    ).toLowerCase();

    const resultats = [...ventes]
        .filter(vente => {
            return (
                String(vente.numero || "").toLowerCase().includes(recherche) ||
                String(vente.client || "").toLowerCase().includes(recherche)
            );
        })
        .sort((a, b) =>
            new Date(b.date) - new Date(a.date)
        );

    if (resultats.length === 0) {
        tableau.innerHTML = `
            <tr>
                <td colspan="7">Aucune vente trouvée.</td>
            </tr>
        `;
        return;
    }

    tableau.innerHTML = resultats.map(vente => `
        <tr>
            <td>${echapperHTML(vente.numero)}</td>
            <td>${echapperHTML(formaterDate(vente.date))}</td>
            <td>${echapperHTML(vente.client)}</td>
            <td>${formaterArgent(vente.montantTotal)}</td>
            <td>${formaterArgent(vente.montantPaye)}</td>
            <td>${formaterArgent(vente.resteAPayer)}</td>
            <td>
                <button type="button"
                    onclick="imprimerRecuParId(${Number(vente.id)})">
                    Reçu
                </button>
            </td>
        </tr>
    `).join("");
}

// ======================================
// IMPRESSION DU RECU
// ======================================

function imprimerRecuParId(id) {
    const vente = ventes.find(v => Number(v.id) === Number(id));

    if (vente) afficherRecu(vente);
}

function afficherRecu(vente) {
    const zone = document.getElementById("zoneRecu");

    if (!zone) return;

    zone.innerHTML = `
        <div class="recu-impression">
            <h2>QUINCAILLERIE MANAGER</h2>
            <h3>REÇU DE VENTE</h3>

            <p><strong>Numéro :</strong> ${echapperHTML(vente.numero)}</p>
            <p><strong>Date :</strong> ${echapperHTML(formaterDate(vente.date))}</p>
            <p><strong>Client :</strong> ${echapperHTML(vente.client)}</p>
            <p><strong>Téléphone :</strong> ${echapperHTML(vente.telephone || "-")}</p>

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
                    ${(vente.details || []).map(detail => `
                        <tr>
                            <td>${echapperHTML(detail.nom)}</td>
                            <td>${Number(detail.quantite)}</td>
                            <td>${formaterArgent(detail.prixUnitaire)}</td>
                            <td>${formaterArgent(detail.sousTotal)}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>

            <hr>

            <p><strong>Total :</strong> ${formaterArgent(vente.montantTotal)}</p>
            <p><strong>Payé :</strong> ${formaterArgent(vente.montantPaye)}</p>
            <p><strong>Reste :</strong> ${formaterArgent(vente.resteAPayer)}</p>

            <p><strong>Statut :</strong> ${echapperHTML(vente.statut)}</p>

            <hr>
            <p>Merci pour votre confiance !</p>
        </div>
    `;

    window.print();
}
