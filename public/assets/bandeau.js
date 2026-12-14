(function () {
  var s = document.currentScript, base = s ? s.src.replace(/bandeau\.js.*$/, '') : '/assets/';
  var cfg = window.SDL_CONFIG || {};
  var racine = base.replace(/assets\/$/, '');
  function actif(b) {
    if (!b || !b.actif || !b.texte) return false;
    var now = new Date().toISOString().slice(0, 10);
    if (b.du && now < b.du) return false;
    if (b.au && now > b.au) return false;
    return true;
  }
  function vu(id) { try { return localStorage.getItem('sdl-bandeau-' + id) === '1'; } catch (e) { return false; } }
  function marquer(id) { try { localStorage.setItem('sdl-bandeau-' + id, '1'); } catch (e) {} }
  function charger() {
    var erp = cfg.ERP_URL ? fetch(cfg.ERP_URL.replace(/\/$/, '') + '/api/public/carte').then(function (r) { return r.ok ? r.json() : null; }).then(function (c) { return c && c.bandeau; }).catch(function () { return null; }) : Promise.resolve(null);
    return erp.then(function (b) {
      if (b) return b;
      return fetch(base + 'bandeau.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    });
  }
  function afficher(b) {
    var id = b.id || 'defaut';
    if (!actif(b) || vu(id)) return;
    var st = document.createElement('style');
    st.textContent = '.sdl-bandeau{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;background:#c9a24d;color:#1f3d44;padding:10px 44px 10px 16px;position:relative;text-align:center;font-size:15px;line-height:1.3}' +
      '.sdl-bandeau a{color:#1f3d44;font-weight:700;text-decoration:underline}' +
      '.sdl-bandeau button{position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:0;color:inherit;font-size:22px;line-height:1;cursor:pointer;padding:4px 8px}';
    document.head.appendChild(st);
    var el = document.createElement('div');
    el.className = 'sdl-bandeau'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Information');
    var t = document.createElement('span'); t.textContent = b.texte; el.appendChild(t);
    if (b.lien) {
      var a = document.createElement('a');
      a.href = /^(https?:|tel:|mailto:)/.test(b.lien) ? b.lien : racine + b.lien.replace(/^\//, '');
      a.textContent = b.libelleLien || 'En savoir plus'; el.appendChild(a);
    }
    var x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', 'Fermer'); x.textContent = '×';
    x.addEventListener('click', function () { marquer(id); el.remove(); });
    el.appendChild(x);
    document.body.insertBefore(el, document.body.firstChild);
  }
  charger().then(function (b) { if (b) afficher(b); });
})();
