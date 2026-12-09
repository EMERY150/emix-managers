
'use strict';

console.log("EMIX PROFORMA - VERSION COMPLETE CORRIGEE");

const PF_KEY = 'emix_proformas';
const SIGNATURE_KEY = 'emix_signature';
const MAX_LIGNES = 8;
const $ = id => document.getElementById(id);

let lignes = [];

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

const nombre = valeur => {
    if (typeof valeur === 'number') return valeur;

    return Number(
        String(valeur || '')
            .replace(/\s/g, '')
            .replace(',', '.')
    ) || 0;
};

const fmt = valeur => {
    return new Intl.NumberFormat('fr-FR', {
        maximumFractionDigits: 0
    }).format(nombre(valeur)).replace(/[\u202f\u00a0]/g, ' ');
};

/* Quantités : les décimales sont conservées (ex. 0,5) */
const fmtQte = valeur => {
    return new Intl.NumberFormat('fr-FR', {
        maximumFractionDigits: 2
    }).format(nombre(valeur)).replace(/[\u202f\u00a0]/g, ' ');
};

const lireHistorique = () => {
    try {
        return JSON.parse(
            localStorage.getItem(PF_KEY) || '[]'
        );
    } catch (e) {
        return [];
    }
};

const sauvegarderHistorique = liste => {
    localStorage.setItem(PF_KEY, JSON.stringify(liste));
};

const dateISO = () => {
    const d = new Date();

    return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, '0'),
        String(d.getDate()).padStart(2, '0')
    ].join('-');
};

/* =========================================
   NUMERO PROFORMA
========================================= */

const nouveauNumero = () => {
    const jour = dateISO().replace(/-/g, '');
    const prefixe = 'PRO-' + jour + '-';

    const liste = lireHistorique();

    const numeros = liste.filter(p =>
        String(p.numero || '').startsWith(prefixe)
    );

    return prefixe +
        String(numeros.length + 1).padStart(3, '0');
};

/* =========================================
   GESTION DES LIGNES
========================================= */

function ajouterLigne(d = {}) {

    if (lignes.length >= MAX_LIGNES) {
        alert('Le tableau accepte ' + MAX_LIGNES + ' lignes maximum.');
        return;
    }

    lignes.push({
        designation: d.designation || '',
        qteJour: d.qteJour ?? '',
        qteTotale: d.qteTotale ?? '',
        pu: d.pu ?? ''
    });

    afficherLignes();
}

function afficherLignes() {

    const zone = $('lignes');

    if (!zone) return;

    zone.innerHTML = lignes.map((l, i) => `
        <tr>
            <td>${i + 1}</td>

            <td>
                <input
                    type="text"
                    data-i="${i}"
                    data-champ="designation"
                    value="${String(l.designation).replace(/"/g, '&quot;')}"
                    placeholder="Désignation">
            </td>

            <td>
                <input
                    type="number"
                    min="0"
                    step="any"
                    data-i="${i}"
                    data-champ="qteJour"
                    value="${l.qteJour}">
            </td>

            <td>
                <input
                    type="number"
                    min="0"
                    step="any"
                    data-i="${i}"
                    data-champ="qteTotale"
                    value="${l.qteTotale}">
            </td>

            <td>
                <input
                    type="number"
                    min="0"
                    step="any"
                    data-i="${i}"
                    data-champ="pu"
                    value="${l.pu}">
            </td>

            <td class="montant-ligne">
                ${fmt(nombre(l.qteTotale) * nombre(l.pu))}
            </td>

            <td>
                <button
                    type="button"
                    data-supprimer="${i}"
                    class="btn-supprimer">
                    X
                </button>
            </td>
        </tr>
    `).join('');

    calculer();
}

/* =========================================
   CALCULS
========================================= */

function estAssujetti() {

    const el = $('assujetti');

    if (!el) return true;

    if (el.type === 'checkbox') {
        return el.checked;
    }

    return String(el.value).toLowerCase() !== 'non';
}

