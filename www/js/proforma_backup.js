
'use strict';

const PF_KEY = 'emix_proformas';
const $ = id => document.getElementById(id);

const lireParams = () => {
    try {
        return JSON.parse(
            localStorage.getItem('quincaillerie_parametres') || '{}'
        );
    } catch (e) {
        return {};
    }
};

const fmt = n =>
    Math.round(Number(n) || 0)
        .toLocaleString('fr-FR')
        .replace(/\u202f/g, ' ') + ' FBu';

const nombre = v => {
    const valeur = String(v ?? '').trim().replace(/\s/g, '').replace(',', '.');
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
    const jour = new Date().toISOString()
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
   AJOUTER UNE LIGNE VIDE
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
   AFFICHAGE DU TABLEAU
========================================= */

function afficherLignes() {
    const tb = $('lignes');
    if (!tb) return;

    tb.innerHTML = '';

    lignes.forEach((l, i) => {
        const quantiteTotale = nombreQte(l.qteTotale);

        // PU : valeur manuelle seulement.
        const prixUnitaire = l.pu === ''
            ? 0
            : nombre(l.pu);

        // PVTHTA : calcul automatique seulement.
        const pvthta = quantiteTotale * prixUnitaire;

        const tr = document.createElement('tr');

        tr.innerHTML = `
            <td>${i + 1}</td>

            <td>
                <input
                    type="text"
                    data-i="${i}"
                    data-k="designation"
                    value="${ech(l.designation)}"
                    autocomplete="off"
                    aria-label="Désignation">
            </td>

            <td>
                <input
                    type="text"
                    data-i="${i}"
                    data-k="qteJour"
                    value="${ech(l.qteJour)}"
                    placeholder="Qté par jour"
                    autocomplete="off"
                    aria-label="Quantité par jour">
            </td>

            <td>
                <input
                    type="text"
                    data-i="${i}"
                    data-k="qteTotale"
                    value="${ech(l.qteTotale)}"
                    placeholder="Quantité totale"
                    autocomplete="off"
                    aria-label="Quantité totale">
            </td>

            <td>
                <input
                    type="text"
                    data-i="${i}"
                    data-k="pu"
                    value="${ech(l.pu)}"
                    placeholder="Saisir PU"
                    autocomplete="off"
                    inputmode="decimal"
                    aria-label="Prix unitaire">
            </td>

            <td class="montant-pvthta">
                ${fmt(pvthta)}
            </td>

            <td>
                <button
                    class="btn danger"
                    data-del="${i}"
                    type="button">×</button>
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
        const quantite = nombreQte(l.qteTotale);
        const pu = nombre(l.pu);

        // Aucune modification de PU.
        // Seul le montant total est calculé.
        ht += quantite * pu;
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
   SAISIE DES CHAMPS
========================================= */

$('lignes').addEventListener('input', e => {
    const i = e.target.dataset.i;
    const k = e.target.dataset.k;

    if (i === undefined || k === undefined) return;

    // Enregistrer exclusivement la valeur saisie.
    lignes[Number(i)][k] = e.target.value;

    const position = e.target.selectionStart;

    afficherLignes();

    // Restaurer le curseur dans le champ modifié.
    const cible = [...$('lignes').querySelectorAll('input')].find(input =>
        input.dataset.i === i &&
        input.dataset.k === k
    );

    if (cible) {
        cible.focus();

        try {
            cible.setSelectionRange(position, position);
        } catch (e) {}
    }
});

/* =========================================
   SUPPRIMER UNE LIGNE
========================================= */

$('lignes').addEventListener('click', e => {
    if (e.target.dataset.del !== undefined) {
        lignes.splice(Number(e.target.dataset.del), 1);
        afficherLignes();
    }
});

/* =========================================
   BOUTONS
========================================= */

$('ajouter').onclick = ajouterLigne;

$('tauxTva').oninput = calculer;
$('assujetti').onchange = calculer;

/* =========================================
   PREPARER LES DONNEES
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

    const erreur = d.lignes.some(l => {
        return (
            !String(l.designation).trim() ||
            !String(l.qteJour).trim() ||
            !String(l.qteTotale).trim() ||
            String(l.pu).trim() === '' ||
            nombre(l.pu) <= 0
        );
    });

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
   GENERER LE PDF A4
========================================= */

function genererPDF(d) {
    if (!window.jspdf?.jsPDF) {
        $('message').textContent =
            'La bibliothèque PDF est introuvable.';
        return;
    }

    const doc = new jspdf.jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    const X = x => x * 210 / 993;
    const Y = y => y * 297 / 1404;

    const p = d.params || {};

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);

    doc.text(`FACTURE PROFORMA N° : ${d.numero}`, X(118), Y(140));
    doc.text(`Nom et Prénom ou Raison social :${p.nom || ''}`, X(118), Y(187));
    doc.text(`NIF :${p.nif || ''}`, X(118), Y(226));
    doc.text(`RC :${p.rc || ''}`, X(118), Y(282));
    doc.text(`B.P.${p.bp || '................'} Tel :${p.telephone || ''}`, X(118), Y(330));
    doc.text(`${p.adresse || ''}`, X(118), Y(378));

    doc.text(
        `Assujetti à la TVA : ${
            d.assujetti === 'oui'
                ? 'OUI ☒   OU     NON ☐'
                : 'OUI ☐   OU     NON ☒'
        }`,
        X(118),
        Y(446)
    );

    doc.text(`CLIENT :${d.client}`, X(118), Y(503));

    const x = [109, 154, 401, 548, 694, 807, 946].map(X);
    const top = Y(625);
    const headerH = Y(29);

    let y = top;

    const rows = [[
        'N°',
        'Désignation',
        'Qté par jour',
        'Quantité totale',
        'PU',
        'PVTHTA'
    ]];

    d.lignes.forEach((l, i) => {
        rows.push([
            String(i + 1),
            l.designation,
            String(l.qteJour),
            String(l.qteTotale),
            String(l.pu),
            fmt(l.total).replace(' FBu', '')
        ]);
    });

    rows.push(
        ['PVTHTVA', '', '', '', '', ''],
        ['TVA', '', '', '', '', ''],
        ['PVT', '', '', '', '', '']
    );

    const heights = [
        headerH,
        ...d.lignes.map(() => Y(72)),
        Y(28),
        Y(28),
        Y(28)
    ];

    rows.forEach((r, ri) => {
        const h = heights[ri];

        doc.setLineWidth(0.2);

        for (let c = 0; c < x.length - 1; c++) {
            doc.rect(x[c], y, x[c + 1] - x[c], h);
        }

        doc.setFontSize(ri === 0 ? 12 : 11.5);
        doc.setFont('helvetica', 'bold');

        if (ri < rows.length - 3) {
            r.forEach((v, c) => {
                const tx = c === 4
                    ? x[c + 1] - 2
                    : x[c] + 2;

                doc.text(
                    String(v || ''),
                    tx,
                    y + Math.min(h * 0.62, 10),
                    {
                        align: c === 4 ? 'right' : 'left',
                        maxWidth: x[c + 1] - x[c] - 4,
                        lineHeightFactor: 1.15
                    }
                );
            });
        } else {
            const index = ri - (rows.length - 3);

            const label = ['PVTHTVA', 'TVA', 'PVT'][index];
            const val = [d.ht, d.tva, d.ttc][index];

            doc.text(label, x[0] + 2, y + h * 0.7);

            doc.text(
                fmt(val).replace(' FBu', ''),
                x[5] - 2,
                y + h * 0.7,
                { align: 'right' }
            );
        }

        y += h;
    });

    const totalY = y + Y(68);

    doc.setFontSize(12);

    doc.text(
        `Nous disons une somme de ${sommeLettres(d.ttc)} (${fmt(d.ttc)}).`,
        X(118),
        totalY,
        { maxWidth: 170 }
    );

    const date = d.date
        ? new Date(d.date + 'T00:00:00')
        : new Date();

    doc.text(
        `Fait à ${d.lieu || p.commune || ''}, le ${date.toLocaleDateString('fr-FR')}`,
        X(510),
        totalY + Y(80)
    );

    doc.text(
        `POUR ${p.nom || ''}`,
        X(530),
        totalY + Y(128)
    );

    doc.save(`${d.numero}.pdf`);
}

/* =========================================
   GENERER LE PDF
========================================= */

$('generer').onclick = () => {
    const d = donnees();

    if (!validerProforma(d)) return;

    genererPDF(d);
};

/* =========================================
   ENREGISTRER
========================================= */

$('enregistrer').onclick = () => {
    const d = donnees();

    if (!validerProforma(d)) return;

    let anciennes = [];

    try {
        anciennes = JSON.parse(
            localStorage.getItem(PF_KEY) || '[]'
        );
    } catch (e) {}

    anciennes.push(d);

    localStorage.setItem(
        PF_KEY,
        JSON.stringify(anciennes)
    );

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
        anciennes = JSON.parse(
            localStorage.getItem(PF_KEY) || '[]'
        );
    } catch (e) {}

    $('historique').innerHTML =
        anciennes.slice().reverse().map((d, i) => `
            <div class="history-row">
                <span>
                    <b>${ech(d.numero)}</b> —
                    ${ech(d.client)} —
                    ${fmt(d.ttc)}
                </span>

                <button
                    class="btn"
                    data-pdf="${anciennes.length - 1 - i}">
                    PDF
                </button>
            </div>
        `).join('') ||
        '<p class="muted">Aucune proforma enregistrée.</p>';
}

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

    $('dateDoc').value = new Date()
        .toISOString()
        .slice(0, 10);

    $('tauxTva').value = p.tauxTva ?? 10;

    $('assujetti').value = p.assujettiTva ?? 'oui';

    ajouterLigne();

    afficherHistorique();
});
