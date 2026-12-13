"use strict";

/* ==========================================
   EMIX MANAGER
   BOUTON DE RETOUR UNIFORME
   - bouton flottant "Retour" sur les pages internes
   - gère la touche retour d'Android (Cordova)
   ========================================== */

(function () {

    var PAGE = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    var EST_ACCUEIL = PAGE === "dashboard.html";
    var EST_CONNEXION = PAGE === "index.html" || PAGE === "";

    function retourner() {

        var precedente = document.referrer || "";

        /* Revenir à la page précédente de l'application si elle est connue,
           sinon revenir au tableau de bord (jamais à la page de connexion). */

        if (
            precedente &&
            history.length > 1 &&
            !/index\.html/i.test(precedente) &&
            /\.html/i.test(precedente)
        ) {
            history.back();
            return;
        }

        location.href = "dashboard.html";

    }

    function creerBouton() {

        if (EST_ACCUEIL || EST_CONNEXION || document.getElementById("emixRetour")) {
            return;
        }

        var style = document.createElement("style");

        style.textContent =
            ".emix-retour{position:fixed;left:14px;bottom:calc(16px + env(safe-area-inset-bottom,0px));" +
            "z-index:9000;display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:0 20px 0 16px;" +
            "border-radius:24px;border:2px solid #ffc400;background:#0a4fc4;color:#fff;" +
            "font:700 15px/1 'Segoe UI',system-ui,Arial,sans-serif;text-decoration:none;cursor:pointer;" +
            "box-shadow:0 6px 18px rgba(6,26,64,.35);transition:transform .15s,background .15s}" +
            ".emix-retour:hover{background:#08327f;transform:translateY(-2px)}" +
            ".emix-retour:focus-visible{outline:3px solid #ffc400;outline-offset:3px}" +
            ".emix-retour svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.6;" +
            "stroke-linecap:round;stroke-linejoin:round}" +
            "body.avec-retour::after{content:\"\";display:block;height:74px}" +
            "@media print{.emix-retour{display:none!important}body.avec-retour::after{display:none}}";

        document.head.appendChild(style);

        var bouton = document.createElement("a");

        bouton.id = "emixRetour";
        bouton.className = "emix-retour";
        bouton.href = "dashboard.html";
        bouton.setAttribute("aria-label", "Retour");
        bouton.innerHTML =
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>' +
            "<span>Retour</span>";

        bouton.addEventListener("click", function (evenement) {
            evenement.preventDefault();
            retourner();
        });

        document.body.classList.add("avec-retour");
        document.body.appendChild(bouton);

    }

    /* TOUCHE RETOUR D'ANDROID */

    document.addEventListener("backbutton", function (evenement) {

        evenement.preventDefault();

        if (EST_ACCUEIL) {

            if (navigator.app && typeof navigator.app.exitApp === "function") {
                navigator.app.exitApp();
            }

            return;

        }

        if (EST_CONNEXION) {
            return;
        }

        retourner();

    }, false);

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", creerBouton);
    } else {
        creerBouton();
    }

})();