function tauxTVA() {
    return nombre($('tauxTva')?.value || 10);
}

function calculer() {

    const ht = lignes.reduce((s, l) => {
        return s +
            nombre(l.qteTotale) * nombre(l.pu);
    }, 0);

    const tva = estAssujetti()
        ? ht * tauxTVA() / 100
        : 0;

    const ttc = ht + tva;

    if ($('ht')) {
        $('ht').textContent = fmt(ht);
    }

    if ($('tva')) {
        $('tva').textContent = fmt(tva);
    }

    if ($('ttc')) {
        $('ttc').textContent = fmt(ttc);
    }

    document.querySelectorAll('#lignes tr').forEach((tr, i) => {

        const cellule = tr.querySelector('.montant-ligne');

        if (cellule && lignes[i]) {
            cellule.textContent = fmt(
                nombre(lignes[i].qteTotale) *
                nombre(lignes[i].pu)
            );
        }
    });

    return {
        ht,
        tva,
        ttc
    };
}

/* =========================================
   « POUR … » : dernier texte saisi (proposé, modifiable)
========================================= */

const POUR_KEY = 'emix_pour';

function memoriserPour(texte) {
    try {
        localStorage.setItem(POUR_KEY, texte || '');
    } catch (e) {}
}

function dernierPour() {
    try {
        return localStorage.getItem(POUR_KEY) || '';
    } catch (e) {
        return '';
    }
}

/* =========================================
   DONNEES
========================================= */

function donnees() {

    const totaux = calculer();

    return {
        numero: ($('numero')?.value || '').trim(),
        date: $('dateDoc')?.value || dateISO(),
        client: $('client')?.value?.trim() || '',
        lieu: $('lieu')?.value?.trim() || lireParams().commune || 'CANKUZO',
        pour: $('pour')?.value?.trim() || '',

        lignes: lignes.map(l => ({ ...l })),

        ht: totaux.ht,
        tva: totaux.tva,
        ttc: totaux.ttc,

        tauxTva: tauxTVA(),
        assujetti: estAssujetti(),
        avecSignature: !!($('avecSignature') && $('avecSignature').checked && lireSignature()),

        params: lireParams()
    };
}

/* =========================================
   VALIDATION
========================================= */

function validerProforma(d) {

    if (!d.client) {
        alert('Veuillez saisir le nom du client.');
        return false;
    }

    if (!d.lignes.length) {
        alert('Ajoutez au moins une ligne.');
        return false;
    }

    if (d.lignes.length > MAX_LIGNES) {
        alert('Le tableau accepte ' + MAX_LIGNES + ' lignes maximum.');
        return false;
    }

    for (let i = 0; i < d.lignes.length; i++) {

        const l = d.lignes[i];

        if (!String(l.designation || '').trim()) {
            alert('Veuillez saisir la désignation de la ligne ' + (i + 1));
            return false;
        }

        if (
            l.qteJour === '' ||
            l.qteTotale === '' ||
            l.pu === ''
        ) {
            alert('Complétez les quantités et le prix de la ligne ' + (i + 1));
            return false;
        }

        if (
            nombre(l.qteJour) < 0 ||
            nombre(l.qteTotale) < 0 ||
            nombre(l.pu) < 0
        ) {
            alert('Les valeurs ne peuvent pas être négatives.');
            return false;
        }
    }

    return true;
}

/* =========================================
   MONTANT EN LETTRES (FRANCAIS)
========================================= */

const NB_UNITES = [
    'zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept',
    'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze',
    'quinze', 'seize'
];

const NB_DIZAINES = [
    '', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'
];

