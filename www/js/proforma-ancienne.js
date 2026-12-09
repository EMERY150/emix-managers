
'use strict';

console.log("EMIX PROFORMA VERSION 17H30 - MODELE ORIGINAL");

const PF_KEY = 'emix_proformas';
const $ = id => document.getElementById(id);

/* =========================================
   PARAMETRES
========================================= */

const lireParams = () => {
    try {
        return JSON.parse(
            localStorage.getItem('quincaillerie_parametres') || '{}'
        );
    } catch (e) {
        return {};
    }
};

/* =========================================
   FORMATAGE
========================================= */

const fmt = n =>
    Math.round(Number(n) || 0)
        .toLocaleString('fr-FR')
        .replace(/\u202f/g, ' ') + ' FBu';

const nombre = v => {
    const valeur = String(v ?? '')
        .trim()
        .replace(/\s/g, '')
        .replace(',', '.');

    if (valeur === '') return 0;

    const resultat = Number(valeur);
    return Number.isFinite(resultat) ? resultat : 0;
};

const nombreQte = nombre;

function ech(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));
}

let lignes = [];

/* =========================================
   NUMERO PROFORMA
========================================= */

function nouveauNumero() {
    const jour = new Date()
        .toISOString()
        .slice(0, 10)
        .replaceAll('-', '');

    let n = 1;

    try {
        const anciennes = JSON.parse(
            localStorage.getItem(PF_KEY) || '[]'
        );
        n = anciennes.length + 1;
    } catch (e) {}

    return `PRO-${jour}-${String(n).padStart(3, '0')}`;
}

/* =========================================
   AJOUTER UNE LIGNE
========================================= */

function ajouterLigne() {
    lignes.push({
        designation: '',
        qteJour: '',
        qteTotale: '',
        pu: ''
    });

    afficherLignes();
}

/* =========================================
   AFFICHAGE TABLEAU
========================================= */

function afficherLignes() {
    const tb = $('lignes');
    if (!tb) return;

    tb.innerHTML = '';

    lignes.forEach((l, i) => {
        const quantiteTotale = nombreQte(l.qteTotale);
        const prixUnitaire = l.pu === '' ? 0 : nombre(l.pu);
        const pvthta = quantiteTotale * prixUnitaire;

        const tr = document.createElement('tr');

        tr.innerHTML = `
            <td>${i + 1}</td>
            <td>
                <input type="text" data-i="${i}" data-k="designation"
                    value="${ech(l.designation)}" autocomplete="off"
                    aria-label="Désignation">
            </td>
            <td>
                <input type="text" data-i="${i}" data-k="qteJour"
                    value="${ech(l.qteJour)}" placeholder="Qté par jour"
                    autocomplete="off" aria-label="Quantité par jour">
            </td>
            <td>
                <input type="text" data-i="${i}" data-k="qteTotale"
                    value="${ech(l.qteTotale)}" placeholder="Quantité totale"
                    autocomplete="off" aria-label="Quantité totale">
            </td>
            <td>
                <input type="text" data-i="${i}" data-k="pu"
                    value="${ech(l.pu)}" placeholder="Saisir PU"
                    autocomplete="off" inputmode="decimal"
                    aria-label="Prix unitaire">
            </td>
            <td class="montant-pvthta">${fmt(pvthta)}</td>
            <td>
                <button class="btn danger" data-del="${i}" type="button">×</button>
            </td>
        `;

        tb.appendChild(tr);
    });

    calculer();
}

/* =========================================
   CALCUL DES TOTAUX
========================================= */

function calculer() {
    let ht = 0;

    lignes.forEach(l => {
        ht += nombreQte(l.qteTotale) * nombre(l.pu);
    });

    const taux = nombre($('tauxTva')?.value);
    const assujetti = $('assujetti')?.value === 'oui';

    const tva = assujetti ? ht * taux / 100 : 0;
    const ttc = ht + tva;

    if ($('ht')) $('ht').textContent = fmt(ht);
    if ($('tva')) $('tva').textContent = fmt(tva);
    if ($('ttc')) $('ttc').textContent = fmt(ttc);

    return { ht, tva, ttc };
}

