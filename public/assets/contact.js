(function () {
  var s = document.currentScript, base = s ? s.src.replace(/contact\.js.*$/, '') : '/assets/';
  var mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    (window.matchMedia && matchMedia('(pointer:coarse)').matches && innerWidth < 820);
  if (!mobile) return;
  try { if (localStorage.getItem('sdl-contact') === '1') return; } catch (e) {}
  var css = '.sdl-contact{position:fixed;left:12px;right:12px;bottom:86px;z-index:60;display:flex;align-items:center;gap:10px;' +
    'background:#1f3d44;color:#f6f1e7;border-radius:12px;padding:12px 14px;box-shadow:0 6px 24px rgba(0,0,0,.25);font:15px/1.3 inherit;' +
    'transform:translateY(20px);opacity:0;transition:.35s}.sdl-contact.on{transform:none;opacity:1}' +
    '.sdl-contact span{flex:1}.sdl-contact a{background:#c9a24d;color:#1f3d44;font-weight:600;text-decoration:none;border-radius:8px;padding:9px 12px;white-space:nowrap}' +
    '.sdl-contact button{background:none;border:0;color:inherit;font-size:22px;line-height:1;padding:4px 6px;cursor:pointer}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  function close() {
    el.classList.remove('on'); setTimeout(function () { el.remove(); }, 400);
    try { localStorage.setItem('sdl-contact', '1'); } catch (e) {}
  }
  var el = document.createElement('div'); el.className = 'sdl-contact'; el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Ajouter aux contacts');
  el.innerHTML = '<span>Gardez mon numéro pour votre prochain événement</span>' +
    '<a href="' + base + 'services-des-lys.vcf" download="Services-des-Lys.vcf">Ajouter aux contacts</a>' +
    '<button type="button" aria-label="Fermer">×</button>';
  el.querySelector('a').addEventListener('click', function () { setTimeout(close, 800); });
  el.querySelector('button').addEventListener('click', close);
  setTimeout(function () { document.body.appendChild(el); requestAnimationFrame(function () { el.classList.add('on'); }); }, 6000);
})();