function lettresMoinsDeCent(n, pluriel) {

    if (n < 17) return NB_UNITES[n];

    if (n < 20) return 'dix-' + NB_UNITES[n - 10];

    if (n < 70) {
        const d = Math.floor(n / 10);
        const u = n % 10;

        if (u === 0) return NB_DIZAINES[d];
        if (u === 1) return NB_DIZAINES[d] + ' et un';

        return NB_DIZAINES[d] + '-' + NB_UNITES[u];
    }

    if (n < 80) {
        if (n === 71) return 'soixante et onze';

        return 'soixante-' + lettresMoinsDeCent(n - 60, false);
    }

    if (n === 80) return 'quatre-vingt' + (pluriel ? 's' : '');

    return 'quatre-vingt-' + lettresMoinsDeCent(n - 80, false);
}

function lettresMoinsDeMille(n, pluriel) {

    const c = Math.floor(n / 100);
    const r = n % 100;
    const morceaux = [];

    if (c === 1) {
        morceaux.push('cent');
    } else if (c > 1) {
        morceaux.push(
            NB_UNITES[c] + ' cent' + (r === 0 && pluriel ? 's' : '')
        );
    }

    if (r > 0) {
        morceaux.push(lettresMoinsDeCent(r, pluriel));
    }

    return morceaux.join(' ');
}

function numberToFrench(valeur) {

    let n = Math.round(Math.abs(Number(valeur) || 0));

    if (n === 0) return 'zéro';

    const milliards = Math.floor(n / 1e9);
    const millions = Math.floor((n % 1e9) / 1e6);
    const milliers = Math.floor((n % 1e6) / 1e3);
    const reste = n % 1e3;

    const parts = [];

    if (milliards) {
        parts.push(
            lettresMoinsDeMille(milliards, true) +
            ' milliard' + (milliards > 1 ? 's' : '')
        );
    }

    if (millions) {
        parts.push(
            lettresMoinsDeMille(millions, true) +
            ' million' + (millions > 1 ? 's' : '')
        );
    }

    if (milliers) {
        parts.push(
            milliers === 1
                ? 'mille'
                : lettresMoinsDeMille(milliers, false) + ' mille'
        );
    }

    if (reste) {
        parts.push(lettresMoinsDeMille(reste, true));
    }

    return parts.join(' ');
}

window.numberToFrench = numberToFrench;

function sommeLettres(montant) {

    try {
        return numberToFrench(montant);
    } catch (e) {
        console.warn('Conversion en lettres indisponible.', e);
        return fmt(montant);
    }
}

/* =========================================
   SIGNATURE / CACHET (image facultative)
========================================= */

const lireSignature = () => {
    try {
        return localStorage.getItem(SIGNATURE_KEY) || '';
    } catch (e) {
        return '';
    }
};

async function chargerImageSignature(pdfDoc) {

    const url = lireSignature();

    if (!url) return null;

    try {
        const octets = await (await fetch(url)).arrayBuffer();

        return url.startsWith('data:image/png')
            ? await pdfDoc.embedPng(octets)
            : await pdfDoc.embedJpg(octets);

    } catch (e) {
        console.warn('Signature illisible.', e);
        return null;
    }
}

function afficherSignature() {

    const url = lireSignature();
    const apercu = $('apercuSignature');

    if (apercu) {
        apercu.src = url;
        apercu.style.display = url ? 'block' : 'none';
    }

    if ($('retirerSignature')) {
        $('retirerSignature').style.display = url ? 'inline-block' : 'none';
    }

    if ($('avecSignature')) {
        $('avecSignature').disabled = !url;

        if (!url) $('avecSignature').checked = false;
    }
}

function chargerFichierSignature(fichier) {

    if (!fichier) return;

    if (!/^image\/(png|jpeg)$/.test(fichier.type)) {
        alert('Choisissez une image PNG ou JPG.');
        return;
    }

    const lecteur = new FileReader();

    lecteur.onload = () => {

        const img = new Image();

        img.onload = () => {

            /* réduction pour économiser l'espace de stockage */
            const echelle = Math.min(1, 700 / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');

            canvas.width = Math.round(img.width * echelle);
            canvas.height = Math.round(img.height * echelle);

            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);

            try {
                localStorage.setItem(
                    SIGNATURE_KEY,
                    canvas.toDataURL('image/png')
                );
            } catch (e) {
                alert('Image trop lourde pour être enregistrée. Choisissez une image plus petite.');
                return;
            }

            afficherSignature();

            if ($('avecSignature')) $('avecSignature').checked = true;
        };

        img.src = lecteur.result;
    };

    lecteur.readAsDataURL(fichier);
}

