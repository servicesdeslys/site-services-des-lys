(function () {
  "use strict";
  var CFG = window.SDL_CONFIG || {};
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var EUR = function (n) { return (Math.round(n * 100) / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €"; };
  var dateFr = function (iso) { return iso ? new Date(iso + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : ""; };

  var S = {
    data: null, plats: {}, convives: 30, liaison: "froide", panier: {}, ordre: [], rubrique: "tout", etape: 0, max: 0,
    infos: { recontact: "Téléphone", type_client: "Particulier", mode: "Livraison", acces: [], equipements: [], regimes: [], extras: [] },
    aide: { occ: "", nb: 30, date: "", budget: "", liaison: "" }, aideEtape: 0, parcours: "", envoye: false
  };

  /* ---------- Données ---------- */
  function charger() {
    var secours = function () { return fetch(CFG.CARTE_SECOURS || "../assets/carte-exemple.json").then(function (r) { return r.json(); }); };
    var p = CFG.ERP_URL
      ? Promise.race([fetch(CFG.ERP_URL.replace(/\/$/, "") + "/api/public/carte", { headers: { Accept: "application/json" } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }),
                      new Promise(function (_, rej) { setTimeout(function () { rej(new Error("délai")); }, 6000); })]).catch(secours)
      : secours();
    return p.then(function (d) {
      S.data = d;
      (d.plats || []).forEach(function (pl) { S.plats[pl.id] = pl; });
    });
  }

  /* ---------- Prix ---------- */
  function choixDefaut(pl) {
    var c = {};
    (pl.variantes || []).forEach(function (v) { c[v.id] = v.multiple ? [] : (v.options[0] && v.options[0].id); });
    return c;
  }
  function qteDefaut(pl) {
    if (pl.unite === "planche") return 1;
    return S.convives;
  }
  function prixUnitaire(pl, choix) {
    var p = Number(pl.prixHT) || 0;
    (pl.variantes || []).forEach(function (v) {
      var sel = choix[v.id];
      if (v.multiple) { var m = 0; (sel || []).forEach(function (id) { var o = v.options.find(function (x) { return x.id === id; }); if (o) m = Math.max(m, Number(o.supplementHT) || 0); }); p += m; }
      else { var o = v.options.find(function (x) { return x.id === sel; }); if (o) p += Number(o.supplementHT) || 0; }
    });
    return p;
  }
  function libChoix(pl, choix) {
    var t = [];
    (pl.variantes || []).forEach(function (v) {
      var sel = choix[v.id];
      if (v.multiple) { var n = (sel || []).map(function (id) { var o = v.options.find(function (x) { return x.id === id; }); return o ? o.nom : ""; }).filter(Boolean); if (n.length) t.push(n.join(", ")); }
      else { var o = v.options.find(function (x) { return x.id === sel; }); if (o && v.options.length > 1) t.push(o.nom); }
    });
    return t.join(" · ");
  }
  function lignes() {
    var L = [], ht = 0, tva = {};
    S.ordre.forEach(function (id) {
      var e = S.panier[id], pl = S.plats[id]; if (!e || !pl) return;
      var q = e.auto ? qteDefaut(pl) : e.qte;
      var u = prixUnitaire(pl, e.choix), t = u * q, taux = Number(pl.tva) || 10;
      ht += t; tva[taux] = (tva[taux] || 0) + t * taux / 100;
      L.push({ id: id, plat: pl, qte: q, pu: u, ht: t, tva: taux, choix: e.choix, lib: libChoix(pl, e.choix) });
    });
    var tv = 0; Object.keys(tva).forEach(function (k) { tv += tva[k]; });
    return { L: L, ht: ht, tva: tva, ttc: ht + tv };
  }
  var uniteLib = { convive: "convive", piece: "pièce", plateau: "plateau", planche: "planche" };
  function libQte(pl, q) { var u = uniteLib[pl.unite] || pl.unite || ""; return q + " " + u + (q > 1 ? "s" : ""); }

  /* ---------- Navigation ---------- */
  function vue(v) {
    ["entree", "aide", "composer"].forEach(function (x) { $("v-" + x).classList.toggle("on", x === v); });
    $("changer").hidden = v === "entree" || S.envoye;
    document.body.dataset.vue = v;
    window.scrollTo(0, 0);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-aller]"); if (!b) return;
    if (b.dataset.aller === "composer") { S.parcours = "composer"; S.etape = 0; rendreComposer(); vue("composer"); }
    else { S.parcours = "aide"; S.aideEtape = 0; scene(); vue("aide"); }
  });
  $("changer").onclick = function () { vue("entree"); };

  /* ---------- Parcours guidé ---------- */
  var OCC = [["entreprise", "Un repas d'entreprise"], ["mariage", "Un mariage"], ["anniversaire", "Un anniversaire"], ["association", "Une fête d'association"], ["autre", "Autre chose"]];
  var BUD = [["bas", "Moins de 15 €", 0, 15], ["moyen", "15 à 25 €", 15, 25], ["haut", "Plus de 25 €", 25, 60], ["nsp", "Je ne sais pas", 0, 999]];
  var QA = ["Pour quelle occasion ?", "Combien serez-vous ?", "Quand ?", "Quel budget par personne ?", "Froid ou chaud ?", "Voilà ce que je vous propose."];
  function phrase() {
    var A = S.aide, b = function (v) { return "<span>" + esc(v) + "</span>"; };
    if (!A.occ) { $("phrase").innerHTML = "Votre buffet se compose ici, mot après mot."; return; }
    var occ = OCC.find(function (o) { return o[0] === A.occ; })[1];
    var h = b(occ) + " pour " + b(A.nb) + " personnes";
    if (A.date) h += ", le " + b(dateFr(A.date));
    if (A.budget && A.budget !== "nsp") h += ", autour de " + b(BUD.find(function (x) { return x[0] === A.budget; })[1].toLowerCase()) + " par personne";
    if (A.liaison) h += ", " + b(A.liaison === "froide" ? "en buffet froid" : A.liaison === "chaude" ? "avec du chaud" : "froid ou chaud");
    $("phrase").innerHTML = h + ".";
  }
  function propositions() {
    var A = S.aide, bud = BUD.find(function (x) { return x[0] === A.budget; }) || BUD[3];
    var menus = (S.data.menus || []).map(function (m) {
      var u = 0, tvaU = 0, chaud = false;
      (m.lignes || []).forEach(function (l) { var pl = S.plats[l.plat]; if (!pl) return; var c = Object.assign(choixDefaut(pl), l.choix || {}); var p = prixUnitaire(pl, c); u += p; tvaU += p * (Number(pl.tva) || 10) / 100; if ((pl.liaison || []).indexOf("chaude") >= 0) chaud = true; });
      var ttc = u + tvaU, score = 0;
      if ((m.occasions || []).indexOf(A.occ) >= 0) score += 3;
      if (bud[0] !== "nsp") { var mid = (bud[2] + Math.min(bud[3], 40)) / 2; score -= Math.abs(ttc - mid) / 5; if (ttc >= bud[2] && ttc <= bud[3]) score += 2; }
      if (A.liaison === "froide" && chaud) score -= 2; if (A.liaison === "chaude" && !chaud) score -= 1;
      return { m: m, ht: u, ttc: ttc, score: score };
    }).sort(function (a, b) { return b.score - a.score; });
    return menus.slice(0, 2);
  }
  function scene() {
    var A = S.aide, st = S.aideEtape; $("v-aide").dataset.c = st % 4; phrase();
    var h = '<h1 class="q">' + QA[st] + "</h1>";
    var mots = function (liste, cle) { return '<div class="mots">' + liste.map(function (o) { return '<button type="button" class="mot" data-cle="' + cle + '" data-v="' + o[0] + '" aria-pressed="' + (A[cle] === o[0]) + '"><span>' + esc(o[1]) + "</span></button>"; }).join("") + "</div>"; };
    if (st === 0) h += mots(OCC, "occ");
    if (st === 1) h += '<div class="gros"><button type="button" class="rond" data-n="-5" aria-label="Cinq de moins">−</button><output id="a-nb">' + A.nb + '</output><button type="button" class="rond" data-n="5" aria-label="Cinq de plus">+</button></div><p class="sub">Enfants compris. Vous pourrez ajuster ensuite.</p>';
    if (st === 2) h += '<input class="champ" type="date" id="a-date" value="' + esc(A.date) + '" aria-label="Date de la réception"><p class="sub">Je vérifie ensuite ma disponibilité pour ce jour-là.</p>';
    if (st === 3) h += mots(BUD.map(function (b) { return [b[0], b[1]]; }), "budget") + '<p class="sub">Prix TTC par personne, hors livraison et service.</p>';
    if (st === 4) h += mots([["froide", "Un buffet froid"], ["chaude", "Avec du chaud"], ["nsp", "Peu importe"]], "liaison");
    if (st === 5) {
      var P = propositions();
      h += '<p class="intro-prop">Pour ' + A.nb + " personnes, voici deux menus. Choisissez-en un, vous pourrez tout modifier.</p><div class=\"props\">";
      P.forEach(function (p, i) { h += '<div class="prop"><h3>' + esc(p.m.nom) + "</h3><p>" + esc(p.m.description || "") + '</p><p class="px"><b>' + EUR(p.ttc * A.nb) + "</b> TTC environ, soit " + EUR(p.ttc) + ' par personne</p><button type="button" class="mot" data-prop="' + i + '"><span>Choisir ce menu</span></button></div>'; });
      h += '</div><p class="sub">Estimation indicative, hors livraison et service. Le devis fait foi.</p>';
      S._props = P;
    }
    $("scene").innerHTML = h;
    $("a-ret").style.visibility = st ? "visible" : "hidden";
    $("a-suiv").hidden = st === 5;
    $("a-suiv").innerHTML = "<span>" + (st === 4 ? "Voir mes deux menus" : "Continuer") + "</span>";
  }
  $("scene").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.cle) { S.aide[b.dataset.cle] = b.dataset.v; scene(); }
    if (b.dataset.n) { S.aide.nb = Math.max(10, S.aide.nb + Number(b.dataset.n)); scene(); }
    if (b.dataset.prop) choisirMenu(S._props[Number(b.dataset.prop)].m);
  });
  $("scene").addEventListener("input", function (e) { if (e.target.id === "a-date") { S.aide.date = e.target.value; phrase(); } });
  $("a-suiv").onclick = function () {
    if (S.aideEtape === 0 && !S.aide.occ) { S.aide.occ = "autre"; }
    S.aideEtape = Math.min(5, S.aideEtape + 1); scene(); window.scrollTo(0, 0);
  };
  $("a-ret").onclick = function () { S.aideEtape = Math.max(0, S.aideEtape - 1); scene(); };

  function choisirMenu(m) {
    S.panier = {}; S.ordre = [];
    (m.lignes || []).forEach(function (l) { var pl = S.plats[l.plat]; if (!pl) return; S.panier[pl.id] = { choix: Object.assign(choixDefaut(pl), l.choix || {}), auto: true, qte: qteDefaut(pl) }; S.ordre.push(pl.id); });
    S.convives = S.aide.nb;
    if (S.aide.liaison === "froide" || S.aide.liaison === "chaude") S.liaison = S.aide.liaison;
    if (S.aide.date) S.infos.date = S.aide.date;
    var occ = OCC.find(function (o) { return o[0] === S.aide.occ; }); if (occ) S.infos.occasion = occ[1].replace(/^(Un|Une) /, "").replace(/^./, function (c) { return c.toUpperCase(); });
    S.infos.menu_propose = m.nom;
    S.etape = 0; rendreComposer(); vue("composer");
  }

  /* ---------- Composer ---------- */
  var ETAPES = ["Votre menu", "Votre réception", "Lieu et logistique", "Service", "Vos coordonnées"];
  function rendreEtapes() {
    $("etapes").innerHTML = ETAPES.map(function (t, i) { return '<button type="button" data-et="' + i + '"' + (i === S.etape ? ' aria-current="step"' : "") + (i > S.max ? " disabled" : "") + ">" + (i + 1) + ". " + t + "</button>"; }).join("");
  }
  $("etapes").addEventListener("click", function (e) { var b = e.target.closest("[data-et]"); if (!b || b.disabled) return; S.etape = Number(b.dataset.et); rendreComposer(); window.scrollTo(0, 0); });

  function rendreComposer() {
    if (S.envoye) return;
    S.max = Math.max(S.max, S.etape);
    rendreEtapes();
    var h = "";
    if (S.etape === 0) h = paneMenu();
    else h = paneInfos(S.etape);
    $("pane").innerHTML = h;
    ticket();
  }

  function paneMenu() {
    var d = S.data, h = '<h1>Composez votre buffet</h1><p class="ent">Ajoutez vos plats, l\'estimation se met à jour en direct.</p>';
    h += '<div class="reglages"><label for="nb">Convives</label><input class="num" id="nb" type="number" min="1" inputmode="numeric" value="' + S.convives + '"><span class="pil" id="lia">' +
      ["froide", "chaude"].map(function (l) { return '<button type="button" data-lia="' + l + '" aria-pressed="' + (S.liaison === l) + '">Liaison ' + l + "</button>"; }).join("") + "</span></div>";
    var rubs = (d.rubriques || []).filter(function (r) { return (d.plats || []).some(function (p) { return p.rubrique === r.id; }); });
    h += '<div class="rubs" id="rubs"><button type="button" data-rub="tout" aria-pressed="' + (S.rubrique === "tout") + '">Tout</button>' + rubs.map(function (r) { return '<button type="button" data-rub="' + esc(r.id) + '" aria-pressed="' + (S.rubrique === r.id) + '">' + esc(r.nom) + "</button>"; }).join("") + "</div>";
    rubs.forEach(function (r) {
      if (S.rubrique !== "tout" && S.rubrique !== r.id) return;
      h += '<h2 class="rub-titre">' + esc(r.nom) + '</h2><div class="cartes">';
      d.plats.filter(function (p) { return p.rubrique === r.id; }).sort(function (a, b) { return (Number(b.prixHT) || 0) - (Number(a.prixHT) || 0); }).forEach(function (p) { h += carte(p); });
      h += "</div>";
    });
    h += '<div class="actions-etape" style="margin-top:22px"><span></span><button type="button" class="btn btn-pet" data-suite="1"' + (S.ordre.length ? "" : " disabled") + ">Continuer : votre réception</button></div>";
    return h;
  }
  function carte(p) {
    var e = S.panier[p.id], on = !!e, u = uniteLib[p.unite] || p.unite;
    var h = '<div class="cp' + (on ? " on" : "") + '"><button type="button" class="tete" data-plat="' + esc(p.id) + '" aria-pressed="' + on + '"><h3>' + esc(p.nom) + "</h3>" + (p.description ? '<p class="d">' + esc(p.description) + "</p>" : "") +
      '<span class="pr"><span>' + EUR(Number(p.prixHT) || 0) + " HT / " + esc(u) + "</span><i>" + (on ? "Retirer" : "Ajouter") + "</i></span></button>";
    if (on) {
      (p.variantes || []).forEach(function (v) {
        h += '<div class="gr">' + esc(v.nom) + (v.multiple ? " (plusieurs choix)" : "") + '</div><div class="pil">';
        v.options.forEach(function (o) {
          var sel = v.multiple ? (e.choix[v.id] || []).indexOf(o.id) >= 0 : e.choix[v.id] === o.id;
          var s = Number(o.supplementHT) || 0;
          h += '<button type="button" data-plat="' + esc(p.id) + '" data-var="' + esc(v.id) + '" data-opt="' + esc(o.id) + '" aria-pressed="' + sel + '">' + esc(o.nom) + (s ? " <small>+" + EUR(s) + "</small>" : "") + (o.detail ? " <small>· " + esc(o.detail) + "</small>" : "") + "</button>";
        });
        h += "</div>";
      });
      var q = e.auto ? qteDefaut(p) : e.qte;
      h += '<div class="qte"><label for="q-' + esc(p.id) + '">Quantité</label><input class="num" id="q-' + esc(p.id) + '" type="number" min="1" inputmode="numeric" data-qte="' + esc(p.id) + '" value="' + q + '"><span>' + esc(u) + (q > 1 ? "s" : "") + "</span></div>";
      if (p.minimum && q < p.minimum) h += '<p class="alerte">À partir de ' + p.minimum + " " + esc(u) + "s.</p>";
    }
    return h + "</div>";
  }

  $("pane").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.lia) { S.liaison = b.dataset.lia; rendreComposer(); return; }
    if (b.dataset.rub) { S.rubrique = b.dataset.rub; rendreComposer(); return; }
    if (b.dataset.suite) { suite(Number(b.dataset.suite)); return; }
    if (b.dataset.prec) { S.etape = Number(b.dataset.prec); rendreComposer(); window.scrollTo(0, 0); return; }
    if (b.dataset.pill) { pill(b); return; }
    if (b.dataset.envoyer) { envoyer(); return; }
    var id = b.dataset.plat; if (!id) return;
    var p = S.plats[id];
    if (b.dataset.var) {
      var v = p.variantes.find(function (x) { return x.id === b.dataset.var; }), c = S.panier[id].choix;
      if (v.multiple) { var a = c[v.id] || []; var i = a.indexOf(b.dataset.opt); if (i >= 0) a.splice(i, 1); else a.push(b.dataset.opt); c[v.id] = a; }
      else c[v.id] = b.dataset.opt;
    } else if (S.panier[id]) { delete S.panier[id]; S.ordre = S.ordre.filter(function (x) { return x !== id; }); }
    else { S.panier[id] = { choix: choixDefaut(p), auto: true, qte: qteDefaut(p) }; S.ordre.push(id); }
    var y = window.scrollY; rendreComposer(); window.scrollTo(0, y);
  });
  $("pane").addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "nb") { S.convives = Math.max(1, parseInt(t.value, 10) || 1); var y = window.scrollY; rendreComposer(); window.scrollTo(0, y); return; }
    if (t.dataset.qte) { var en = S.panier[t.dataset.qte]; en.auto = false; en.qte = Math.max(1, parseInt(t.value, 10) || 1); var y2 = window.scrollY; rendreComposer(); window.scrollTo(0, y2); return; }
  });
  $("pane").addEventListener("input", function (e) {
    var t = e.target; if (t.dataset.champ) { S.infos[t.dataset.champ] = t.type === "checkbox" ? t.checked : t.value; if (t.dataset.champ === "convives") { S.convives = Math.max(1, parseInt(t.value, 10) || S.convives); ticket(); } }
  });

  /* ---------- Questions ---------- */
  var I = S.infos;
  function pills(cle, opts, multi) {
    return '<div class="pil" role="group">' + opts.map(function (o) {
      var on = multi ? (I[cle] || []).indexOf(o) >= 0 : I[cle] === o;
      return '<button type="button" data-pill="' + cle + '" data-multi="' + (multi ? 1 : 0) + '" data-v="' + esc(o) + '" aria-pressed="' + on + '">' + esc(o) + "</button>";
    }).join("") + "</div>";
  }
  function champ(cle, lab, type, extra, plein) {
    var v = I[cle] == null ? "" : I[cle];
    var input = type === "textarea" ? '<textarea id="c-' + cle + '" data-champ="' + cle + '" ' + (extra || "") + ">" + esc(v) + "</textarea>"
      : '<input id="c-' + cle + '" type="' + type + '" data-champ="' + cle + '" value="' + esc(v) + '" ' + (extra || "") + ">";
    return '<div class="f' + (plein ? " plein" : "") + '"><label for="c-' + cle + '">' + lab + "</label>" + input + "</div>";
  }
  function groupe(lab, contenu, plein) { return '<div class="f' + (plein ? " plein" : "") + '"><span class="lab">' + lab + "</span>" + contenu + "</div>"; }
  function pill(b) {
    var cle = b.dataset.pill, v = b.dataset.v;
    if (b.dataset.multi === "1") { var a = I[cle] || []; var i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); I[cle] = a; }
    else I[cle] = v;
    if (cle === "liaison_choix") S.liaison = v === "Chaude" ? "chaude" : "froide";
    var y = window.scrollY; rendreComposer(); window.scrollTo(0, y);
  }
  function paneInfos(n) {
    if (I.convives == null) I.convives = S.convives;
    I.liaison_choix = S.liaison === "chaude" ? "Chaude" : "Froide";
    var h = "<h1>" + ETAPES[n] + "</h1>", g = "";
    if (n === 1) {
      g += groupe("Vous êtes", pills("type_client", ["Particulier", "Professionnel"]));
      if (I.type_client === "Professionnel") g += champ("societe", "Société", "text", 'autocomplete="organization"');
      g += groupe("Occasion", pills("occasion", ["Repas d'entreprise", "Séminaire", "Mariage", "Anniversaire", "Fête d'association", "Veillée ou deuil", "Autre"]), true);
      g += champ("date", "Date *", "date") + champ("heure", "Heure du service", "time");
      g += groupe("Durée de la réception", pills("duree", ["Moins de 2 h", "2 à 4 h", "Plus de 4 h", "Journée"]), true);
      g += champ("convives", "Convives *", "number", 'min="1" inputmode="numeric"') + champ("enfants", "Dont enfants", "number", 'min="0" inputmode="numeric"');
      g += champ("groupes", "Groupes à prévoir à part", "textarea", 'placeholder="Exemple : 8 végétariens, table des enfants à 12 h"', true);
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
      g += groupe("Liaison", pills("liaison_choix", ["Froide", "Chaude"]));
      g += groupe("Installation du buffet", pills("installation", ["Oui", "Non"]));
      g += groupe("Maintien au chaud", pills("maintien", ["Oui", "Non", "Je ne sais pas"]));
      g += groupe("Reprise du matériel", pills("reprise", ["Oui, vous le reprenez", "Non, je le rapporte"]));
    }
    if (n === 3) {
      g += groupe("Vaisselle", pills("vaisselle", ["Jetable écoresponsable", "Vaisselle en location", "Fournie par mes soins"]), true);
      g += groupe("Personnel", pills("personnel", ["Sans personnel", "Service du buffet", "Service et débarrassage"]), true);
      g += groupe("Extras avec nos partenaires", pills("extras", ["Vins et boissons", "Fleurs", "Décoration"], true), true);
      g += champ("message", "Autre chose à nous dire", "textarea", "", true);
    }
    if (n === 4) {
      g += champ("nom", "Nom et prénom *", "text", 'autocomplete="name"', true);
      g += champ("telephone", "Téléphone *", "tel", 'autocomplete="tel" inputmode="tel"') + champ("email", "E-mail *", "email", 'autocomplete="email"');
      g += groupe("Être recontacté par", pills("recontact", ["Téléphone", "WhatsApp", "E-mail"]), true);
      g += '<p class="cache"><label>Ne pas remplir <input id="c-bot" data-champ="bot" tabindex="-1" autocomplete="off"></label></p>';
      g += '<label class="cgv plein"><input type="checkbox" data-champ="cgv"' + (I.cgv ? " checked" : "") + '> <span>J\'ai lu et j\'accepte les <a href="../cgv.html" target="_blank" rel="noopener">conditions générales de vente</a>. *</span></label>';
      g += '<p class="note plein">Vos informations servent uniquement à établir votre devis. Détails dans les <a href="../mentions-legales.html" target="_blank" rel="noopener">mentions légales</a>.</p>';
    }
    h += '<div class="bloc"><div class="grille">' + g + "</div></div>";
    h += '<p class="erreur" id="err" role="alert" hidden></p><div class="actions-etape"><button type="button" class="btn btn-lien" data-prec="' + (n - 1) + '">Retour</button>' +
      (n < 4 ? '<button type="button" class="btn btn-pet" data-suite="' + (n + 1) + '">Continuer : ' + ETAPES[n + 1].toLowerCase() + "</button>" : '<button type="button" class="btn btn-ter" data-envoyer="1">Envoyer ma demande</button>') + "</div>";
    return h;
  }
  function erreur(msg) { var e = $("err"); if (e) { e.textContent = msg; e.hidden = !msg; if (msg) e.scrollIntoView({ block: "center" }); } }
  function suite(n) {
    if (S.etape === 1) {
      if (!I.date) return erreur("Indiquez la date de la réception.");
      if (!(parseInt(I.convives, 10) > 0)) return erreur("Indiquez le nombre de convives.");
      S.convives = parseInt(I.convives, 10);
    }
    S.etape = n; rendreComposer(); window.scrollTo(0, 0);
  }

  /* ---------- Ticket ---------- */
  function ticket() {
    var r = lignes(), t = $("ticket"), h = "<h2>Votre estimation</h2>";
    if (!r.L.length) h += '<p class="vide">Ajoutez un plat pour commencer.</p>';
    r.L.forEach(function (l) { h += '<div class="tl"><span>' + esc(l.plat.nom) + " <i>" + esc(libQte(l.plat, l.qte)) + (l.lib ? " · " + esc(l.lib) : "") + '</i></span><span class="m">' + EUR(l.ht) + "</span></div>"; });
    if (r.L.length) {
      h += '<div class="tl tot"><span>Total HT</span><span class="m">' + EUR(r.ht) + "</span></div>";
      Object.keys(r.tva).forEach(function (k) { h += '<div class="tl"><span>TVA ' + String(k).replace(".", ",") + ' %</span><span class="m">' + EUR(r.tva[k]) + "</span></div>"; });
      h += '<div class="tl ttc"><span>Total TTC</span><span class="m">' + EUR(r.ttc) + "</span></div>";
      h += '<div class="tl"><span>Livraison et service</span><span class="m">sur le devis</span></div>';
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
  function resume(r) {
    var x = [];
    x.push("Parcours : " + (S.parcours === "aide" ? "j'ai besoin d'aide" + (I.menu_propose ? " (" + I.menu_propose + ")" : "") : "je compose mon menu"));
    x.push("Client : " + (I.type_client || "") + (I.societe ? " · " + I.societe : "") + " · " + (I.nom || "") + " · " + (I.telephone || "") + " · " + (I.email || "") + " · recontact " + (I.recontact || ""));
    x.push("Réception : " + (I.occasion || "") + " · " + dateFr(I.date) + (I.heure ? " à " + I.heure : "") + (I.duree ? " · " + I.duree : "") + " · " + S.convives + " convives" + (I.enfants ? " dont " + I.enfants + " enfants" : ""));
    if (I.groupes) x.push("Groupes : " + I.groupes);
    if ((I.regimes || []).length || I.allergies) x.push("Régimes : " + (I.regimes || []).join(", ") + (I.allergies ? " · allergies : " + I.allergies : ""));
    x.push("Logistique : " + (I.mode || "") + (I.mode !== "Retrait au laboratoire" ? " · " + [I.adresse, I.cp, I.ville].filter(Boolean).join(" ") : "") + " · liaison " + S.liaison);
    if ((I.acces || []).length || I.acces_note) x.push("Accès : " + (I.acces || []).join(", ") + (I.acces_note ? " · " + I.acces_note : ""));
    if ((I.equipements || []).length) x.push("Équipements : " + I.equipements.join(", "));
    x.push("Installation : " + (I.installation || "?") + " · maintien au chaud : " + (I.maintien || "?") + " · reprise : " + (I.reprise || "?"));
    x.push("Vaisselle : " + (I.vaisselle || "?") + " · personnel : " + (I.personnel || "?") + ((I.extras || []).length ? " · extras : " + I.extras.join(", ") : ""));
    x.push("Panier :");
    r.L.forEach(function (l) { x.push("- " + l.plat.nom + " · " + libQte(l.plat, l.qte) + (l.lib ? " · " + l.lib : "") + " · " + EUR(l.ht) + " HT"); });
    x.push("Estimation : " + EUR(r.ht) + " HT · " + EUR(r.ttc) + " TTC (hors livraison et service)");
    if (I.message) x.push("Message : " + I.message);
    return x.join("\n");
  }
  function charge(r) {
    return {
      source: "site", parcours: S.parcours || "composer", menuPropose: I.menu_propose || null,
      client: { type: I.type_client, societe: I.societe || "", nom: I.nom, telephone: I.telephone, email: I.email, recontact: I.recontact },
      evenement: { occasion: I.occasion || "", date: I.date, heure: I.heure || "", duree: I.duree || "", convives: S.convives, enfants: Number(I.enfants) || 0, groupes: I.groupes || "", regimes: I.regimes || [], allergies: I.allergies || "" },
      logistique: { mode: I.mode, adresse: { rue: I.adresse || "", cp: I.cp || "", ville: I.ville || "" }, acces: I.acces || [], accesNote: I.acces_note || "", equipements: I.equipements || [], liaison: S.liaison, installation: I.installation || "", maintienChaud: I.maintien || "", repriseMateriel: I.reprise || "", vaisselle: I.vaisselle || "", personnel: I.personnel || "", extras: I.extras || [] },
      panier: r.L.map(function (l) { return { plat: l.id, nom: l.plat.nom, quantite: l.qte, unite: l.plat.unite, choix: l.choix, prixHTUnitaire: Math.round(l.pu * 100) / 100, tva: l.tva }; }),
      estimation: { totalHT: Math.round(r.ht * 100) / 100, totalTTC: Math.round(r.ttc * 100) / 100, versionCarte: S.data.version || "" },
      message: I.message || "", cgvAcceptees: !!I.cgv, honeypot: I.bot || ""
    };
  }
  function envoyer() {
    var r = lignes(), tel = String(I.telephone || "").replace(/[^0-9+]/g, "");
    if (!r.L.length) return erreur("Votre panier est vide.");
    if (!I.date) return erreur("Indiquez la date de la réception (étape 2).");
    if (!I.nom || !String(I.nom).trim()) return erreur("Indiquez votre nom.");
    if (tel.length < 10) return erreur("Indiquez un numéro de téléphone valide.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(I.email || "").trim())) return erreur("Indiquez une adresse e-mail valide.");
    if (!I.cgv) return erreur("Merci d'accepter les conditions générales de vente.");
    erreur("");
    var bt = document.querySelector("[data-envoyer]"); bt.disabled = true; bt.textContent = "Envoi en cours";
    var data = charge(r), txt = resume(r);
    if (data.honeypot) { fini(); return; }
    var reel = /(^|\.)servicesdeslys\.fr$|\.netlify\.app$/.test(location.hostname);
    if (!reel) { setTimeout(fini, 600); return; }
    var form = { "form-name": "commande", "bot-field": "", parcours: data.parcours, type_client: I.type_client || "", societe: I.societe || "", nom: I.nom, telephone: I.telephone, email: I.email, preference_contact: I.recontact || "", occasion: I.occasion || "", date: I.date, heure: I.heure || "", duree: I.duree || "", convives: String(S.convives), ville: I.ville || "", total_ht: EUR(r.ht), total_ttc: EUR(r.ttc), resume: txt, details: JSON.stringify(data) };
    var envois = [fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(form).toString() }).then(function (x) { if (!x.ok) throw 0; })];
    if (CFG.ERP_URL) envois.push(fetch(CFG.ERP_URL.replace(/\/$/, "") + "/api/public/demande", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).then(function (x) { if (!x.ok) throw 0; }));
    Promise.all(envois.map(function (p) { return p.then(function () { return true; }, function () { return false; }); })).then(function (res) {
      if (res.some(Boolean)) fini();
      else { bt.disabled = false; bt.textContent = "Envoyer ma demande"; erreur("L'envoi n'a pas abouti. Réessayez ou appelez-nous au " + (CFG.TELEPHONE || "06 83 55 77 40") + "."); }
    });
  }
  function fini() {
    S.envoye = true; $("changer").hidden = true;
    $("ticket").hidden = true; $("barre-mobile").hidden = true; $("etapes").innerHTML = "";
    $("pane").innerHTML = '<div class="fait"><p class="merci">' + esc(CFG.MESSAGE_ENVOI || "Demande bien reçue. Je vérifie ma disponibilité et je vous recontacte rapidement avec votre devis.") + '</p><a class="btn btn-pet" href="../">Retour à l\'accueil</a></div>';
    window.scrollTo(0, 0);
  }

  /* ---------- Démarrage ---------- */
  charger().then(function () {
    var m = new URLSearchParams(location.search).get("menu");
    if (m) { var mn = (S.data.menus || []).find(function (x) { return x.id === m; }); if (mn) { S.parcours = "composer"; S.aide.nb = S.convives; choisirMenu(mn); S.infos.menu_propose = null; delete S.infos.occasion; } }
  }).catch(function () {
    $("v-entree").querySelector(".entree-in").insertAdjacentHTML("beforeend", '<p class="tel-entree">La carte ne se charge pas pour le moment. Appelez-nous au <a href="tel:' + (CFG.TELEPHONE_LIEN || "+33683557740") + '">' + (CFG.TELEPHONE || "06 83 55 77 40") + "</a>.</p>");
    document.querySelectorAll("[data-aller]").forEach(function (b) { b.disabled = true; });
  });
})();
