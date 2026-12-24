// Feedback en akkoord voor PowerHuys: tekst, inspreken (spraak naar tekst + opname) en akkoordvinkjes.
// Opslag via de Edge Function klantfeedback (Aizy). Elementen: [data-item] krijgt een feedbackknop, input[data-akkoord] een akkoordvinkje.
(() => {
  const API = 'https://dswcmplccvxbyrhcicrp.supabase.co/functions/v1/klantfeedback';
  const KLANT = 'powerhuys';
  const pagina = location.pathname;
  let data = { feedback: [], akkoord: {} };

  const css = `
  .fb-knop{display:inline-flex;align-items:center;gap:8px;margin-top:10px;background:var(--g);color:var(--c);border:0;border-radius:999px;font:600 15px ZSC,sans-serif;letter-spacing:.04em;text-transform:uppercase;padding:9px 16px;cursor:pointer}
  .fb-knop:hover{background:#123f37}.fb-knop .n{background:var(--r);color:var(--g);border-radius:999px;padding:1px 8px;font-size:13px}
  .fb-zwevend{position:fixed;right:20px;bottom:20px;z-index:50;box-shadow:0 10px 30px rgba(0,0,0,.25);background:var(--r);color:var(--g);font-size:17px;padding:14px 22px}
  .fb-blok{margin-top:22px}.fb-blok>.fb-knop{margin:0 8px 8px 0;border:2px solid var(--g);height:40px;box-sizing:border-box;vertical-align:top}.fb-donker>.fb-goed{border-color:#fff}.fb-donker>.fb-knop:not(.fb-goed){border-color:var(--c)}.fb-blok .fb-lijst{margin-top:4px}
  .fb-lijst{margin:10px 0 0;padding:0;list-style:none;max-width:70ch}.fb-lijst li{background:#fff;color:#0a332c;border-left:4px solid var(--goud);padding:8px 12px;margin:6px 0;font-size:15px}
  .fb-lijst small{display:block;color:#4a6b63;font-size:12px}.fb-lijst audio{display:block;margin-top:6px;height:34px;box-shadow:none}
  .fb-modal{position:fixed;inset:0;background:rgba(10,51,44,.6);display:none;align-items:center;justify-content:center;z-index:100;padding:16px}
  .fb-modal.open{display:flex}.fb-doos{background:var(--c);color:var(--g);width:min(560px,100%);border-radius:14px;padding:24px;box-shadow:0 30px 80px rgba(0,0,0,.4)}
  .fb-doos h3{margin:0 0 4px;font-size:28px}.fb-doos .over{font-size:14px;color:#4a6b63;margin:0 0 14px}
  .fb-doos input,.fb-doos textarea{width:100%;font:16px ZS,sans-serif;padding:10px 12px;border:2px solid #c9d6cf;border-radius:8px;background:#fff;color:var(--g)}
  .fb-doos textarea{min-height:130px;margin-top:10px;resize:vertical}.fb-rij{display:flex;gap:10px;align-items:center;margin-top:12px;flex-wrap:wrap}
  .fb-mic{background:var(--m);color:var(--g)}.fb-mic.aan{background:var(--r);animation:fbp 1.2s infinite}@keyframes fbp{50%{opacity:.6}}
  .fb-stuur{background:var(--g)}.fb-weg{background:transparent;color:var(--g);border:2px solid var(--g)}.fb-status{font-size:14px;color:#4a6b63}
  .fb-wie{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 8px}.fb-wie-g{width:86px;font:600 12px ZSC,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#4a6b63}@media(max-width:520px){.fb-wie-g{width:100%}}.fb-wie button{font:600 14px ZSC,sans-serif;letter-spacing:.03em;text-transform:uppercase;padding:7px 12px;border-radius:999px;border:2px solid var(--g);background:#fff;color:var(--g);cursor:pointer}
  .fb-wie button.aan{background:var(--g);color:var(--c)}.fb-wie-l{font:600 13px ZSC,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#4a6b63;margin:0 0 6px}
  .fb-naam[hidden]{display:none}.fb-goed{background:#fff;color:var(--g);border:2px solid var(--g);margin-left:8px}.fb-goed:hover{background:var(--m)}
  .fb-wiebox .fb-doos{width:min(440px,100%)}
  .fb-ak{display:inline-flex;align-items:center;gap:10px;cursor:pointer;font:600 16px ZSC,sans-serif;text-transform:uppercase;letter-spacing:.03em}
  .fb-ak input:disabled{cursor:default;opacity:1}@media(max-width:640px){.fb-zwevend{right:12px;bottom:12px;padding:11px 16px;font-size:14px}}.fb-zwevend,.dm-knop{transition:opacity .2s,transform .2s}@media(max-width:820px){.ph-top .fb-zwevend,.ph-top .dm-knop{opacity:0;transform:translateY(80px);pointer-events:none}}
  .fb-ak input{width:26px;height:26px;accent-color:#0a332c;cursor:pointer}.fb-ak small{font:12px ZS,sans-serif;text-transform:none;color:#4a6b63;letter-spacing:0}`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);

  const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tijd = (t) => new Date(t).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const naamOpslag = () => localStorage.getItem('ph-naam') || '';
  // Wie geeft de feedback: PowerHuys (MTMO) en het Aizy-team, plus een vrije naam.
  const GROEPEN = [['PowerHuys', ['Dennis', 'Robert', 'Minouche']], ['Aizy', ['Ramon', 'Tom', 'Enrico', 'Max']]];
  const MENSEN = GROEPEN.flatMap((g) => g[1]);
  const wieHtml = `<p class="fb-wie-l">Wie ben je?</p>${GROEPEN.map(([g, ns]) => `<div class="fb-wie"><span class="fb-wie-g">${g}</span>${ns.map((n) => `<button type="button" data-n="${n}">${n}</button>`).join('')}</div>`).join('')}<div class="fb-wie"><span class="fb-wie-g"></span><button type="button" data-n="">Iemand anders</button></div><input class="fb-naam" placeholder="Je naam" autocomplete="name" hidden>`;
  function koppelWie(doos) {
    const knoppen = [...doos.querySelectorAll('.fb-wie button')], inp = doos.querySelector('.fb-naam');
    const zet = (n) => { const bekend = MENSEN.includes(n); knoppen.forEach((b) => b.classList.toggle('aan', bekend ? b.dataset.n === n : (b.dataset.n === '' && inp.dataset.anders === '1'))); inp.hidden = bekend || inp.dataset.anders !== '1'; inp.value = bekend ? n : inp.value; };
    knoppen.forEach((b) => b.onclick = () => { inp.dataset.anders = b.dataset.n ? '' : '1'; if (!b.dataset.n) { inp.value = MENSEN.includes(inp.value) ? '' : inp.value; zet(''); inp.focus(); } else zet(b.dataset.n); });
    return { vul: () => { const n = naamOpslag(); inp.dataset.anders = n && !MENSEN.includes(n) ? '1' : ''; inp.value = n; zet(n); }, naam: () => inp.value.trim() };
  }

  // ---------- Modal ----------
  document.body.insertAdjacentHTML('beforeend', `<div class="fb-modal" role="dialog" aria-modal="true"><div class="fb-doos">
    <h3>Feedback</h3><p class="over"></p>
    ${wieHtml}
    <textarea class="fb-tekst" placeholder="Typ je feedback, of druk op Inspreken en praat gewoon."></textarea>
    <div class="fb-rij"><button class="fb-knop fb-mic" type="button">🎙 Inspreken</button><span class="fb-status"></span></div>
    <div class="fb-rij"><button class="fb-knop fb-stuur" type="button">Versturen</button><button class="fb-knop fb-weg" type="button">Annuleren</button></div>
  </div></div>`);
  const M = document.querySelector('.fb-modal'), tx = M.querySelector('.fb-tekst'), W = koppelWie(M), st = M.querySelector('.fb-status'), mic = M.querySelector('.fb-mic');
  let item = '', rec = null, herk = null, stukken = [], audioType = '', basisTekst = '';

  const open = (it) => { item = it; M.querySelector('.over').textContent = it ? `Over: ${it}` : 'Algemene feedback op deze pagina'; W.vul(); tx.value = ''; st.textContent = ''; stukken = []; M.classList.add('open'); tx.focus(); };
  const sluit = () => { stopOpname(); M.classList.remove('open'); };

  // Kleine keuze "wie ben je" voor akkoord, gewenst budget en Goed zo (zonder het tekstvak).
  document.body.insertAdjacentHTML('beforeend', `<div class="fb-modal fb-wiebox" role="dialog" aria-modal="true"><div class="fb-doos"><h3>Wie ben je?</h3><p class="over">Dan weten we van wie dit komt.</p>${wieHtml}<div class="fb-rij"><button class="fb-knop fb-stuur" type="button">Verder</button><button class="fb-knop fb-weg" type="button">Annuleren</button></div></div></div>`);
  const WB = document.querySelector('.fb-wiebox'), W2 = koppelWie(WB);
  const kiesNaam = () => naamOpslag() ? Promise.resolve(naamOpslag()) : new Promise((klaar) => {
    W2.vul(); WB.classList.add('open');
    const af = (n) => { WB.classList.remove('open'); if (n) localStorage.setItem('ph-naam', n); klaar(n); };
    WB.querySelector('.fb-stuur').onclick = () => W2.naam() && af(W2.naam());
    WB.querySelector('.fb-weg').onclick = () => af('');
  });
  M.querySelector('.fb-weg').onclick = sluit;
  M.addEventListener('click', (e) => { if (e.target === M) sluit(); });

  // ---------- Inspreken: spraak naar tekst (waar de browser het kan) + opname als back-up ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  async function startOpname() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioType = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
      rec = new MediaRecorder(stream, audioType ? { mimeType: audioType } : undefined);
      audioType = rec.mimeType || audioType || 'audio/webm';
      stukken = [];
      rec.ondataavailable = (e) => e.data.size && stukken.push(e.data);
      rec.onstop = () => stream.getTracks().forEach((t) => t.stop());
      rec.start();
    } catch (e) { st.textContent = 'Geen toegang tot de microfoon. Typen kan altijd.'; return; }
    if (SR) {
      herk = new SR(); herk.lang = 'nl-NL'; herk.continuous = true; herk.interimResults = true;
      basisTekst = tx.value ? tx.value.trim() + ' ' : '';
      herk.onresult = (e) => { let s = ''; for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript; tx.value = basisTekst + s; };
      herk.onend = () => { if (rec && rec.state === 'recording') try { herk.start(); } catch {} };
      try { herk.start(); } catch {}
      st.textContent = 'Luistert… je tekst verschijnt hierboven.';
    } else st.textContent = 'Neemt op… (deze browser zet spraak niet om in tekst; het spraakbericht komt wel mee).';
    mic.classList.add('aan'); mic.textContent = '■ Stop';
  }
  function stopOpname() {
    if (herk) { const h = herk; herk = null; h.onend = null; try { h.stop(); } catch {} }
    if (rec && rec.state === 'recording') rec.stop();
    mic.classList.remove('aan'); mic.textContent = '🎙 Inspreken';
    if (stukken.length || rec) st.textContent = 'Opname klaar. Pas de tekst aan als dat nodig is en verstuur.';
  }
  mic.onclick = () => (mic.classList.contains('aan') ? stopOpname() : startOpname());

  const naarB64 = (blob) => new Promise((r) => { const f = new FileReader(); f.onload = () => r(String(f.result).split(',')[1]); f.readAsDataURL(blob); });
  M.querySelector('.fb-stuur').onclick = async () => {
    stopOpname();
    await new Promise((r) => setTimeout(r, 300));
    const tekst = tx.value.trim();
    const blob = stukken.length ? new Blob(stukken, { type: audioType }) : null;
    if (!W.naam()) { st.textContent = 'Kies eerst wie je bent, dan weten we bij wie we terugkomen.'; return; }
    if (!tekst && !blob) { st.textContent = 'Typ of spreek eerst iets in.'; return; }
    localStorage.setItem('ph-naam', W.naam());
    st.textContent = 'Versturen…';
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ klant: KLANT, soort: 'feedback', item, naam: W.naam(), tekst, audio: blob ? await naarB64(blob) : undefined, audioType, pagina }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).fout || r.status);
      st.textContent = 'Dank je, ontvangen.';
      await laad();
      setTimeout(sluit, 900);
    } catch (e) { st.textContent = `Versturen lukte niet (${e.message}). Probeer het nog eens.`; }
  };

  // ---------- Knoppen en bestaande feedback per onderdeel ----------
  function teken() {
    document.querySelectorAll('[data-item]').forEach((el) => {
      const it = el.dataset.itemLive || el.dataset.item;
      let k = el.querySelector(':scope > .fb-blok, :scope > .in > .fb-blok');
      if (!k) { k = document.createElement('div'); k.className = 'fb-blok'; ([...el.querySelectorAll(':scope > .in')].pop() || el).appendChild(k);
        const [r, g, b] = getComputedStyle(k).color.match(/\d+/g).map(Number); if (r + g + b > 450) k.classList.add('fb-donker'); }
      const mijn = data.feedback.filter((f) => f.item === it);
      k.innerHTML = `<button class="fb-knop" type="button" title="Feedback op ${esc(it)}">Feedback geven${mijn.length ? ` <span class="n">${mijn.length}</span>` : ''}</button><button class="fb-knop fb-goed" type="button" title="Eén klik: dit is goed zo">✓ Goed zo</button>` +
        (mijn.length ? `<ul class="fb-lijst">${mijn.map((f) => `<li>${esc(f.tekst) || '<i>Spraakbericht</i>'}<small>${esc(f.naam || 'Anoniem')} · ${tijd(f.tijd)}</small>${f.audioUrl ? `<audio controls preload="none" src="${esc(f.audioUrl)}"></audio>` : ''}</li>`).join('')}</ul>` : '');
      k.querySelector('button').onclick = () => open(it);
      k.querySelector('.fb-goed').onclick = async (e) => {
        const b = e.currentTarget, naam = await kiesNaam(); if (!naam) return;
        b.disabled = true; b.textContent = 'Bezig…';
        try {
          const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ klant: KLANT, soort: 'feedback', item: it, naam, tekst: 'Goed zo, akkoord op deze versie.', pagina }) });
          if (!r.ok) throw new Error(r.status);
          await laad();
        } catch { alert('Opslaan lukte niet. Probeer het nog eens.'); b.disabled = false; b.textContent = '✓ Goed zo'; }
      };
    });
    document.querySelectorAll('input[data-akkoord]').forEach((cb) => {
      const a = data.akkoord[cb.dataset.akkoord];
      const vast = cb.dataset.klaar; // data-klaar="Dennis, 22 dec": door Aizy vastgesteld, staat altijd op klaar
      cb.checked = !!vast || !!(a && a.waarde); cb.disabled = !!vast;
      const info = cb.parentElement.querySelector('small');
      const klaar = cb.dataset.akkoord.startsWith('Klaar · ');
      if (info) info.textContent = vast ? `Klaar · ${vast}` : a ? `${a.waarde ? (klaar ? 'Afgevinkt' : 'Akkoord') : (klaar ? 'Teruggezet' : 'Ingetrokken')} · ${a.naam || 'Anoniem'} · ${tijd(a.tijd)}` : '';
    });
    document.querySelectorAll('[data-gewenst]').forEach((el) => {
      const it = 'Gewenst budget · ' + el.dataset.gewenst;
      const l = data.feedback.filter((f) => f.item === it).sort((x, y) => new Date(x.tijd) - new Date(y.tijd)).pop();
      const info = el.querySelector('small');
      if (info) info.textContent = l ? `${l.tekst} · ${l.naam || 'Anoniem'} · ${tijd(l.tijd)}` : '';
    });
    document.dispatchEvent(new CustomEvent('fb-klaar', { detail: data }));
  }
  document.addEventListener('change', async (e) => {
    const cb = e.target.closest && e.target.closest('input[data-akkoord]');
    if (!cb) return;
    const naam = await kiesNaam();
    if (!naam) { cb.checked = !cb.checked; return; }
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ klant: KLANT, soort: 'akkoord', item: cb.dataset.akkoord, waarde: cb.checked, naam, pagina }) });
      if (!r.ok) throw new Error(r.status);
      data.akkoord = (await r.json()).akkoord; teken();
    } catch { cb.checked = !cb.checked; alert('Opslaan lukte niet. Probeer het nog eens.'); }
  });

  // Gewenst budget: opgeslagen als feedback op 'Gewenst budget · <regel>'.
  document.addEventListener('click', async (e) => {
    const k = e.target.closest && e.target.closest('.gw-stuur');
    if (!k) return;
    const el = k.closest('[data-gewenst]'), inp = el.querySelector('input');
    const bedrag = inp.value.replace(/[^0-9,.]/g, '').trim();
    if (!bedrag) { inp.focus(); return; }
    const naam = await kiesNaam();
    if (!naam) return;
    k.disabled = true; k.textContent = 'Bezig…';
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ klant: KLANT, soort: 'feedback', item: 'Gewenst budget · ' + el.dataset.gewenst, naam, tekst: `Gewenst: € ${bedrag} per ${el.dataset.eenheid || 'maand'}`, pagina }) });
      if (!r.ok) throw new Error(r.status);
      inp.value = ''; await laad();
    } catch { alert('Opslaan lukte niet. Probeer het nog eens.'); }
    k.disabled = false; k.textContent = 'Doorgeven';
  });

  async function laad() {
    try { const r = await fetch(`${API}?klant=${KLANT}`); if (r.ok) data = await r.json(); } catch {}
    teken();
  }
  window.fbHerteken = teken;

  const z = document.createElement('button');
  z.className = 'fb-knop fb-zwevend'; z.type = 'button'; z.textContent = 'Feedback geven';
  // Andere naam kiezen kan altijd in het feedbackvenster; daar staat de keuze bovenaan.
  z.onclick = () => open('');
  document.body.appendChild(z);
  // Op mobiel blijven de zwevende knoppen weg zolang het openingsscherm in beeld is.
  const top = () => document.documentElement.classList.toggle('ph-top', scrollY < innerHeight * .6);
  addEventListener('scroll', top, { passive: true }); addEventListener('resize', top); top();
  laad();
})();