if ($('fichierSignature')) {
    $('fichierSignature').addEventListener('change', e => {
        chargerFichierSignature(e.target.files[0]);
        e.target.value = '';
    });
}

if ($('retirerSignature')) {
    $('retirerSignature').addEventListener('click', () => {
        try { localStorage.removeItem(SIGNATURE_KEY); } catch (e) {}
        afficherSignature();
    });
}

/* =========================================
   GENERATION PDF
   MODELE ORIGINAL CONSERVE - COORDONNEES
   MESUREES SUR pdf/modele-proforma.pdf
   (A4 = 595.3 x 841.9 pt ; "haut" = distance
   depuis le haut de la page ; "base" = ligne
   de base du texte)
========================================= */

/* Geometrie du tableau du modele */
const PDF_GEO = {

    police: 14,

    /* lignes de base du texte du modele */
    baseNumero: 84.1,
    baseClient: 302.32,
    baseAssujetti: 267.22,
    baseLettres: 610.07,
    interligne: 18.6,
    baseDate: 680,          /* « Fait à … le … » (remonté) */
    ecartPour: 28.6,        /* « POUR … » sous la date */

    /* tableau */
    colX: [65.2, 92.33, 240.73, 311.65, 389.65, 474.68, 566.88],
    corpsHaut: 408.45,
    corpsBas: 517.55,
    nbLignes: 4,

    /* bandes des totaux : [haut, bas, base] */
    totaux: [
        [518.05, 534.25, 531.25],
        [534.75, 550.95, 547.95],
        [551.45, 567.65, 564.65]
    ],

    /* bord droit commun des montants (PVTHTA + totaux) */
    droitMontants: 561.7
};

/* Ne garde que les caracteres supportes par Helvetica (WinAnsi) */
function texteSur(valeur) {

    return String(valeur ?? '')
        .replace(/[\u202f\u00a0\u2009]/g, ' ')
        .replace(/[\r\n\t]+/g, ' ')
        .replace(/[^\x20-\x7E\xA1-\xFF\u2019\u2018\u201C\u201D\u2013\u2014\u2026\u20AC]/g, '?')
        .trim();
}

/* Decoupe un texte en lignes selon la largeur disponible */
function decouper(texte, font, taille, largeur) {

    const mots = texte.split(' ').filter(Boolean);
    const lignes = [];
    let courante = '';

    /* \u0001 = espace insécable (ex. « 275 000 Fbu » reste groupé) */
    const mesure = s =>
        font.widthOfTextAtSize(s.replace(/\u0001/g, ' '), taille);

    mots.forEach(mot => {

        const essai = courante ? courante + ' ' + mot : mot;

        if (mesure(essai) <= largeur || !courante) {
            courante = essai;
        } else {
            lignes.push(courante);
            courante = mot;
        }
    });

    if (courante) lignes.push(courante);

    return lignes.map(l => l.replace(/\u0001/g, ' '));
}