/* =========================================
   EVENEMENTS DU TABLEAU
========================================= */

$('lignes').addEventListener('input', e => {
    const i = e.target.dataset.i;
    const k = e.target.dataset.k;

    if (i === undefined || k === undefined) return;

    lignes[Number(i)][k] = e.target.value;
    const position = e.target.selectionStart;

    afficherLignes();

    const cible = [
        ...$('lignes').querySelectorAll('input')
    ].find(input =>
        input.dataset.i === i && input.dataset.k === k
    );

    if (cible) {
        cible.focus();
        try {
            cible.setSelectionRange(position, position);
        } catch (e) {}
    }
});

/* SUPPRIMER UNE LIGNE */

$('lignes').addEventListener('click', e => {
    if (e.target.dataset.del !== undefined) {
        lignes.splice(Number(e.target.dataset.del), 1);
        afficherLignes();
    }
});

/* BOUTONS */

$('ajouter').onclick = ajouterLigne;
$('tauxTva').oninput = calculer;
$('assujetti').onchange = calculer;

/* =========================================
   DONNEES DE LA PROFORMA
========================================= */

function donnees() {
    const totaux = calculer();

    return {
        numero: $('numero').value,
        date: $('dateDoc').value,
        client: $('client').value.trim(),
        lieu: $('lieu').value.trim(),

        lignes: lignes.map(l => {
            const qteTotale = nombreQte(l.qteTotale);
            const pu = nombre(l.pu);

            return {
                designation: l.designation,
                qteJour: l.qteJour,
                qteTotale: l.qteTotale,
                pu: l.pu,
                total: qteTotale * pu
            };
        }),

        ...totaux,
        taux: nombre($('tauxTva').value),
        assujetti: $('assujetti').value,
        params: lireParams()
    };
}

/* =========================================
   VALIDATION
========================================= */

function validerProforma(d) {
    if (!d.client || d.lignes.length === 0) {
        $('message').textContent =
            'Veuillez saisir le client et ajouter au moins une ligne.';
        return false;
    }

    const erreur = d.lignes.some(l => (
        !String(l.designation).trim() ||
        !String(l.qteJour).trim() ||
        !String(l.qteTotale).trim() ||
        String(l.pu).trim() === '' ||
        nombre(l.pu) <= 0
    ));

    if (erreur) {
        $('message').textContent =
            'Saisissez manuellement la désignation, les deux quantités et le PU.';
        return false;
    }

    $('message').textContent = '';
    return true;
}

/* =========================================
   MONTANT EN LETTRES
========================================= */

function sommeLettres(n) {
    if (window.numberToFrench) {
        return window.numberToFrench(n);
    }

    return Math.round(n).toLocaleString('fr-FR') +
        ' francs Burundais';
}

/* =========================================
   GENERATION PDF
   MODELE HOPITAL - AGORA
========================================= */

