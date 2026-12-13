/* EMIX MANAGER - interface Français / Kirundi. Langue conservée sur cet appareil. */
(function () {
  'use strict';
  const KEY = 'emix_langue';
  const translations = {
    "Accueil":"Ahabanza", "Produits":"Ibicuruzwa", "Stock":"Ububiko", "Ventes":"kugurisha", "Clients":"Abakiriya", "Dettes":"Amadeni", "Historique":"Kahise", "Rapports":"Raporo", "Paramètres":"Amagenampinduka", "Sauvegarde":"Kubika amakuru",
    "Tableau de bord":"Incamake y'ibikorwa", "Bienvenue !":"Murakaza neza !", "Bienvenue dans EMIX MANAGER":"Murakaza neza muri EMIX MANAGER", "Connectez-vous pour gérer":"Injira kugira ngo ucunge urudandazwa", "Nom d'utilisateur":"Izina ukoresha", "Mot de passe":"Ijambo kabanga", "SE CONNECTER":"KWINJIRA", "Se connecter":"Kwinjira", "Gestion commerciale et financière":"Ubuyobozi bw'ubudandaji n'ivy'amahera", "Gestion simple et efficace de votre établissement.":"Uburyo bworoshe kandi ngirakamaro bwo gucunga ikigo cawe.",
    "Nos services":"Serivisi zacu", "Choisissez un service pour continuer":"Hitamwo serivisi kugira ubandanye", "Rechercher un service":"Rondera serivisi", "Total produits":"Ibicuruzwa vyose", "Ventes du jour":"igurisha ry'uyu musi", "Total des ventes":"igurisha ryose", "Stock faible":"Ububiko buri hasi", "Dettes restantes":"Amadeni asigaye", "Total clients":"Abakiriya bose", "Ventes des 7 derniers jours":"Idugurisha ry'imisi 7 iheze", "Dernières ventes":"Idugurisha riheruka", "Produits à réapprovisionner":"Ibicuruzwa vyo kwongera mu bubiko", "Surveillance du stock":"Gukurikirana ububiko", "Consultez régulièrement votre stock pour éviter les ruptures.":"Suzuma ububiko kenshi kugira ntihagire ibicuruzwa bibura.", "Créateur de l'application":"Uwakoze iyi porogarama", "Adresse e-mail":"Imeyili", "Téléphone":"Telefone", "Alertes":"Imenyesha", "Plus":"Ibindi", "Favoris":"Ivyatoranijwe",
    "Gestion des produits":"Gucunga ibicuruzwa", "Type d'activité":"Ubwoko bw'igikorwa", "Ajouter un produit":"Ongerako igicuruzwa", "Code du produit (automatique)":"Kode y'igicuruzwa (yikora)", "Nom du produit *":"Izina ry'igicuruzwa *", "Catégorie":"Icitwa c'igicuruzwa", "Unité":"Igipimo", "Pièce":"Ikintu kimwe", "Sac":"Umufuko", "Kilogramme":"Ikilo", "Mètre":"Imetero", "Litre":"Litiro", "Boîte":"Agasandugu", "Paquet":"Ipaki", "Prix d'achat (FBu) *":"Igiciro co kugura (FBu) *", "Prix de vente (FBu) *":"Igiciro co kugurisha (FBu) *", "Quantité initiale *":"Igitigiri ca mbere *", "Seuil d'alerte *":"Igipimo c'imburi *", "Enregistrer le produit":"Bika igicuruzwa", "ENREGISTRER LE PRODUIT":"BIKA IGICURUZWA", "ANNULER LA MODIFICATION":"HEZA GUHINDURA", "Liste des produits":"Urutonde rw'ibicuruzwa", "Aucun produit enregistré.":"Nta gicuruzwa kirabikwa.", "Produit":"Igicuruzwa", "Prix achat":"Igiciro co kugura", "Prix vente":"Igiciro co kugurisha", "Quantité":"Igitigiri", "Statut":"Uko vyifashe", "Actions":"Ibikorwa",
    "Gestion du stock":"Gucunga ububiko", "Suivi des entrées, sorties et quantités disponibles.":"Gukurikirana ivyinjira, ibisohoka n'igitigiri gisigaye.", "Produits enregistrés":"Ibicuruzwa vyanditswe", "Produits en alerte":"Ibidandazwa biriko birahera", "Produits en rupture":"Ibidandazwa vyaheze", "Quantité totale en stock":"Igitigiri cose kiri mu bubiko", "Enregistrer un mouvement de stock":"Andika ihinduka ry'ububiko", "Choisir un produit":"Hitamwo igicuruzwa", "Type de mouvement":"Ubwoko bw'ihinduka", "Entrée de stock":"Kwinjiza mu bubiko", "Sortie de stock":"Gusohora mu bubiko", "Ajustement du stock":"Gutunganya igitigiri c'ububiko", "Motif / Observation":"Imvo / Ic'ibonekeje", "ENREGISTRER LE MOUVEMENT":"BIKA IHIRINDUKA", "État actuel du stock":"Uko ububiko bwifashe ubu", "Historique des mouvements":"Kahise k'ihinduka ry'ububiko", "Aucun mouvement enregistré.":"Nta hinduka rirandikwa.",
    "Gestion des ventes":"Gucunga idugurisha", "Enregistrer les ventes et suivre les paiements des clients.":"Andika idugurisha kandi ukurikirane amahera y'abakiriya.", "Nouvelle vente":"Idugurisha rishasha", "Mode de paiement":"Uburyo bwo kuriha", "Comptant":"Amahera ako kanya", "À crédit":"Ideni", "Nom du client":"Izina ry'umukiriya", "Téléphone du client":"Telefone y'umukiriya", "Montant payé (FBu)":"Amahera yatanzwe (FBu)", "Le paiement au comptant doit être intégral.":"Iyo ari kuriha ako kanya, amahera ategerezwa kuba yose.", "PRODUITS VENDUS":"IBICURUZWA VYAGUZWE", "Produits vendus":"Ibicuruzwa vyaguzwe", "Prix unitaire":"Igiciro c'ikintu kimwe", "Sous-total":"Igiteranyo c'agace", "Action":"Igikorwa", "Ajoutez un produit pour commencer.":"Ongerako igicuruzwa kugira utangure.", "+ AJOUTER UN PRODUIT":"+ ONGERAKO IGICURUZWA", "Montant total":"Amahera yose hamwe", "Montant payé":"Amahera yatanzwe", "Reste à payer":"Amahera asigaye kuriha", "ENREGISTRER LA VENTE":"BIKA IDUGURISHA", "ANNULER":"HEZA", "Historique des ventes":"Kahise k'idugurisha", "Numéro":"Nomero", "Date":"Itariki", "Client":"Umukiriya", "Total":"Vyose hamwe", "Payé":"Yatanzwe", "Reste":"Asigaye", "Reçu":"Inyemezabwishyu", "Chargement de l'historique...":"Turiko turarondera kahise...",
    "Gestion des clients":"Gucunga abakiriya", "Enregistrement et suivi de votre clientèle.":"Kwandika no gukurikirana abakiriya bawe.", "Ajouter un client":"Ongerako umukiriya", "Nom complet *":"Amazina yose *", "Téléphone *":"Telefone *", "Adresse / Localité":"Aderesi / Ahantu aba", "Observation":"Ico kwibukiranya", "ENREGISTRER LE CLIENT":"BIKA UMUKIRIYA", "Liste des clients":"Urutonde rw'abakiriya", "Nom complet":"Amazina yose", "Adresse":"Aderesi", "Chargement des clients...":"Turiko turarondera abakiriya...",
    "Gestion des dettes clients":"Gucunga amadeni y'abakiriya", "Suivi des crédits et des remboursements":"Gukurikirana amadeni n'ayo bishuye", "Dettes totales restantes":"Amadeni yose asigaye", "Nombre de ventes impayées":"Idugurisha ritari bwishyurwe", "Remboursements enregistrés":"Amafaranga yishuwe yanditswe", "Enregistrer un remboursement":"Andika amahera yishuwe", "Sélectionne une vente à crédit puis indique le montant reçu.":"Hitamwo ideni hanyuma wandike amahera yakiriwe.", "Dette du client":"Ideni ry'umukiriya", "Choisir une dette client":"Hitamwo ideni ry'umukiriya", "Dette restante":"Ideni risigaye", "Montant remboursé (FBu)":"Amahera yishuwe (FBu)", "Enregistrer le remboursement":"Bika amahera yishuwe", "Liste des dettes clients":"Urutonde rw'amadeni y'abakiriya", "Montant total":"Amahera yose", "Déjà payé":"Amahera amaze gutangwa", "Chargement des dettes...":"Turiko turarondera amadeni...", "Historique des remboursements":"Kahise k'amahera yishuwe", "Aucun remboursement enregistré.":"Nta mahera yishuwe arandikwa.",
    "Historique des opérations":"Kahise k'ibikorwa", "Consultez toutes les activités de votre établissement.":"Raba ibikorwa vyose vy'ikigo cawe.", "Nombre d'opérations":"Igitigiri c'ibikorwa", "Total des remboursements":"Amahera yose yishuwe", "Liste des opérations":"Urutonde rw'ibikorwa", "Tous les types":"Ubwoko bwose", "Ventes":"Idugurisha", "Remboursements":"Amahera yishuwe", "Entrées de stock":"Ibintu vyinjiye mu bubiko", "Sorties de stock":"Ibintu vyasohotse mu bubiko", "Ajustements de stock":"Ihindurwa ry'ububiko", "Référence":"Inomero y'ikimenyetso", "Client / Produit":"Umukiriya / Igicuruzwa", "Détails":"Ibisobanuro", "Chargement de l’historique...":"Turiko turarondera kahise...",
    "Rapports et statistiques":"Raporo n'imibare", "Analyse des activités et des résultats de votre établissement.":"Isesengura ry'ibikorwa n'ivyavuye mu kigo cawe.", "Télécharger le rapport CSV":"Kuraho raporo ya CSV", "Exporter le rapport PDF":"Sohora raporo ya PDF", "Période du rapport":"Igihe ca raporo", "Date de début":"Itariki yo gutangura", "Date de fin":"Itariki yo kurangiza", "Générer le rapport":"Kora raporo", "Aujourd'hui":"Uyu musi", "Ce mois":"Uku kwezi", "Cette année":"Uyu mwaka", "Résumé de la période":"Incamake y'iki gihe", "Chiffre d'affaires":"Amafaranga yinjiye mu idandazwa", "Paiements initiaux des ventes":"Amahera yatanzwe mu ntango y'idugurisha", "Dettes restantes sur les ventes":"Amadeni asigaye ku idugurisha", "Remboursements reçus pendant la période":"Amahera yishuwe muri iki gihe", "Bénéfice brut estimé":"Inyungu mbumbe yagereranijwe", "Nombre de ventes":"Igitigiri c'idugurisha", "Détail des ventes":"Ibisobanuro vy'idugurisha", "N° vente":"Nomero y'idugurisha", "Mode":"Uburyo", "Paiement initial":"Amahera yatanzwe mu ntango", "Aucune vente pour cette période.":"Nta dugurisha muri iki gihe.", "TABLEAU DES PRODUITS VENDUS":"URUTONDE RW'IBICURUZWA VYAGUZWE", "Code":"Kode", "Quantité vendue":"Igitigiri caguzwe", "Prix moyen":"Igiciro mpuzandengo", "Bénéfice":"Inyungu", "Aucun produit vendu pour cette période.":"Nta gicuruzwa cagurishijwe muri iki gihe.", "Détail des remboursements":"Ibisobanuro vy'amahera yishuwe", "Aucun remboursement pour cette période.":"Nta mahera yishuwe muri iki gihe.",
    "Paramètres de l'établissement":"Amagenamiterere y'ikigo", "Renseignez les informations de votre établissement.":"Uzuza amakuru yerekeye ikigo cawe.", "Elles pourront apparaître sur les documents de gestion.":"Ashobora kugaragara ku nyandiko z'ubuyobozi.", "Nom de l'établissement *":"Izina ry'ikigo *", "Devise *":"Ifaranga *", "Enregistrer les paramètres":"Bika amagenamiterere", "Retour au tableau de bord":"Subira ku ncamake y'ibikorwa", "SECURITE ET IDENTIFIANTS":"UMUTEKANO N'AMAZINA YO KWINJIRA", "Sécurité du compte EMIX":"Umutekano wa konti ya EMIX", "Modifiez le nom d'utilisateur et le mot de passe utilisés pour accéder à EMIX MANAGER.":"Hindura izina n'ijambobanga ukoresha winjira muri EMIX MANAGER.", "Pour votre sécurité, le mot de passe actuel est obligatoire avant toute modification.":"Ku mutekano wawe, ijambobanga ukoresha ubu rirakenewe imbere yo kugira ico uhindura.", "Nouveau nom d'utilisateur":"Izina rishasha ry'ukoresha", "Mot de passe actuel":"Ijambobanga ukoresha ubu", "Nouveau mot de passe":"Ijambobanga rishasha", "Confirmer le nouveau mot de passe":"Subiramwo ijambobanga rishasha", "Modifier mes identifiants":"Hindura amakuru yo kwinjira", "Aperçu des informations":"Incamake y'amakuru", "Établissement :":"Ikigo :", "Non configuré":"Ntibiratunganywa", "Non renseigné":"Nta makuru yatanzwe", "Non renseignée":"Nta makuru yatanzwe",
    "Créer une sauvegarde":"Kora kopi y'ububiko", "Télécharger ma sauvegarde":"Kuraho kopi y'amakuru", "Restaurer une sauvegarde":"Subizaho amakuru yabitswe", "Sélectionnez un fichier JSON précédemment créé avec EMIX MANAGER.":"Hitamwo dosiye JSON yakozwe imbere n'EMIX MANAGER.", "Restaurer les données":"Subizaho amakuru", "Retour au tableau de bord":"Subira ku ncamake y'ibikorwa", "Retour":"Subira inyuma", "RETOUR":"SUBIRA INYUMA", "← Tableau de bord":"← Incamake y'ibikorwa", "← Retour au tableau de bord":"← Subira ku ncamake y'ibikorwa",
    "Nouvelle facture proforma":"Fagitire proforma nshasha", "Factures proforma":"Fagitire proforma", "Numéro proforma":"Nomero ya proforma", "Désignations":"Ibisobanuro vy'ibicuruzwa", "Ajouter une ligne":"Ongerako umurongo", "Signature / cachet":"Umukono / Ikidodo", "facultatif":"si ngombwa", "Retirer l'image":"Kuraho ishusho", "Inclure la signature sur le PDF":"Shiramwo umukono muri PDF", "Assujetti à la TVA":"Atanga TVA", "Générer le PDF A4":"Kora PDF A4", "Enregistrer la proforma":"Bika proforma", "Nouvelle proforma":"Proforma nshasha", "Historique des proformas":"Kahise ka proforma", "Lieu":"Ahantu", "Client":"Umukiriya", "Date":"Itariki"
  };
  const originalText = new WeakMap();
  const originalAttrs = new WeakMap();
  let current = localStorage.getItem(KEY) === 'rn' ? 'rn' : 'fr';
  const norm = s => String(s).replace(/\s+/g, ' ').trim();
  function translateValue(value) {
    const key = norm(value);
    if (current !== 'rn' || !key) return value;
    return translations[key] || value;
  }
  function walk(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!originalText.has(node)) originalText.set(node, node.nodeValue);
      const original = originalText.get(node);
      const translated = translateValue(original);
      if (node.nodeValue !== translated) node.nodeValue = translated;
    }
    const els = root.nodeType === 1 ? [root, ...root.querySelectorAll('*')] : [...root.querySelectorAll('*')];
    els.forEach(el => {
      ['placeholder','title','aria-label'].forEach(attr => {
        if (!el.hasAttribute(attr)) return;
        let saved = originalAttrs.get(el);
        if (!saved) { saved = {}; originalAttrs.set(el, saved); }
        if (!(attr in saved)) saved[attr] = el.getAttribute(attr);
        const v = translateValue(saved[attr]);
        if (el.getAttribute(attr) !== v) el.setAttribute(attr, v);
      });
    });
  }
  function apply(lang) {
    current = lang === 'rn' ? 'rn' : 'fr';
    localStorage.setItem(KEY, current);
    document.documentElement.lang = current === 'rn' ? 'rn' : 'fr';
    walk(document.body);
    document.querySelectorAll('[data-emix-language]').forEach(s => s.value = current);
    document.title = current === 'rn' ? translateValue(document.title) : document.title;
  }
  function addSelector() {
    if (document.getElementById('emixLanguageSelect')) return;
    const host = document.querySelector('.parametres-container') || document.querySelector('main') || document.body;
    const card = document.createElement('section');
    card.className = 'parametres-card emix-language-card';
    card.style.cssText = 'margin:14px 0;padding:16px;border:1px solid #dbe4ef;border-radius:14px;background:#fff;';
    card.innerHTML = '<h2 data-emix-lang-title>Langue de l’application / Ururimi rw porogarama</h2><p>Choisissez la langue utilisée dans EMIX MANAGER. Votre choix sera conservé après fermeture de l’application.</p><label for="emixLanguageSelect">Langue / Ururimi</label><select id="emixLanguageSelect" data-emix-language style="display:block;width:100%;max-width:360px;padding:12px;border:1px solid #b8c7d8;border-radius:8px;margin-top:8px"><option value="fr">Français</option><option value="rn">Ikirundi</option></select>';
    host.insertBefore(card, host.firstChild);
    card.querySelector('select').addEventListener('change', e => apply(e.target.value));
  }
  document.addEventListener('DOMContentLoaded', function () {
    if (location.pathname.toLowerCase().endsWith('parametres.html')) addSelector();
    apply(current);
    const observer = new MutationObserver(records => records.forEach(r => r.addedNodes.forEach(n => { if (n.nodeType === 1 || n.nodeType === 3) walk(n.nodeType === 1 ? n : n.parentElement); })));
    observer.observe(document.body, { childList: true, subtree: true });
  });
  // Les messages standards sont aussi traduits lorsqu'ils sont déclenchés par les modules.
  const nativeAlert = window.alert.bind(window);
  window.alert = msg => nativeAlert(translateValue(msg));
  const nativeConfirm = window.confirm.bind(window);
  window.confirm = msg => nativeConfirm(translateValue(msg));
})();