async function genererPDF(d) {

    if (!window.PDFLib) {
        throw new Error('La bibliothèque PDF-LIB n’est pas chargée.');
    }

    const {
        PDFDocument,
        StandardFonts,
        rgb
    } = window.PDFLib;

    const reponse = await fetch('pdf/modele-proforma.pdf?v=20261208g', { cache: 'no-store' });

    if (!reponse.ok) {
        throw new Error('Impossible de charger le modèle PDF.');
    }

    const pdfDoc = await PDFDocument.load(
        await reponse.arrayBuffer()
    );

    const page = pdfDoc.getPages()[0];
    const H = page.getHeight();

    const gras = await pdfDoc.embedFont(
        StandardFonts.HelveticaBold
    );

    const noir = rgb(0, 0, 0);
    const blanc = rgb(1, 1, 1);
    const G = PDF_GEO;

    /* RECTANGLE (coordonnees depuis le haut de la page) */

    function rect(x, haut, largeur, hauteur, couleur) {

        page.drawRectangle({
            x,
            y: H - haut - hauteur,
            width: largeur,
            height: hauteur,
            color: couleur,
            borderWidth: 0
        });
    }

    const effacer = (x, haut, largeur, hauteur) =>
        rect(x, haut, largeur, hauteur, blanc);

    /* TEXTE : x = gauche, centre ou droite selon opt.align */

    function ecrire(texte, x, base, opt = {}) {

        const valeur = texteSur(texte);

        if (!valeur) return;

        let taille = opt.taille || G.police;

        if (opt.maxWidth) {
            while (
                gras.widthOfTextAtSize(valeur, taille) > opt.maxWidth &&
                taille > 7
            ) {
                taille -= 0.5;
            }
        }

        const largeur = gras.widthOfTextAtSize(valeur, taille);

        let px = x;

        if (opt.align === 'center') px = x - largeur / 2;
        if (opt.align === 'right') px = x - largeur;

        page.drawText(valeur, {
            x: px,
            y: H - base,
            size: taille,
            font: gras,
            color: noir
        });
    }

    /* ---------- NUMERO PROFORMA ---------- */

    effacer(253, G.baseNumero - 13, 310, 18);

    ecrire(d.numero, 255, G.baseNumero, {
        maxWidth: 300
    });

    /* ---------- CLIENT ---------- */

    effacer(124.5, G.baseClient - 13, 440, 18);

    ecrire(': ' + d.client, 126.43, G.baseClient, {
        maxWidth: 435
    });

    /* ---------- CASES TVA (OUI / NON) ---------- */

    effacer(237, 254, 24, 20);
    effacer(349.5, 247, 22, 28);

    const caseTVA = (x, cochee) => {

        const haut = 256.2;
        const cote = 12;

        /* cadre */
        rect(x, haut, cote, 1.1, noir);
        rect(x, haut + cote - 1.1, cote, 1.1, noir);
        rect(x, haut, 1.1, cote, noir);
        rect(x + cote - 1.1, haut, 1.1, cote, noir);

        if (cochee) {

            page.drawLine({
                start: { x: x + 2.5, y: H - (haut + 2.5) },
                end: { x: x + cote - 2.5, y: H - (haut + cote - 2.5) },
                thickness: 1.3,
                color: noir
            });

            page.drawLine({
                start: { x: x + 2.5, y: H - (haut + cote - 2.5) },
                end: { x: x + cote - 2.5, y: H - (haut + 2.5) },
                thickness: 1.3,
                color: noir
            });
        }
    };

    caseTVA(242, d.assujetti);
    caseTVA(353, !d.assujetti);

    /* ---------- TABLEAU : 4 LIGNES MINIMUM, JUSQU'A 8 ---------- */

    const nbLignes = Math.max(G.nbLignes, Math.min(d.lignes.length, MAX_LIGNES));

    /* 4 lignes = hauteur du modèle ; au-delà, lignes plus serrées */
    const hauteurModele = G.corpsBas - G.corpsHaut;
    const hauteurLigne = nbLignes <= G.nbLignes
        ? hauteurModele / G.nbLignes
        : Math.max(hauteurModele / nbLignes, 19);

    const hauteurCorps = hauteurLigne * nbLignes;
    const bas = G.corpsHaut + hauteurCorps;          /* bas du corps */
    const decalage = hauteurCorps - hauteurModele;   /* descente du bas de page */

    const taillePolice = hauteurLigne >= 26 ? 14 : (hauteurLigne >= 21 ? 13 : 11.5);
    const epaisseur = 0.6;
    const gauche = G.colX[0] - epaisseur / 2;
    const droite = G.colX[6] + epaisseur / 2;
    const largeurTableau = droite - gauche;

    /* traits horizontaux : séparations des lignes */
    for (let k = 1; k < nbLignes; k++) {
        rect(gauche, G.corpsHaut + k * hauteurLigne - epaisseur / 2,
             largeurTableau, epaisseur, noir);
    }

    /* traits horizontaux : bas du corps et 3 bandes de totaux */
    const pasTotal = 16.7;

    for (let k = 0; k <= 3; k++) {
        rect(gauche, bas + k * pasTotal - epaisseur / 2,
             largeurTableau, epaisseur, noir);
    }

    /* traits verticaux du corps */
    G.colX.forEach(x => {
        rect(x - epaisseur / 2, G.corpsHaut - epaisseur / 2,
             epaisseur, hauteurCorps + epaisseur, noir);
    });

    /* traits verticaux des totaux */
    [G.colX[0], G.colX[2], G.colX[5], G.colX[6]].forEach(x => {
        rect(x - epaisseur / 2, bas, epaisseur, 3 * pasTotal + epaisseur / 2, noir);
    });

    const bords = {
        jour: G.colX[3] - 6,
        total: G.colX[4] - 6,
        pu: G.colX[5] - 6
    };

    const deuxLignesPossibles = hauteurLigne >= 26;

    d.lignes.slice(0, MAX_LIGNES).forEach((l, i) => {

        const haut = G.corpsHaut + i * hauteurLigne;
        const milieu = haut + hauteurLigne / 2 + taillePolice * 0.36;

        /* N° */
        ecrire(String(i + 1), 70.9, milieu, { taille: taillePolice });

        /* Désignation */
        const designation = texteSur(l.designation);
        const largeurDes = G.colX[2] - 97.9 - 4;

        if (
            !deuxLignesPossibles ||
            gras.widthOfTextAtSize(designation, taillePolice) <= largeurDes
        ) {

            ecrire(designation, 97.9, milieu, {
                taille: taillePolice,
                maxWidth: largeurDes
            });

        } else {

            let taille = 11;
            let morceaux = decouper(designation, gras, taille, largeurDes);

            if (morceaux.length > 2) {
                taille = 9;
                morceaux = decouper(designation, gras, taille, largeurDes);
            }

            if (morceaux.length > 2) {

                let fin = morceaux[1] + ' ' + morceaux.slice(2).join(' ');

                while (
                    fin.length > 1 &&
                    gras.widthOfTextAtSize(fin + '...', taille) > largeurDes
                ) {
                    fin = fin.slice(0, -1);
                }

                morceaux = [morceaux[0], fin.trim() + '...'];
            }

            ecrire(morceaux[0], 97.9, haut + 11.8, {
                taille,
                maxWidth: largeurDes
            });

            if (morceaux[1]) {
                ecrire(morceaux[1], 97.9, haut + 23.3, {
                    taille,
                    maxWidth: largeurDes
                });
            }
        }

        /* Nombres alignés à droite */
        ecrire(fmtQte(l.qteJour), bords.jour, milieu, {
            taille: taillePolice,
            align: 'right',
            maxWidth: G.colX[3] - G.colX[2] - 12
        });

        ecrire(fmtQte(l.qteTotale), bords.total, milieu, {
            taille: taillePolice,
            align: 'right',
            maxWidth: G.colX[4] - G.colX[3] - 12
        });

        ecrire(fmt(l.pu), bords.pu, milieu, {
            taille: taillePolice,
            align: 'right',
            maxWidth: G.colX[5] - G.colX[4] - 12
        });

        ecrire(
            fmt(nombre(l.qteTotale) * nombre(l.pu)),
            G.droitMontants,
            milieu,
            {
                taille: taillePolice,
                align: 'right',
                maxWidth: G.colX[6] - G.colX[5] - 10
            }
        );
    });

    /* ---------- TOTAUX ---------- */

    const totaux = calculer();

    [
        ['PVTHTVA', totaux.ht],
        ['TVA', totaux.tva],
        ['PVT', totaux.ttc]
    ].forEach(([libelle, valeur], i) => {

        const base = bas + i * pasTotal + 13.7;

        ecrire(libelle, 69, base);

        ecrire(fmt(valeur), G.droitMontants, base, {
            align: 'right',
            maxWidth: G.colX[6] - G.colX[5] - 10
        });
    });

    /* ---------- MONTANT EN LETTRES ---------- */

    let lettres = sommeLettres(totaux.ttc);
    lettres = lettres.charAt(0).toUpperCase() + lettres.slice(1);

    const phrase = texteSur(
        'Nous disons une somme de ' + lettres +
        ' francs (' + fmt(totaux.ttc) + ' Fbu).'
    )
        .replace(/(\d) (?=\d{3}(\D|$))/g, '$1\u0001')
        .replace(/(\d) (?=Fbu)/g, '$1\u0001');

    decouper(phrase, gras, G.police, 495)
        .slice(0, 3)
        .forEach((ligne, i) => {
            ecrire(
                ligne,
                70.9,
                G.baseLettres + decalage + i * G.interligne
            );
        });

    /* ---------- LIEU ET DATE ---------- */

    const date = new Date(d.date + 'T00:00:00');

    const dateFormatee = isNaN(date.getTime())
        ? d.date
        : [
            String(date.getDate()).padStart(2, '0'),
            String(date.getMonth() + 1).padStart(2, '0'),
            date.getFullYear()
        ].join('/');

    ecrire(
        'Fait à ' + (d.lieu || lireParams().commune || 'CANKUZO').toUpperCase() +
        ',le ' + dateFormatee,
        305.75,
        G.baseDate + decalage,
        { maxWidth: 258 }
    );

    /* ---------- SIGNATURE ---------- */

    const baseSignature = G.baseDate + G.ecartPour + decalage;

    /* « POUR … » : texte saisi par l'utilisateur (rien si vide) */
    const pourTexte = String(d.pour || '').trim();

    if (pourTexte) {
        ecrire('POUR ' + pourTexte.toUpperCase(), 317.25, baseSignature, {
            maxWidth: 245
        });
    }

    if (d.avecSignature) {

        const image = await chargerImageSignature(pdfDoc);

        if (image) {

            const maxH = Math.min(80, 826 - (baseSignature + 6));
            const maxL = 190;
            const echelle = Math.min(maxL / image.width, maxH / image.height);

            page.drawImage(image, {
                x: 317.25,
                y: H - (baseSignature + 6) - image.height * echelle,
                width: image.width * echelle,
                height: image.height * echelle
            });
        }
    }

    /* ---------- EXPORT PDF ---------- */

    const pdfBytes = await pdfDoc.save();

    const blob = new Blob(
        [pdfBytes],
        { type: 'application/pdf' }
    );

    const url = URL.createObjectURL(blob);

    const nomFichier =
        (d.numero || ('PROFORMA_' + (d.date || '')))
            .replace(/[^a-zA-Z0-9_-]/g, '_') +
        '.pdf';

    const lien = document.createElement('a');

    lien.href = url;
    lien.download = nomFichier;
    lien.style.display = 'none';

    document.body.appendChild(lien);

    lien.click();

    lien.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 30000);

    return true;
}