function genererPDF(d) {
    if (!window.jspdf?.jsPDF) {
        $('message').textContent =
            'La bibliothèque PDF est introuvable.';
        return;
    }

    const doc = new window.jspdf.jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    const p = d.params || {};
    doc.setTextColor(0, 0, 0);

    function texte(valeur, x, y, taille = 11.5) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(taille);
        doc.text(String(valeur ?? ''), x, y);
    }

    /* EN-TETE : coordonnées du modèle original */

    const gauche = 6.3;

    texte(`FACTURE PROFORMA N° : ${d.numero}`, gauche, 8.7, 12.5);
    texte(`Nom et Prénom ou Raison social :${p.nom || 'AGORA HOTEL CENTER'}`,
        gauche, 20.9);
    texte(`NIF :${p.nif || '4001610510'}`, gauche, 31.4);
    texte(`RC :${p.rc || '28967/21'}`, gauche, 42.9);
    texte(`B.P${p.bp || '……………..'}Tel :${p.telephone || '79959970'}`,
        gauche, 54.4);

    const localisation = [
        p.commune || 'CANKUZO',
        p.adresse || 'Quartier Résidentiel'
    ].join(',');

    texte(`Commune ${localisation}`, gauche, 66.2);

    /* TVA */

    const estAssujetti = d.assujetti === 'oui';

    texte('Assujetti à la TVA :', gauche, 81.8);
    texte('OUI', 63.5, 81.8);
    texte('OU', 84.5, 81.8);
    texte('NON', 104.5, 81.8);

    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.4);

    doc.rect(75.0, 78.2, 4.2, 4.2);
    if (estAssujetti) {
        doc.setLineWidth(0.6);
        doc.line(75.6, 80.2, 76.8, 81.3);
        doc.line(76.8, 81.3, 78.5, 79.0);
    }

    doc.setLineWidth(0.4);
    doc.rect(123.0, 78.2, 4.2, 4.2);
    if (!estAssujetti) {
        doc.setLineWidth(0.6);
        doc.line(123.6, 80.2, 124.8, 81.3);
        doc.line(124.8, 81.3, 126.5, 79.0);
    }

    texte(`CLIENT :${d.client || ''}`, gauche, 94.9);

    /* TABLEAU */

    const x = [4.1, 14.8, 74.6, 103.4, 134.3, 169.3, 206.2];
    let y = 126.3;

    const hauteurEntete = 13.8;
    const hauteurLigne = 11.2;
    const hauteurTotal = 7.25;

    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.25);

    function cellule(x1, y1, x2, hauteur) {
        doc.rect(x1, y1, x2 - x1, hauteur);
    }

    function texteCellule(valeur, x1, x2, baseline,
        alignement = 'left', taille = 10.5) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(taille);

        const largeur = x2 - x1 - 3;
        let positionX = x1 + 1.8;

        if (alignement === 'right') positionX = x2 - 1.8;
        if (alignement === 'center') positionX = (x1 + x2) / 2;

        const lignesTexte = doc.splitTextToSize(
            String(valeur ?? ''), largeur
        );

        doc.text(lignesTexte, positionX, baseline, {
            align: alignement,
            maxWidth: largeur,
            lineHeightFactor: 1
        });
    }

    /* ENTETES */

    const entetes = [
        'N°',
        'Désignation',
        'Qté /\njours',
        'Quantité\ntotal',
        'P U',
        'PVTHTA'
    ];

    for (let c = 0; c < 6; c++) {
        cellule(x[c], y, x[c + 1], hauteurEntete);
        texteCellule(entetes[c], x[c], x[c + 1],
            y + 5.0, 'left', 10.5);
    }

    y += hauteurEntete;

    /* PRODUITS : TROIS CHAMPS MANUELS */

    (d.lignes || []).forEach((l, i) => {
        const designation = String(l.designation || '');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);

        const designationLines = doc.splitTextToSize(
            designation, x[2] - x[1] - 4
        );

        const hauteur = Math.max(
            hauteurLigne,
            designationLines.length * 5.2 + 4
        );

        for (let c = 0; c < 6; c++) {
            cellule(x[c], y, x[c + 1], hauteur);
        }

        const baseline = y + hauteur / 2 + 1.5;

        texteCellule(String(i + 1), x[0], x[1], baseline, 'left');
        texteCellule(designation, x[1], x[2], y + 5.2, 'left');

        /* QUANTITE PAR JOUR : MANUELLE */
        texteCellule(l.qteJour, x[2], x[3], baseline, 'center');

        /* QUANTITE TOTALE : MANUELLE */
        texteCellule(l.qteTotale, x[3], x[4], baseline, 'center');

        /* PU : MANUEL */
        texteCellule(
            nombre(l.pu).toLocaleString('fr-FR'),
            x[4], x[5], baseline, 'right'
        );

        /* PVTHTA : CALCUL AUTOMATIQUE */
        const totalLigne = nombre(l.qteTotale) * nombre(l.pu);

        texteCellule(
            Math.round(totalLigne).toLocaleString('fr-FR'),
            x[5], x[6], baseline, 'right'
        );

        y += hauteur;
    });

    /* TOTAUX */

    const totaux = [
        ['PVTHTVA', d.ht],
        ['TVA', d.tva],
        ['PVT', d.ttc]
    ];

    totaux.forEach(([libelle, montant]) => {
        cellule(x[0], y, x[5], hauteurTotal);
        cellule(x[5], y, x[6], hauteurTotal);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.text(libelle, x[0] + 1.8, y + 4.9);

        const valeur = Math.round(Number(montant) || 0)
            .toLocaleString('fr-FR');

        doc.text(valeur, x[6] - 1.8, y + 4.9, {
            align: 'right'
        });

        y += hauteurTotal;
    });

    /* MONTANT EN LETTRES */

    const montantNumerique = Math.round(Number(d.ttc) || 0)
        .toLocaleString('fr-FR')
        .replace(/[\s\u202f]/g, '');

    const montantTexte =
        `Nous disons une somme de ${sommeLettres(d.ttc)} ( ${montantNumerique}Fbu).`;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);

    const lignesMontant = doc.splitTextToSize(montantTexte, 175);

    doc.text(lignesMontant, gauche, Math.max(y + 14, 219), {
        lineHeightFactor: 1.2
    });

    /* DATE ET SIGNATURE */

    const date = d.date
        ? new Date(d.date + 'T00:00:00')
        : new Date();

    const dateTexte =
        `Fait à ${d.lieu || p.commune || 'CANKUZO'},le ${date.toLocaleDateString('fr-FR')}`;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text(dateTexte, 101, 262.5);

    doc.text(`POUR ${p.nom || 'AGORAHOTEL CENTER'}`, 105.5, 275.5);

    doc.save(`${d.numero}.pdf`);
}

