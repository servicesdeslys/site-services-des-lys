(function () {
  "use strict";
  var CFG = window.SDL_CONFIG || {};
  var TEL = CFG.TELEPHONE || "06 83 55 77 40", TEL_LIEN = CFG.TELEPHONE_LIEN || "+33683557740";
  var MSG_OK = CFG.MESSAGE_ENVOI || "Demande bien reçue. Je vérifie ma disponibilité et je vous recontacte rapidement avec votre devis.";
  var ERP = (CFG.ERP_URL || "").replace(/\/$/, "");
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var EUR = function (n) { return (Math.round(n * 100) / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €"; };
  var dateFr = function (iso) { return iso ? new Date(iso + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : ""; };
  var lien = '<a href="tel:' + TEL_LIEN + '">' + TEL + "</a>";

  var S = {
    carte: null, groupes: [], parId: {}, cats: [], convives: 30, liaison: "froide", client: "", panier: {}, ordre: [], services: {}, rubrique: "tout",
    etape: 0, max: 0, aideEtape: 0, parcours: "", envoye: false,
    aide: { occ: "", nb: 30, date: "", budget: "", liaison: "" }, aller: "",
    infos: { type_client: "Particulier", recontact: "Téléphone", mode: "Livraison", acces: [], equipements: [], regimes: [], extras: [], groupes: [] }
  };
  var I = S.infos;

  /* ---------- Carte ---------- */
  function erreurCarte(msg) {
    var z = $("v-entree").querySelector(".entree-in");
    z.insertAdjacentHTML("beforeend", '<p class="tel-entree">' + msg + " Appelez-nous au " + lien + ".</p>");
    document.querySelectorAll("[data-aller]").forEach(function (b) { b.disabled = true; });
  }
  function charger() {
    var url = ERP ? ERP + "/api/public/carte" + (CFG.CARTE_VERSION ? "?version=" + encodeURIComponent(CFG.CARTE_VERSION) : "") : (CFG.CARTE_SECOURS || "../assets/carte-exemple.json");
    return fetch(url, { headers: { Accept: "application/json" } }).then(function (r) {
      if (r.status === 503) throw { ferme: true };
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (d) {
      if (d.ouvert === false) throw { ferme: true };
      S.carte = d;
      var g = {};
      (d.plats || []).forEach(function (p) {
        S.parId[p.id] = p;
        var k = p.plat || p.id;
        if (!g[k]) { g[k] = { cle: k, nom: p.nom, cats: p.categories || [], rows: [] }; S.groupes.push(g[k]); }
        g[k].rows.push(p);
        (p.categories || []).forEach(function (c) { if (S.cats.indexOf(c) < 0) S.cats.push(c); });
      });
      S.groupes.forEach(function (gr) {
        gr.rows.sort(function (a, b) { return prixBase(b) - prixBase(a); });
        gr.max = prixBase(gr.rows[0]); gr.min = prixBase(gr.rows[gr.rows.length - 1]);
      });
    });
  }
  function prixBase(p) { return Number(p.plateau ? p.plateau.prixHT : p.prixHT) || 0; }
  function choixDefaut(p) { var c = {}; (p.choix || []).forEach(function (t) { c[t.id] = t.defaut || (t.options[0] && t.options[0].nom); }); return c; }
  function prixUnitaire(p, choix) {
    var u = prixBase(p);
    (p.choix || []).forEach(function (t) { var o = t.options.find(function (x) { return x.nom === choix[t.id]; }); if (o) u += Number(o.supplementHT) || 0; });
    return u;
  }
  /* ---------- TVA : le taux dépend de la commande ---------- */
  var pro = function () { return S.client === "pro"; };
  var suf = function () { return pro() ? " HT" : " TTC"; };
  function nourriture() { return S.ordre.some(function (c) { return S.panier[c]; }); }
  function avecService() {
    if (!nourriture()) return false;
    if (I.personnel && I.personnel !== "Sans personnel") return true;
    return ((S.carte && S.carte.services) || []).some(function (s) { return S.services[s.id] && (s.nature === "personnel" || s.nature === "service"); });
  }
  function ctxTva() { return { service: avecService(), nourriture: nourriture(), mode: S.liaison === "chaude" ? "chaude" : "froide" }; }
  function moteurActif() { return (S.carte.plats || []).some(function (p) { return p.nature; }); }
  function taux(x, genre, c) {
    if (!x.nature) return Number(x.tva) || (genre === "service" ? 20 : 10);
    if (x.nature === "alcool") return 20;
    if (c.nourriture && c.service) return 10;
    if (x.nature === "boisson") return 5.5;
    if (x.nature === "plat") return c.mode === "chaude" ? 10 : 5.5;
    if (x.nature === "livraison" && c.nourriture) return c.mode === "chaude" ? 10 : 5.5;
    return 20;
  }
  function aff(p, ht, c) { return pro() ? ht : ht * (1 + taux(p, "plat", c || ctxTva()) / 100); }
  function qteDefaut(p) { return p.plateau ? 1 : S.convives; }
  function libUnite(p, q) { return p.plateau ? (q > 1 ? "plateaux" : "plateau") : (q > 1 ? "portions" : "portion"); }
  function libPlat(p) { return p.nom + (p.variante ? " · " + p.variante : ""); }
  function libChoix(p, c) { return (p.choix || []).filter(function (t) { return t.options.length > 1; }).map(function (t) { return c[t.id]; }).filter(Boolean).join(" · "); }

  function calcul() {
    var L = [], ht = 0, tva = {}, c = ctxTva();
    S.ordre.forEach(function (cle) {
      var e = S.panier[cle]; if (!e) return; var p = S.parId[e.id]; if (!p) return;
      var q = e.auto ? qteDefaut(p) : e.qte, u = prixUnitaire(p, e.choix), t = u * q, tx = taux(p, "plat", c);
      ht += t; tva[tx] = (tva[tx] || 0) + t * tx / 100;
      L.push({ p: p, q: q, u: u, ht: t, ttc: t * (1 + tx / 100), tx: tx, choix: e.choix, lib: libChoix(p, e.choix) });
    });
    (S.carte.services || []).forEach(function (s) {
      var q = S.services[s.id]; if (!q) return;
      var t = (Number(s.prixHT) || 0) * q, tx = taux(s, "service", c);
      ht += t; tva[tx] = (tva[tx] || 0) + t * tx / 100;
      L.push({ service: s, q: q, ht: t, ttc: t * (1 + tx / 100), tx: tx });
    });
    var tv = 0; Object.keys(tva).forEach(function (k) { tv += tva[k]; });
    return { L: L, ht: ht, tva: tva, ttc: ht + tv, ctx: c };
  }

  /* ---------- Navigation ---------- */
  function vue(v) {
    ["entree", "qui", "aide", "composer"].forEach(function (x) { $("v-" + x).classList.toggle("on", x === v); });
    $("changer").hidden = v === "entree" || v === "qui" || S.envoye;
    document.body.dataset.vue = v;
    window.scrollTo(0, 0);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-aller]"); if (!b || !S.carte) return;
    S.aller = b.dataset.aller;
    if (!S.client) { vue("qui"); return; }
    demarrer();
  });
  function demarrer() {
    if (S.aller === "composer") { S.parcours = "composer"; S.etape = 0; rendre(); vue("composer"); }
    else { S.parcours = "aide"; S.aideEtape = 0; scene(); vue("aide"); }
  }
  function choisirClient(v) { S.client = v; I.type_client = v === "pro" ? "Professionnel" : "Particulier"; }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-client]"); if (!b || !S.carte) return;
    choisirClient(b.dataset.client); demarrer();
  });
  $("changer").onclick = function () { vue("entree"); };

  /* ---------- J'ai besoin d'aide ---------- */
  var OCC = [["entreprise", "Un repas d'entreprise"], ["mariage", "Un mariage"], ["anniversaire", "Un anniversaire"], ["association", "Une fête d'association"], ["autre", "Autre chose"]];
  var BUD = [["bas", "Moins de 15 €", 0, 15], ["moyen", "15 à 25 €", 15, 25], ["haut", "Plus de 25 €", 25, 999], ["nsp", "Je ne sais pas", 0, 999]];
  var QA = ["Pour quelle occasion ?", "Combien serez-vous ?", "Quand ?", "Quel budget par personne ?", "Comment recevez-vous votre buffet ?", "Voilà ce que je vous propose."];
  function phrase() {
    var A = S.aide, b = function (v) { return "<span>" + esc(v) + "</span>"; };
    if (!A.occ) { $("phrase").innerHTML = "Votre buffet se compose ici, mot après mot."; return; }
    var h = b(OCC.find(function (o) { return o[0] === A.occ; })[1]) + " pour " + b(A.nb) + " personnes";
    if (A.date) h += ", le " + b(dateFr(A.date));
    if (A.budget && A.budget !== "nsp") h += ", autour de " + b(BUD.find(function (x) { return x[0] === A.budget; })[1].toLowerCase()) + " par personne";
    if (A.liaison) h += ", " + b(A.liaison === "froide" ? "livré froid" : A.liaison === "chaude" ? "livré chaud" : "livré froid ou chaud");
    $("phrase").innerHTML = h + ".";
  }
  function ttcRow(p) { return aff(p, prixUnitaire(p, choixDefaut(p)), { service: false, nourriture: true, mode: S.aide.liaison === "chaude" ? "chaude" : "froide" }); }
  function propositions() {
    var A = S.aide, bud = BUD.find(function (x) { return x[0] === A.budget; }) || BUD[3];
    var parCat = S.cats.map(function (c) {
      return S.groupes.filter(function (g) { return g.cats[0] === c; })
        .map(function (g) { return g.rows.filter(function (r) { return !r.plateau; }); })
        .reduce(function (a, b) { return a.concat(b); }, [])
        .sort(function (a, b) { return ttcRow(a) - ttcRow(b); });
    }).filter(function (l) { return l.length; });
    var plafond = bud[0] === "nsp" ? 30 : bud[3];
    function compose(prendre) {
      var sel = [], ttc = 0;
      parCat.forEach(function (l) {
        var ok = l.filter(function (p) { return ttc + ttcRow(p) <= plafond + 0.001; });
        if (!ok.length) return;
        var p = prendre(ok); sel.push(p); ttc += ttcRow(p);
      });
      return { sel: sel, ttc: ttc };
    }
    var a = compose(function (l) { return l[0]; });
    var b = compose(function (l) { return l[l.length - 1]; });
    var c = compose(function (l) { return l[Math.floor(l.length / 2)]; });
    var cle = function (x) { return x.sel.map(function (p) { return p.id; }).join(); };
    var deuxieme = [b, c].find(function (x) { return x.sel.length && cle(x) !== cle(a); });
    var out = [{ nom: "L'essentiel", r: a }];
    if (deuxieme) out.push({ nom: deuxieme === b ? "Le généreux" : "L'équilibré", r: deuxieme });
    return out;
  }
  function scene() {
    var A = S.aide, st = S.aideEtape; $("v-aide").dataset.c = st % 4; phrase();
    var h = '<h1 class="q">' + QA[st] + "</h1>";
    var mots = function (l, cle) { return '<div class="mots">' + l.map(function (o) { return '<button type="button" class="mot" data-cle="' + cle + '" data-v="' + o[0] + '" aria-pressed="' + (A[cle] === o[0]) + '"><span>' + esc(o[1]) + "</span></button>"; }).join("") + "</div>"; };
    if (st === 0) h += mots(OCC, "occ");
    if (st === 1) h += '<div class="gros"><button type="button" class="rond" data-n="-5" aria-label="Cinq de moins">−</button><output>' + A.nb + '</output><button type="button" class="rond" data-n="5" aria-label="Cinq de plus">+</button></div><p class="sub">Enfants compris. Vous pourrez ajuster ensuite.</p>';
    if (st === 2) h += '<input class="champ" type="date" id="a-date" value="' + esc(A.date) + '" aria-label="Date de la réception"><p class="sub">Je vérifie ensuite ma disponibilité pour ce jour-là.</p>';
    if (st === 3) h += mots(BUD.map(function (b) { return [b[0], b[1]]; }), "budget") + '<p class="sub">Prix' + suf() + ' par personne, hors livraison et service.</p>';
    if (st === 4) h += mots([["froide", "Livré froid, je réchauffe sur place"], ["chaude", "Livré chaud, prêt à servir"], ["nsp", "Peu importe"]], "liaison");
    if (st === 5) {
      var P = propositions(); S._props = P;
      h += '<p class="intro-prop">Pour ' + A.nb + ' personnes, voici ' + (P.length > 1 ? "deux menus composés à partir de la carte. Choisissez-en un" : "un menu composé à partir de la carte. Choisissez-le") + ', vous pourrez tout modifier.</p><div class="props">';
      P.forEach(function (x, i) {
        h += '<div class="prop"><h3>' + esc(x.nom) + "</h3><p>" + x.r.sel.map(function (p) { return esc(libPlat(p)); }).join(", ") + '</p><p class="px"><b>' + EUR(x.r.ttc * A.nb) + "</b>" + suf() + " environ, soit " + EUR(x.r.ttc) + ' par personne</p><button type="button" class="mot" data-prop="' + i + '"><span>Choisir ce menu</span></button></div>';
      });
      h += '</div><p class="sub">Estimation indicative, hors livraison et service. Le devis fait foi.</p>';
    }
    $("scene").innerHTML = h;
    $("a-ret").style.visibility = st ? "visible" : "hidden";
    $("a-suiv").hidden = st === 5;
    $("a-suiv").innerHTML = "<span>" + (st === 4 ? "Voir mes deux menus" : "Continuer") + "</span>";
  }
  $("scene").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.cle) { S.aide[b.dataset.cle] = b.dataset.v; scene(); }
    if (b.dataset.n) { S.aide.nb = Math.max(5, S.aide.nb + Number(b.dataset.n)); scene(); }
    if (b.dataset.prop) choisirMenu(S._props[Number(b.dataset.prop)]);
  });
  $("scene").addEventListener("input", function (e) { if (e.target.id === "a-date") { S.aide.date = e.target.value; phrase(); } });
  $("a-suiv").onclick = function () { if (S.aideEtape === 0 && !S.aide.occ) S.aide.occ = "autre"; S.aideEtape = Math.min(5, S.aideEtape + 1); scene(); window.scrollTo(0, 0); };
  $("a-ret").onclick = function () { S.aideEtape = Math.max(0, S.aideEtape - 1); scene(); };
  function choisirMenu(x) {
    S.panier = {}; S.ordre = []; S.convives = S.aide.nb; I.convives = S.aide.nb;
    x.r.sel.forEach(function (p) { var cle = p.plat || p.id; S.panier[cle] = { id: p.id, choix: choixDefaut(p), auto: true, qte: qteDefaut(p) }; S.ordre.push(cle); });
    if (S.aide.liaison === "froide" || S.aide.liaison === "chaude") S.liaison = S.aide.liaison;
    if (S.aide.date) I.date = S.aide.date;
    var o = OCC.find(function (z) { return z[0] === S.aide.occ; }); if (o) I.occasion = { entreprise: "Repas d'entreprise", mariage: "Mariage", anniversaire: "Anniversaire", association: "Fête d'association", autre: "Autre" }[o[0]];
    I.menu_propose = x.nom; S.etape = 0; S.parcours = "aide"; rendre(); vue("composer");
  }

  /* ---------- Composer ---------- */
  var ETAPES = ["Votre menu", "Votre réception", "Lieu et logistique", "Service", "Vos coordonnées"];
  function rendre() {
    if (S.envoye) return;
    S.max = Math.max(S.max, S.etape);
    $("etapes").innerHTML = ETAPES.map(function (t, i) { return '<button type="button" data-et="' + i + '"' + (i === S.etape ? ' aria-current="step"' : "") + (i > S.max ? " disabled" : "") + ">" + (i + 1) + ". " + t + "</button>"; }).join("");
    $("pane").innerHTML = S.etape === 0 ? paneMenu() : paneInfos(S.etape);
    ticket();
  }
  function garderScroll(f) { var y = window.scrollY; f(); window.scrollTo(0, y); }
  $("etapes").addEventListener("click", function (e) { var b = e.target.closest("[data-et]"); if (!b || b.disabled) return; S.etape = Number(b.dataset.et); rendre(); window.scrollTo(0, 0); });

  function paneMenu() {
    var h = '<h1>Composez votre buffet</h1><p class="ent">Ajoutez vos plats, l\'estimation se met à jour en direct.</p>';
    h += '<div class="reglages"><label for="nb">Convives</label><input class="num" id="nb" type="number" min="1" inputmode="numeric" value="' + S.convives + '"></div>';
    h += '<div class="reglages"><span class="lab">Vous êtes</span><span class="pil">' + [["part", "Particulier"], ["pro", "Professionnel"]].map(function (l) { return '<button type="button" data-cli="' + l[0] + '" aria-pressed="' + (S.client === l[0]) + '">' + l[1] + "</button>"; }).join("") + "</span></div>";
    h += '<div class="reglages"><span class="lab">Comment recevez-vous votre buffet ?</span><span class="pil">' + [["chaude", "Livré chaud, prêt à servir"], ["froide", "Livré froid, je réchauffe sur place"]].map(function (l) { return '<button type="button" data-lia="' + l[0] + '" aria-pressed="' + (S.liaison === l[0]) + '">' + l[1] + "</button>"; }).join("") + "</span></div>";
    h += '<div class="rubs"><button type="button" data-rub="tout" aria-pressed="' + (S.rubrique === "tout") + '">Tout</button>' + S.cats.map(function (c) { return '<button type="button" data-rub="' + esc(c) + '" aria-pressed="' + (S.rubrique === c) + '">' + esc(c) + "</button>"; }).join("") + "</div>";
    S.cats.forEach(function (c) {
      if (S.rubrique !== "tout" && S.rubrique !== c) return;
      var gs = S.groupes.filter(function (g) { return S.rubrique === "tout" ? g.cats[0] === c : g.cats.indexOf(c) >= 0; }).sort(function (a, b) { return b.max - a.max; });
      if (!gs.length) return;
      h += '<h2 class="rub-titre">' + esc(c) + '</h2><div class="cartes">' + gs.map(carteGroupe).join("") + "</div>";
    });
    h += '<div class="actions-etape" style="margin-top:22px"><span></span><button type="button" class="btn btn-pet" data-suite="1"' + (S.ordre.length ? "" : " disabled") + ">Continuer : votre réception</button></div>";
    return h;
  }
  function carteGroupe(g) {
    var e = S.panier[g.cle], on = !!e, p = on ? S.parId[e.id] : g.rows[0];
    var cx = ctxTva(), dep = g.rows.length > 1 ? "Dès " + EUR(aff(g.rows[g.rows.length - 1], g.min, cx)) : EUR(aff(g.rows[0], g.max, cx));
    var unite = p.plateau ? "plateau" : "portion";
    var h = '<div class="cp' + (on ? " on" : "") + '"><button type="button" class="tete" data-g="' + esc(g.cle) + '" aria-pressed="' + on + '"><h3>' + esc(g.nom) + "</h3>";
    if (g.rows.length === 1 && p.variante) h += '<p class="d">' + esc(p.variante) + "</p>";
    if (p.plateau && p.plateau.pieces) h += '<p class="d">' + p.plateau.pieces + " pièces" + (p.plateau.longueurCm ? ", " + p.plateau.longueurCm + " x " + p.plateau.largeurCm + " cm" : "") + "</p>";
    h += '<span class="pr"><span>' + dep + suf() + " / " + unite + "</span><i>" + (on ? "Retirer" : "Ajouter") + "</i></span></button>";
    if (on) {
      if (g.rows.length > 1) {
        h += '<div class="gr">Format</div><div class="pil">' + g.rows.map(function (r) { return '<button type="button" data-g="' + esc(g.cle) + '" data-row="' + esc(r.id) + '" aria-pressed="' + (r.id === e.id) + '">' + esc(r.variante || r.nom) + " <small>" + EUR(aff(r, prixBase(r), cx)) + (pro() ? " HT" : "") + "</small></button>"; }).join("") + "</div>";
      }
      (p.choix || []).forEach(function (t) {
        if (t.options.length < 2) return;
        h += '<div class="gr">' + esc(t.nom) + '</div><div class="pil">' + t.options.map(function (o) {
          var s = Number(o.supplementHT) || 0;
          return '<button type="button" data-g="' + esc(g.cle) + '" data-tiroir="' + esc(t.id) + '" data-opt="' + esc(o.nom) + '" aria-pressed="' + (e.choix[t.id] === o.nom) + '">' + esc(o.nom) + (s ? " <small>+" + EUR(aff(p, s, cx)) + (pro() ? " HT" : "") + "</small>" : "") + "</button>";
        }).join("") + "</div>";
      });
      var q = e.auto ? qteDefaut(p) : e.qte;
      h += '<div class="qte"><label for="q-' + esc(g.cle) + '">Quantité</label><input class="num" id="q-' + esc(g.cle) + '" type="number" min="1" inputmode="numeric" data-qte="' + esc(g.cle) + '" value="' + q + '"><span>' + libUnite(p, q) + "</span></div>";
    }
    return h + "</div>";
  }

  $("pane").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.cli) { choisirClient(b.dataset.cli); garderScroll(rendre); return; }
    if (b.dataset.lia) { S.liaison = b.dataset.lia; garderScroll(rendre); return; }
    if (b.dataset.rub) { S.rubrique = b.dataset.rub; rendre(); return; }
    if (b.dataset.suite) { suite(Number(b.dataset.suite)); return; }
    if (b.dataset.prec) { S.etape = Number(b.dataset.prec); rendre(); window.scrollTo(0, 0); return; }
    if (b.dataset.pill) { pill(b); return; }
    if (b.dataset.svc) { var id = b.dataset.svc; if (S.services[id]) delete S.services[id]; else S.services[id] = 1; garderScroll(rendre); return; }
    if (b.dataset.ajgr) { I.groupes.push({ nb: "", regimes: "" }); garderScroll(rendre); return; }
    if (b.dataset.rmgr) { I.groupes.splice(Number(b.dataset.rmgr), 1); garderScroll(rendre); return; }
    if (b.dataset.envoyer) { envoyer(); return; }
    var cle = b.dataset.g; if (!cle) return;
    var g = S.groupes.find(function (x) { return x.cle === cle; }), en = S.panier[cle];
    if (b.dataset.row) { var r = S.parId[b.dataset.row]; en.id = r.id; en.choix = choixDefaut(r); }
    else if (b.dataset.tiroir) en.choix[b.dataset.tiroir] = b.dataset.opt;
    else if (en) { delete S.panier[cle]; S.ordre = S.ordre.filter(function (x) { return x !== cle; }); }
    else { var p0 = g.rows[g.rows.length > 1 ? g.rows.length - 1 : 0]; S.panier[cle] = { id: p0.id, choix: choixDefaut(p0), auto: true, qte: qteDefaut(p0) }; S.ordre.push(cle); }
    garderScroll(rendre);
  });
  $("pane").addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "nb") { S.convives = Math.max(1, parseInt(t.value, 10) || 1); I.convives = S.convives; garderScroll(rendre); return; }
    if (t.dataset.qte) { var en = S.panier[t.dataset.qte]; en.auto = false; en.qte = Math.max(1, parseInt(t.value, 10) || 1); garderScroll(rendre); return; }
    if (t.dataset.svcq) { S.services[t.dataset.svcq] = Math.max(1, parseInt(t.value, 10) || 1); ticket(); return; }
  });
  $("pane").addEventListener("input", function (e) {
    var t = e.target;
    if (t.dataset.grnb != null) { I.groupes[Number(t.dataset.grnb)].nb = t.value; return; }
    if (t.dataset.grreg != null) { I.groupes[Number(t.dataset.grreg)].regimes = t.value; return; }
    if (t.dataset.champ) {
      I[t.dataset.champ] = t.type === "checkbox" ? t.checked : t.value;
      if (t.dataset.champ === "convives") { var n = parseInt(t.value, 10); if (n > 0) { S.convives = n; ticket(); } }
    }
  });

  /* ---------- Questions ---------- */
  function pills(cle, opts, multi) {
    return '<div class="pil" role="group">' + opts.map(function (o) {
      var on = multi ? (I[cle] || []).indexOf(o) >= 0 : I[cle] === o;
      return '<button type="button" data-pill="' + cle + '" data-multi="' + (multi ? 1 : 0) + '" data-v="' + esc(o) + '" aria-pressed="' + on + '">' + esc(o) + "</button>";
    }).join("") + "</div>";
  }
  function champ(cle, lab, type, extra, plein) {
    var v = I[cle] == null ? "" : I[cle];
    var el = type === "textarea" ? '<textarea id="c-' + cle + '" data-champ="' + cle + '" ' + (extra || "") + ">" + esc(v) + "</textarea>" : '<input id="c-' + cle + '" type="' + type + '" data-champ="' + cle + '" value="' + esc(v) + '" ' + (extra || "") + ">";
    return '<div class="f' + (plein ? " plein" : "") + '"><label for="c-' + cle + '">' + lab + "</label>" + el + "</div>";
  }
  function groupe(lab, c, plein) { return '<div class="f' + (plein ? " plein" : "") + '"><span class="lab">' + lab + "</span>" + c + "</div>"; }
  function pill(b) {
    var cle = b.dataset.pill, v = b.dataset.v;
    if (b.dataset.multi === "1") { var a = I[cle] || []; var i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); I[cle] = a; }
    else I[cle] = v;
    if (cle === "liaison_choix") S.liaison = v.indexOf("chaud") >= 0 ? "chaude" : "froide";
    if (cle === "type_client") S.client = v === "Professionnel" ? "pro" : "part";
    garderScroll(rendre);
  }
  function paneInfos(n) {
    if (I.convives == null) I.convives = S.convives;
    I.liaison_choix = S.liaison === "chaude" ? "Livré chaud, prêt à servir" : "Livré froid, je réchauffe sur place";
    var g = "";
    if (n === 1) {
      g += groupe("Vous êtes", pills("type_client", ["Particulier", "Professionnel"]));
      if (I.type_client === "Professionnel") g += champ("societe", "Société", "text", 'autocomplete="organization"');
      g += groupe("Occasion", pills("occasion", ["Repas d'entreprise", "Séminaire", "Mariage", "Anniversaire", "Fête d'association", "Veillée ou deuil", "Autre"]), true);
      g += champ("date", "Date *", "date") + champ("heure", "Heure du service", "time");
      g += groupe("Durée de la réception", pills("duree", ["Moins de 2 h", "2 à 4 h", "Plus de 4 h", "Journée"]), true);
      g += champ("convives", "Convives *", "number", 'min="1" inputmode="numeric"', true);
      var gr = I.groupes.map(function (x, i) {
        return '<div class="grille" style="margin-bottom:8px"><div class="f"><label for="gn' + i + '">Nombre</label><input id="gn' + i + '" type="number" min="1" inputmode="numeric" data-grnb="' + i + '" value="' + esc(x.nb) + '"></div><div class="f"><label for="gr' + i + '">Régime</label><input id="gr' + i + '" type="text" data-grreg="' + i + '" value="' + esc(x.regimes) + '" placeholder="Exemple : végétarien"></div></div><button type="button" class="btn btn-lien" data-rmgr="' + i + '">Retirer ce groupe</button>';
      }).join("");
      g += groupe("Groupes à prévoir à part", gr + '<button type="button" class="btn btn-lien" data-ajgr="1">+ Ajouter un groupe</button>', true);
      g += groupe("Régimes particuliers", pills("regimes", ["Végétarien", "Sans porc", "Halal", "Sans gluten", "Sans lactose"], true), true);
      g += champ("allergies", "Allergies", "textarea", 'placeholder="Précisez l\'allergie et le nombre de personnes concernées"', true);
    }
    if (n === 2) {
      g += groupe("Retrait ou livraison", pills("mode", ["Livraison", "Retrait au laboratoire"]), true);
      if (I.mode !== "Retrait au laboratoire") {
        g += champ("adresse", "Adresse du lieu", "text", 'autocomplete="street-address"', true) + champ("cp", "Code postal", "text", 'inputmode="numeric" autocomplete="postal-code"') + champ("ville", "Ville", "text", 'autocomplete="address-level2"');
        g += groupe("Accès", pills("acces", ["Plain-pied", "Étage avec ascenseur", "Étage sans ascenseur", "Parking à proximité", "Accès véhicule difficile"], true), true);
        g += champ("acces_note", "Précisions sur l'accès", "text", 'placeholder="Code, horaires de livraison, contact sur place"', true);
      }
      g += groupe("Équipements sur place", pills("equipements", ["Réfrigérateur", "Four", "Plaques", "Prises électriques", "Tables", "Point d'eau", "Aucun"], true), true);
      g += groupe("Comment recevez-vous votre buffet ?", pills("liaison_choix", ["Livré chaud, prêt à servir", "Livré froid, je réchauffe sur place"]), true);
      g += groupe("Installation du buffet", pills("installation", ["Oui", "Non"]));
      g += groupe("Maintien au chaud", pills("maintien", ["Oui", "Non"]));
      g += groupe("Reprise du matériel", pills("reprise", ["Oui", "Non"]));
    }
    if (n === 3) {
      g += groupe("Vaisselle", pills("vaisselle", ["Jetable écoresponsable", "Vaisselle en location", "Fournie par mes soins"]), true);
      g += groupe("Personnel", pills("personnel", ["Sans personnel", "Service du buffet", "Service et débarrassage"]), true);
      var sv = S.carte.services || [];
      if (sv.length) {
        g += groupe("Services", sv.map(function (s) {
          var q = S.services[s.id];
          return '<div class="pil" style="margin-bottom:6px"><button type="button" data-svc="' + esc(s.id) + '" aria-pressed="' + !!q + '">' + esc(s.libelle) + " <small>" + EUR(pro() ? Number(s.prixHT) || 0 : (Number(s.prixHT) || 0) * (1 + taux(s, "service", ctxTva()) / 100)) + suf() + " / " + esc(s.unite || "") + "</small></button>" +
            (q ? ' <input class="num" type="number" min="1" inputmode="numeric" data-svcq="' + esc(s.id) + '" value="' + q + '" aria-label="Quantité">' : "") + "</div>";
        }).join(""), true);
      }
      g += groupe("Extras avec nos partenaires", pills("extras", ["Vins et boissons", "Fleurs", "Décoration"], true), true);
      g += champ("message", "Autre chose à nous dire", "textarea", "", true);
    }
    if (n === 4) {
      g += champ("nom", "Nom et prénom *", "text", 'autocomplete="name"', true);
      g += champ("telephone", "Téléphone *", "tel", 'autocomplete="tel" inputmode="tel"') + champ("email", "E-mail *", "email", 'autocomplete="email"');
      g += groupe("Être recontacté par", pills("recontact", ["Téléphone", "WhatsApp", "E-mail"]), true);
      g += '<p class="cache"><label>Ne pas remplir <input data-champ="site_web" tabindex="-1" autocomplete="off"></label></p>';
      g += '<label class="cgv plein"><input type="checkbox" data-champ="cgv"' + (I.cgv ? " checked" : "") + '> <span>J\'ai lu et j\'accepte les <a href="../cgv.html" target="_blank" rel="noopener">conditions générales de vente</a>. *</span></label>';
      g += '<p class="note plein">Vos informations servent uniquement à établir votre devis. Détails dans les <a href="../mentions-legales.html" target="_blank" rel="noopener">mentions légales</a>.</p>';
    }
    return "<h1>" + ETAPES[n] + '</h1><div class="bloc"><div class="grille">' + g + '</div></div><p class="erreur" id="err" role="alert" hidden></p><div class="actions-etape"><button type="button" class="btn btn-lien" data-prec="' + (n - 1) + '">Retour</button>' +
      (n < 4 ? '<button type="button" class="btn btn-pet" data-suite="' + (n + 1) + '">Continuer : ' + ETAPES[n + 1].toLowerCase() + "</button>" : '<button type="button" class="btn btn-ter" data-envoyer="1">Envoyer ma demande</button>') + "</div>";
  }
  function erreur(msg) { var e = $("err"); if (e) { e.innerHTML = msg; e.hidden = !msg; if (msg) e.scrollIntoView({ block: "center" }); } }
  function suite(n) {
    if (S.etape === 1) {
      if (!I.date) return erreur("Indiquez la date de la réception.");
      if (!(parseInt(I.convives, 10) > 0)) return erreur("Indiquez le nombre de convives.");
      S.convives = parseInt(I.convives, 10);
    }
    S.etape = n; rendre(); window.scrollTo(0, 0);
  }

  /* ---------- Estimation ---------- */
  function ticket() {
    var r = calcul(), t = $("ticket"), h = "<h2>Votre estimation</h2>";
    if (!r.L.length) h += '<p class="vide">Ajoutez un plat pour commencer.</p>';
    else h += '<p class="mini">Détail des lignes en ' + (pro() ? "HT" : "TTC") + ".</p>";
    r.L.forEach(function (l) {
      var nom = l.service ? l.service.libelle : libPlat(l.p), det = l.service ? l.q + " " + (l.service.unite || "") : l.q + " " + libUnite(l.p, l.q) + (l.lib ? " · " + l.lib : "");
      h += '<div class="tl"><span>' + esc(nom) + " <i>" + esc(det) + '</i></span><span class="m">' + EUR(pro() ? l.ht : l.ttc) + "</span></div>";
    });
    if (r.L.length) {
      h += '<div class="tl tot"><span>Total HT</span><span class="m">' + EUR(r.ht) + "</span></div>";
      Object.keys(r.tva).forEach(function (k) { h += '<div class="tl"><span>TVA ' + String(k).replace(".", ",") + ' %</span><span class="m">' + EUR(r.tva[k]) + "</span></div>"; });
      h += '<div class="tl ttc"><span>Total TTC</span><span class="m">' + EUR(r.ttc) + "</span></div>";
      h += '<div class="tl"><span>Livraison</span><span class="m">sur le devis</span></div>';
      if (moteurActif()) h += '<p class="note">' + (r.ctx.service ? "Avec service : TVA 10 % sur l'ensemble des plats et prestations." : r.ctx.mode === "chaude" ? "Livré chaud : TVA 10 % sur les plats." : "Livré froid : TVA 5,5 % sur les plats.") + "</p>";
      if (S.etape === 0) h += '<button type="button" class="btn btn-pet" id="t-suite">Continuer</button>';
      h += '<p class="note">Estimation indicative. Le devis fait foi.</p>';
    }
    t.innerHTML = h;
    var ts = $("t-suite"); if (ts) ts.onclick = function () { t.classList.remove("ouvert"); suite(1); };
    $("barre-mobile").innerHTML = '<div class="tot-m"><small>Estimation TTC</small><b>' + EUR(r.ttc) + '</b></div><button type="button" id="m-voir">Détail</button>' + (S.etape === 0 && r.L.length ? '<button type="button" class="suite" id="m-suite">Continuer</button>' : "");
    $("m-voir").onclick = function () { t.classList.toggle("ouvert"); };
    var ms = $("m-suite"); if (ms) ms.onclick = function () { suite(1); };
  }

  /* ---------- Envoi ---------- */
  var ouiNon = function (v) { return v === "Oui" ? true : v === "Non" ? false : null; };
  function demande(r) {
    var acces = (I.acces || []).slice(); if (I.acces_note) acces.push(I.acces_note);
    var sel = [], svc = [];
    r.L.forEach(function (l) {
      if (l.service) { svc.push({ id: l.service.id, qte: l.q }); return; }
      var ch = {}; (l.p.choix || []).forEach(function (t) { if (l.choix[t.id]) ch[t.id] = l.choix[t.id]; });
      sel.push({ ref: l.p.id, portions: l.q, choixL: ch });
    });
    return {
      client: { type: I.type_client || "", nom: String(I.nom || "").trim(), societe: I.societe || "", email: String(I.email || "").trim(), tel: String(I.telephone || "").trim() },
      evenement: { occasion: I.occasion || "", date: I.date || "", heure: I.heure || "", duree: I.duree || "", adresse: I.mode === "Retrait au laboratoire" ? "" : (I.adresse || ""), cp: I.cp || "", ville: I.ville || "", acces: acces, equipements: I.equipements || [] },
      convives: { total: S.convives, groupes: I.groupes.filter(function (x) { return parseInt(x.nb, 10) > 0; }).map(function (x) { return { nb: parseInt(x.nb, 10), regimes: x.regimes || "" }; }) },
      regimes: I.regimes || [], allergies: I.allergies || "", liaison: S.liaison || "",
      clientType: pro() ? "professionnel" : "particulier", carteCle: (S.carte && S.carte.cle) || "",
      tva: { moteur: moteurActif(), mode: r.ctx.mode, avecService: r.ctx.service, parTaux: r.tva, ht: Math.round(r.ht * 100) / 100 },
      mode: I.mode === "Retrait au laboratoire" ? "retrait" : "livraison",
      options: { installation: ouiNon(I.installation), maintienChaud: ouiNon(I.maintien), reprise: ouiNon(I.reprise), vaisselle: I.vaisselle || "", personnel: I.personnel || "" },
      extras: I.extras || [], message: [I.message || "", I.recontact ? "Recontact par : " + I.recontact : "", I.menu_propose ? "Menu proposé choisi : " + I.menu_propose : ""].filter(Boolean).join("\n"),
      cgv: !!I.cgv, estimationTTC: Math.round(r.ttc * 100) / 100, selection: sel, services: svc, site_web: I.site_web || ""
    };
  }
  function resume(r) {
    var x = [];
    x.push("Client : " + (I.type_client || "") + (I.societe ? " · " + I.societe : "") + " · " + (I.nom || "") + " · " + (I.telephone || "") + " · " + (I.email || "") + " · recontact " + (I.recontact || ""));
    x.push("Réception : " + (I.occasion || "") + " · " + dateFr(I.date) + (I.heure ? " à " + I.heure : "") + (I.duree ? " · " + I.duree : "") + " · " + S.convives + " convives");
    I.groupes.forEach(function (g) { if (g.nb) x.push("Groupe : " + g.nb + " · " + g.regimes); });
    if ((I.regimes || []).length || I.allergies) x.push("Régimes : " + (I.regimes || []).join(", ") + (I.allergies ? " · allergies : " + I.allergies : ""));
    x.push("Logistique : " + (I.mode || "") + (I.mode !== "Retrait au laboratoire" ? " · " + [I.adresse, I.cp, I.ville].filter(Boolean).join(" ") : "") + " · liaison " + (S.liaison || "?"));
    x.push("Installation " + (I.installation || "?") + " · maintien au chaud " + (I.maintien || "?") + " · reprise " + (I.reprise || "?") + " · vaisselle " + (I.vaisselle || "?") + " · personnel " + (I.personnel || "?"));
    r.L.forEach(function (l) { x.push("- " + (l.service ? l.service.libelle : libPlat(l.p)) + " · " + l.q + (l.lib ? " · " + l.lib : "") + " · " + EUR(l.ht) + " HT"); });
    x.push("Estimation : " + EUR(r.ht) + " HT · " + EUR(r.ttc) + " TTC · " + (r.ctx.service ? "avec service" : r.ctx.mode === "chaude" ? "livré chaud" : "livré froid"));
    if (I.message) x.push("Message : " + I.message);
    return x.join("\n");
  }
  function copieNetlify(d, r) {
    var f = { "form-name": "devis", "bot-field": "", nom: d.client.nom, telephone: d.client.tel, email: d.client.email, type_client: d.client.type, societe: d.client.societe, occasion: d.evenement.occasion, date: d.evenement.date, convives: String(d.convives.total), ville: d.evenement.ville, estimation_ttc: EUR(r.ttc), resume: resume(r), details: JSON.stringify(d) };
    return fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(f).toString() }).catch(function () {});
  }
  function envoyer() {
    var r = calcul(), tel = String(I.telephone || "").replace(/[^0-9+]/g, "");
    if (!r.L.length) return erreur("Ajoutez au moins un plat ou un service.");
    if (!I.date) return erreur("Indiquez la date de la réception (étape 2).");
    if (!String(I.nom || "").trim()) return erreur("Indiquez votre nom.");
    if (tel.length < 10) return erreur("Indiquez un numéro de téléphone valide.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(I.email || "").trim())) return erreur("Indiquez une adresse e-mail valide.");
    if (!I.cgv) return erreur("Merci d'accepter les conditions générales de vente.");
    erreur("");
    var bt = document.querySelector("[data-envoyer]"), reset = function () { bt.disabled = false; bt.textContent = "Envoyer ma demande"; };
    bt.disabled = true; bt.textContent = "Envoi en cours";
    var d = demande(r);
    if (d.site_web) { fini(); return; }
    if (!ERP || CFG.SIMULER_ENVOI) { setTimeout(fini, 600); return; }
    fetch(ERP + "/api/public/demande", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) })
      .then(function (x) {
        if (x.status === 200 || x.status === 201) { return copieNetlify(d, r).then(fini); }
        if (x.status === 400) return x.json().catch(function () { return {}; }).then(function (j) { reset(); erreur(esc(j.erreur || "Certaines informations sont incomplètes.")); });
        if (x.status === 429) { reset(); return erreur("Trop de demandes envoyées. Réessayez un peu plus tard ou appelez-nous au " + lien + "."); }
        if (x.status === 503) { reset(); return erreur("Les demandes en ligne sont en pause pour le moment. Appelez-nous au " + lien + "."); }
        throw new Error(x.status);
      })
      .catch(function () { reset(); erreur("L'envoi n'a pas abouti. Réessayez ou appelez-nous au " + lien + "."); });
  }
  function fini() {
    S.envoye = true; $("changer").hidden = true;
    $("ticket").hidden = true; $("barre-mobile").hidden = true; $("etapes").innerHTML = "";
    $("pane").innerHTML = '<div class="fait"><p class="merci">' + esc(MSG_OK) + '</p><a class="btn btn-pet" href="../">Retour à l\'accueil</a></div>';
    window.scrollTo(0, 0);
  }

  /* ---------- Démarrage ---------- */
  charger().then(function () {
    var m = new URLSearchParams(location.search).get("plat");
    if (m && S.parId[m]) { var p = S.parId[m], cle = p.plat || p.id; S.panier[cle] = { id: p.id, choix: choixDefaut(p), auto: true, qte: qteDefaut(p) }; S.ordre.push(cle); choisirClient("part"); S.parcours = "composer"; rendre(); vue("composer"); }
  }).catch(function (e) {
    erreurCarte(e && e.ferme ? "La carte en ligne est en pause pour le moment." : "La carte ne se charge pas pour le moment.");
  });
})();

(function () {
  var C = window.SDL_CONFIG || {};
  if (!C.SIMULER_ENVOI) return;
  var m = document.querySelector("main") || document.body;
  m.insertAdjacentHTML("afterbegin", '<p style="margin:0;padding:8px 14px;background:#c9a24d;color:#0f3a40;font-size:13.5px;text-align:center">Version de test : aucune demande n\'est envoyée.</p>');
})();