/* =========================================
   ENREGISTRER PROFORMA
========================================= */

function enregistrerProforma() {

    const d = donnees();

    memoriserPour(d.pour);

    if (!validerProforma(d)) return;

    const liste = lireHistorique();

    /* sans numéro : toujours une nouvelle entrée */
    const index = d.numero
        ? liste.findIndex(p => p.numero === d.numero)
        : -1;

    if (index >= 0) {

        if (!confirm(
            'Une proforma porte déjà le numéro ' + d.numero +
            '. La remplacer ?'
        )) {
            return;
        }

        liste[index] = d;

    } else {
        liste.unshift(d);
    }

    sauvegarderHistorique(liste);

    afficherHistorique();

    if ($('message')) {
        $('message').textContent = 'Proforma enregistrée.';
    }

    alert('Proforma enregistrée dans l’historique.');
}

/* =========================================
   HISTORIQUE
========================================= */

function afficherHistorique() {

    const zone = $('historique');

    if (!zone) return;

    const liste = lireHistorique();

    if (!liste.length) {
        zone.innerHTML = '<p>Aucune proforma enregistrée.</p>';
        return;
    }

    zone.innerHTML = liste.map((p, i) => `
        <div class="historique-item">

            <strong>${p.numero || '(sans numéro)'}</strong>

            <span>${p.client || ''}</span>

            <span>${p.date || ''}</span>

            <strong>${fmt(p.ttc)} FBu</strong>

            <button type="button" data-pdf="${i}">
                PDF
            </button>

        </div>
    `).join('');
}