/* =========================================
   BOUTON GENERER PDF
========================================= */

$('generer').onclick = () => {
    const d = donnees();
    if (!validerProforma(d)) return;
    genererPDF(d);
};

/* =========================================
   ENREGISTREMENT
========================================= */

$('enregistrer').onclick = () => {
    const d = donnees();
    if (!validerProforma(d)) return;

    let anciennes = [];

    try {
        anciennes = JSON.parse(localStorage.getItem(PF_KEY) || '[]');
    } catch (e) {}

    anciennes.push(d);
    localStorage.setItem(PF_KEY, JSON.stringify(anciennes));

    $('message').textContent = 'Proforma enregistrée.';
    afficherHistorique();

    lignes = [];
    ajouterLigne();
    $('numero').value = nouveauNumero();
};

/* =========================================
   HISTORIQUE
========================================= */

function afficherHistorique() {
    let anciennes = [];

    try {
        anciennes = JSON.parse(localStorage.getItem(PF_KEY) || '[]');
    } catch (e) {}

    $('historique').innerHTML =
        anciennes.slice().reverse().map((d, i) => `
            <div class="history-row">
                <span>
                    <b>${ech(d.numero)}</b> —
                    ${ech(d.client)} —
                    ${fmt(d.ttc)}
                </span>
                <button class="btn" data-pdf="${anciennes.length - 1 - i}">
                    PDF
                </button>
            </div>
        `).join('') ||
        '<p class="muted">Aucune proforma enregistrée.</p>';
}

/* REGENERER UN PDF DEPUIS L'HISTORIQUE */

$('historique').addEventListener('click', e => {
    if (e.target.dataset.pdf !== undefined) {
        const anciennes = JSON.parse(
            localStorage.getItem(PF_KEY) || '[]'
        );
        const d = anciennes[Number(e.target.dataset.pdf)];
        if (d) genererPDF(d);
    }
});

/* =========================================
   INITIALISATION
========================================= */

document.addEventListener('DOMContentLoaded', () => {
    const p = lireParams();

    $('numero').value = nouveauNumero();
    $('dateDoc').value = new Date().toISOString().slice(0, 10);
    $('tauxTva').value = p.tauxTva ?? 10;
    $('assujetti').value = p.assujettiTva ?? 'oui';

    ajouterLigne();
    afficherHistorique();
});
