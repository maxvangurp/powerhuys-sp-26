// Rondleiding (demo) voor de PowerHuys-klantpagina's, 19 dec 2026. Los van de pagina-inhoud, net als feedback.js.
// Gebruik: zet op een element data-demo="1" (volgorde), data-demo-kop="Titel" en data-demo-tekst="Wat je hier ziet en waarom."
// Optioneel op <body>: data-demo-volgende="plan/" en data-demo-volgende-naam="Campagneplan": de laatste stap biedt dan de
// volgende pagina aan, en die start de rondleiding vanzelf (?rondleiding=1). Knop "Rondleiding" komt rechtsboven in beeld.
// Bediening: Volgende/Vorige, pijltjestoetsen, Esc sluit. Werkt op desktop en mobiel.
(() => {
  const css = `
  .dm-knop{position:fixed;left:20px;bottom:20px;z-index:60;display:inline-flex;align-items:center;gap:8px;background:var(--g,#0a332c);color:var(--c,#FBF0E7);border:0;border-radius:999px;font:600 16px ZSC,sans-serif;letter-spacing:.04em;text-transform:uppercase;padding:13px 20px;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.25)}
  .dm-knop:hover{background:#123f37}.dm-knop .dm-p{width:10px;height:10px;border-radius:50%;background:var(--r,#E8849D)}
  .dm-knop.nieuw .dm-p{animation:dmp 1.4s infinite}@keyframes dmp{0%{box-shadow:0 0 0 0 rgba(232,132,157,.8)}100%{box-shadow:0 0 0 14px rgba(232,132,157,0)}}
  .dm-laag{position:fixed;inset:0;z-index:200;pointer-events:none}
  .dm-gat{position:fixed;border-radius:12px;box-shadow:0 0 0 9999px rgba(10,51,44,.72);outline:3px solid var(--goud,#B3A16F);outline-offset:4px;transition:all .35s cubic-bezier(.2,.8,.2,1);pointer-events:none}
  .dm-kaart{position:fixed;z-index:201;width:min(420px,calc(100vw - 24px));background:var(--c,#FBF0E7);color:var(--g,#0a332c);border-radius:14px;padding:20px 22px 16px;box-shadow:0 30px 80px rgba(0,0,0,.45);transition:top .35s,left .35s;pointer-events:auto}
  .dm-kaart .dm-tel{font:600 13px ZSC,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#4a6b63}
  .dm-kaart h3{margin:4px 0 8px;font:600 26px/1.05 ZSC,sans-serif;text-transform:uppercase}
  .dm-kaart p{margin:0;font:15.5px/1.55 ZS,sans-serif}
  .dm-rij{display:flex;gap:8px;align-items:center;margin-top:16px}.dm-rij .dm-sp{flex:1}
  .dm-rij button{border:0;border-radius:999px;font:600 14px ZSC,sans-serif;letter-spacing:.04em;text-transform:uppercase;padding:9px 16px;cursor:pointer}
  .dm-volg{background:var(--g,#0a332c);color:var(--c,#FBF0E7)}.dm-terug{background:transparent;color:var(--g,#0a332c);border:2px solid var(--g,#0a332c)!important}
  .dm-sluit{position:absolute;top:10px;right:12px;background:none;border:0;font-size:24px;line-height:1;color:#4a6b63;cursor:pointer}
  .dm-balk{height:4px;background:#d9e3dd;border-radius:4px;margin-top:14px;overflow:hidden}.dm-balk i{display:block;height:100%;background:var(--r,#E8849D);transition:width .35s}
  @media(max-width:640px){.dm-kaart{left:12px!important;right:12px;width:auto;top:auto!important;bottom:12px}.dm-knop{left:12px;bottom:12px;padding:11px 16px;font-size:14px}}`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);

  const stappen = () => [...document.querySelectorAll('[data-demo]')]
    .filter((e) => e.offsetParent !== null || e.getClientRects().length)
    .sort((a, b) => parseFloat(a.dataset.demo) - parseFloat(b.dataset.demo));
  if (!document.querySelector('[data-demo]')) return;
  // knop links onder, buiten de tabbalk (.phtabs) en niet over de feedbackknop rechts onder

  const knop = document.createElement('button');
  knop.className = 'dm-knop' + (localStorage.getItem('ph-demo-gezien') ? '' : ' nieuw');
  knop.innerHTML = '<span class="dm-p"></span>Rondleiding';
  knop.onclick = () => start(0);
  document.body.appendChild(knop);

  let lijst = [], i = 0, laag, gat, kaart;
  const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function start(n) {
    lijst = stappen(); if (!lijst.length) return;
    // Op de eerste pagina (data-demo-feedback op <body>) als laatste stap de zwevende feedbackknop van feedback.js.
    const fb = document.querySelector('.fb-zwevend');
    if (fb && document.body.dataset.demoFeedback) {
      fb.dataset.demoKop = 'Feedback geven'; fb.dataset.demoTekst = 'Met deze knop geef je overal feedback op de pagina, getypt of ingesproken. Het komt direct bij ons binnen, en je ziet het daarna terug bij het onderdeel.';
      lijst.push(fb);
    }
    localStorage.setItem('ph-demo-gezien', '1'); knop.classList.remove('nieuw'); knop.style.display = 'none';
    laag = document.createElement('div'); laag.className = 'dm-laag';
    gat = document.createElement('div'); gat.className = 'dm-gat';
    kaart = document.createElement('div'); kaart.className = 'dm-kaart'; kaart.setAttribute('role', 'dialog'); kaart.setAttribute('aria-live', 'polite');
    laag.appendChild(gat); document.body.append(laag, kaart);
    addEventListener('keydown', toets); addEventListener('resize', plaats); addEventListener('scroll', plaats, { passive: true });
    toon(n);
  }
  function stop() {
    laag?.remove(); kaart?.remove(); laag = kaart = null; knop.style.display = '';
    removeEventListener('keydown', toets); removeEventListener('resize', plaats); removeEventListener('scroll', plaats);
  }
  function toets(e) { if (e.key === 'Escape') stop(); else if (e.key === 'ArrowRight') volgende(); else if (e.key === 'ArrowLeft' && i > 0) toon(i - 1); }
  function volgende() {
    if (i < lijst.length - 1) return toon(i + 1);
    const v = document.body.dataset.demoVolgende;
    if (v) location.href = v + (v.includes('?') ? '&' : '?') + 'rondleiding=1'; else stop();
  }
  function toon(n) {
    i = n; const el = lijst[i];
    const laatste = i === lijst.length - 1, v = document.body.dataset.demoVolgende, vn = document.body.dataset.demoVolgendeNaam;
    kaart.innerHTML = `<button class="dm-sluit" aria-label="Sluiten">×</button><div class="dm-tel">Stap ${i + 1} van ${lijst.length}</div>
      <h3>${esc(el.dataset.demoKop)}</h3><p>${esc(el.dataset.demoTekst)}</p>
      <div class="dm-rij">${i ? '<button class="dm-terug">Vorige</button>' : ''}<span class="dm-sp"></span>
      <button class="dm-volg">${laatste ? (v ? `Verder: ${esc(vn || 'volgende pagina')}` : 'Klaar') : 'Volgende'}</button></div>
      <div class="dm-balk"><i style="width:${((i + 1) / lijst.length) * 100}%"></i></div>`;
    kaart.querySelector('.dm-sluit').onclick = stop;
    kaart.querySelector('.dm-volg').onclick = volgende;
    const t = kaart.querySelector('.dm-terug'); if (t) t.onclick = () => toon(i - 1);
    const r = el.getBoundingClientRect();
    const past = r.height < innerHeight * 0.7;
    window.scrollTo({ top: scrollY + r.top - (past ? (innerHeight - r.height) / 2 : 90), behavior: 'smooth' });
    setTimeout(plaats, 30); setTimeout(plaats, 450);
    kaart.querySelector('.dm-volg').focus({ preventScroll: true });
  }
  function plaats() {
    if (!kaart) return;
    const r = lijst[i].getBoundingClientRect(), m = 8;
    const top = Math.max(r.top - m, 6), bodem = Math.min(r.bottom + m, innerHeight - 6);
    Object.assign(gat.style, { left: `${r.left - m}px`, top: `${top}px`, width: `${r.width + 2 * m}px`, height: `${Math.max(bodem - top, 0)}px` });
    if (innerWidth <= 640) return;
    const kh = kaart.offsetHeight, kw = kaart.offsetWidth;
    let y = r.bottom + 18 + kh < innerHeight ? r.bottom + 18 : r.top - kh - 18;
    if (y < 12) y = innerHeight - kh - 16;
    const x = Math.min(Math.max(r.left, 12), innerWidth - kw - 12);
    kaart.style.top = `${y}px`; kaart.style.left = `${x}px`;
  }
  if (new URLSearchParams(location.search).get('rondleiding') === '1') addEventListener('load', () => setTimeout(() => start(0), 400));
})();