/* =========================================
   REGENERER PDF HISTORIQUE
========================================= */

async function regenererHistorique(index) {

    const liste = lireHistorique();
    const d = liste[index];

    if (!d) {
        alert('Proforma introuvable.');
        return;
    }

    try {
        await genererPDF(d);
    } catch (e) {
        console.error(e);
        alert('Erreur PDF : ' + e.message);
    }
}

/* =========================================
   EVENEMENTS DU TABLEAU
========================================= */

document.addEventListener('input', e => {

    const i = e.target.dataset.i;
    const champ = e.target.dataset.champ;

    if (i !== undefined && champ) {

        lignes[Number(i)][champ] = e.target.value;

        calculer();
    }
});

/* =========================================
   SUPPRESSION ET PDF HISTORIQUE
========================================= */

document.addEventListener('click', e => {

    const supprimer = e.target.dataset.supprimer;

    if (supprimer !== undefined) {

        lignes.splice(Number(supprimer), 1);

        afficherLignes();

        return;
    }

    const pdf = e.target.dataset.pdf;

    if (pdf !== undefined) {
        regenererHistorique(Number(pdf));
    }
});

/* =========================================
   BOUTON AJOUTER
========================================= */

if ($('ajouter')) {
    $('ajouter').addEventListener('click', () => {
        ajouterLigne();
    });
}

/* =========================================
   TVA
========================================= */

if ($('assujetti')) {
    $('assujetti').addEventListener('change', calculer);
}

if ($('tauxTva')) {
    $('tauxTva').addEventListener('change', calculer);
}

/* =========================================
   BOUTON GENERER
========================================= */

if ($('generer')) {

    $('generer').addEventListener('click', async () => {

        const d = donnees();

        if (!validerProforma(d)) return;

        memoriserPour(d.pour);

        try {
            await genererPDF(d);
        } catch (e) {
            console.error(e);
            alert('Erreur PDF : ' + e.message);
        }
    });
}

/* =========================================
   BOUTON NOUVELLE PROFORMA
========================================= */

if ($('nouvelle')) {

    $('nouvelle').addEventListener('click', () => {

        lignes = [];

        if ($('client')) $('client').value = '';
        if ($('dateDoc')) $('dateDoc').value = dateISO();
        if ($('numero')) $('numero').value = '';
        if ($('message')) $('message').textContent = '';

        ajouterLigne();
    });
}

/* =========================================
   BOUTON ENREGISTRER
========================================= */

if ($('enregistrer')) {
    $('enregistrer').addEventListener(
        'click',
        enregistrerProforma
    );
}

/* =========================================
   INITIALISATION
========================================= */

document.addEventListener('DOMContentLoaded', () => {

    if ($('dateDoc') && !$('dateDoc').value) {
        $('dateDoc').value = dateISO();
    }

    if ($('pour') && !$('pour').value) {
        $('pour').value = dernierPour();
    }

    if ($('lieu') && !$('lieu').value && lireParams().commune) {
        $('lieu').value = lireParams().commune;
    }

    if ($('tauxTva') && !$('tauxTva').value) {
        $('tauxTva').value = '10';
    }

    ajouterLigne();

    afficherHistorique();

    afficherSignature();

    calculer();
});
