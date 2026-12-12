/* Taules en joc · nucli: dades, utilitats, finestres, teclat i navegació */
'use strict';
window.M = {};
(function (M) {
  const KEY = 'taules_en_joc_v1';

  /* ---------- Utilitats ---------- */
  M.$ = (s, r = document) => r.querySelector(s);
  M.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  M.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  M.h = function (tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) { if (sv == null) continue; if (sk.startsWith('--')) e.style.setProperty(sk, sv); else e.style[sk] = sv; } }
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else if (k === 'html') e.innerHTML = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat(Infinity)) {
      if (c == null || c === false) continue;
      e.append(c.nodeType ? c : document.createTextNode(c));
    }
    return e;
  };
  M.svg = function (tag, attrs, ...kids) {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
    for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(c));
    return e;
  };
  M.rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  M.pick = arr => arr[Math.floor(Math.random() * arr.length)];
  M.shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  M.sleep = ms => new Promise(r => setTimeout(r, ms));
  M.dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  M.plural = (n, s, p) => n === 1 ? s : p;
  M.del = n => (n === 1 || n === 11) ? "de l'" + n : 'del ' + n; // "taula del 4", "taula de l'1"
  M.TAULES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  /* ---------- Amics de cada taula (on trobem el nombre al món real) ---------- */
  M.AMICS = [
    { n: 0, e: '🍩', nom: 'el dònut', color: '#8e98ad', on: 'El dònut té un forat al mig: zero!' },
    { n: 1, e: '🦄', nom: "l'unicorn", color: '#b77ee8', on: "L'unicorn només té 1 banya." },
    { n: 2, e: '🐧', nom: 'el pingüí', color: '#3d9be9', on: 'El pingüí camina amb 2 potes.' },
    { n: 3, e: '☘️', nom: 'el trèvol', color: '#2eae63', on: 'El trèvol té 3 fulles.' },
    { n: 4, e: '🐱', nom: 'el gat', color: '#f08a24', on: 'El gat té 4 potes.' },
    { n: 5, e: '⭐', nom: "l'estrella", color: '#e2ab00', on: "L'estrella té 5 puntes, com els 5 dits d'una mà." },
    { n: 6, e: '🐞', nom: 'la marieta', color: '#e64a4a', on: 'Els insectes, com la marieta, tenen 6 potes.' },
    { n: 7, e: '🌈', nom: "l'arc de Sant Martí", color: '#7b68ee', on: "L'arc de Sant Martí té 7 colors. I la setmana, 7 dies!" },
    { n: 8, e: '🐙', nom: 'el pop', color: '#ec5f9e', on: 'El pop té 8 braços.' },
    { n: 9, e: '#️⃣', nom: 'el tres en ratlla', color: '#16a5a0', on: 'El tauler del tres en ratlla té 9 caselles.' },
    { n: 10, e: '🙌', nom: 'les mans', color: '#d8693f', on: 'Entre les dues mans tenim 10 dits.' }
  ];
  M.color = n => M.AMICS[n] ? M.AMICS[n].color : '#5b5bd6';
  M.OBJECTES = ['🍪', '🍓', '🍒', '🍋', '🍊', '🫐', '🧁', '🍇', '🍬', '🥕', '🍎'];
  M.AVATARS = ['🦊', '🐼', '🐯', '🐸', '🐵', '🦁', '🐨', '🐰', '🐻', '🐶', '🦄', '🐲', '🐳', '🦉', '🐢', '🦖'];
  M.ADHESIUS = ['🚀', '🦕', '🌋', '🎸', '🏰', '🛸', '🐳', '🌵', '🎡', '🦜', '🧜', '🍕', '🏆', '🪐', '🦓', '🎨', '🐝', '⛵', '🌻', '🧩', '🦒', '🎢', '🐉', '🍦', '🛹', '🦩', '🎻', '🗿', '🐬', '🌍', '🎈', '🦔', '🏝️', '🧸', '🦚', '🎃', '🍄', '🐊', '🔭', '👑'];
  M.ESTRELLES_PER_ADHESIU = 10;

  /* ---------- Estat i desament ---------- */
  function blank() { return { v: 1, pin: null, active: null, profiles: [] }; }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.profiles)) return s;
    } catch (e) { /* sense dades */ }
    return blank();
  }
  M.state = load();
  M.save = function () {
    try { localStorage.setItem(KEY, JSON.stringify(M.state)); return true; }
    catch (e) { console.warn('No es pot desar', e); return false; }
  };
  let saveTimer = null;
  M.saveSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(M.save, 400); };

  M.newProfile = (name, avatar) => ({
    id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: String(name).trim().slice(0, 20) || 'Jugador',
    avatar: avatar || M.pick(M.AVATARS),
    created: Date.now(),
    facts: {}, stars: 0, stickers: [], days: {}, sessions: [], tools: {}, lastTables: [], studied: {}, newSticker: null, resetAt: 0, nameAt: 0
  });
  M.me = () => M.state.profiles.find(p => p.id === M.state.active) || null;

  /* ---------- Model de progrés per operació (caixes de Leitner 0–5) ---------- */
  const DIA = 86400000;
  const INTERVAL = [0, 0, 1, 2, 4, 8]; // dies fins que toca repassar segons la caixa
  M.key = (a, b) => a <= b ? a + 'x' + b : b + 'x' + a;
  M.fact = (p, a, b) => (p && p.facts[M.key(a, b)]) || { b: 0, ok: 0, ko: 0, last: 0, up: 0, ms: 0 };
  M.record = function (a, b, correct, helped, ms) {
    const p = M.me(); if (!p) return;
    const k = M.key(a, b);
    const f = p.facts[k] || (p.facts[k] = { b: 0, ok: 0, ko: 0, last: 0, up: 0, ms: 0 });
    const now = Date.now();
    if (correct) {
      f.ok++;
      // només puja de caixa si no ha calgut ajuda, i com a molt un cop cada 8 h a partir de la caixa 2
      if (!helped && (f.b < 2 || now - f.up > 8 * 3600000)) { f.b = Math.min(5, f.b + 1); f.up = now; }
      if (ms && !helped) f.ms = f.ms ? Math.round(f.ms * 0.7 + ms * 0.3) : ms;
    } else {
      f.ko++;
      f.b = Math.max(0, f.b - 2);
    }
    f.last = now;
    M.saveSoon();
  };
  M.level = f => !f.last ? 'new' : f.b >= 4 ? 'good' : (f.b === 0 || f.ko > f.ok) ? 'low' : 'mid';
  M.isDue = f => !f.last || Date.now() - f.last >= INTERVAL[f.b] * DIA;
  M.tableMastery = function (n, p = M.me()) {
    let s = 0;
    for (const i of M.TAULES) s += M.fact(p, n, i).b;
    return s / (5 * 11);
  };
  M.tableStars = function (n, p = M.me()) {
    const m = M.tableMastery(n, p);
    return m >= 0.85 ? 3 : m >= 0.55 ? 2 : m >= 0.25 ? 1 : 0;
  };
  M.tableSeen = (n, p = M.me()) => M.TAULES.some(i => M.fact(p, n, i).last);

  /* Tria intel·ligent de preguntes: prioritza les que fallen, les que toca repassar i en presenta de noves a poc a poc */
  M.smartPick = function (tables, count = 10) {
    const p = M.me();
    const seenKeys = new Set();
    const cands = [];
    for (const t of tables) for (const i of M.TAULES) {
      const k = M.key(t, i); if (seenKeys.has(k)) continue; seenKeys.add(k);
      const f = M.fact(p, t, i);
      let w;
      if (!f.last) w = 1.6;
      else {
        w = Math.pow(5 - f.b, 2) * 0.6 + 0.3;
        if (M.isDue(f)) w += 3;
        w += Math.min(f.ko, 4) * 0.8;
        if (f.b >= 4 && !M.isDue(f)) w *= 0.25;
      }
      if (t <= 1 || i <= 1) w *= 0.3; // el 0 i l'1 són fàcils: que surtin menys
      cands.push({ a: t, b: i, w });
    }
    const out = [];
    while (out.length < count && cands.length) {
      const tot = cands.reduce((s, c) => s + c.w, 0);
      let r = Math.random() * tot, idx = 0;
      for (; idx < cands.length - 1; idx++) { r -= cands[idx].w; if (r <= 0) break; }
      const c = cands.splice(idx, 1)[0];
      out.push(Math.random() < 0.5 ? [c.a, c.b] : [c.b, c.a]);
    }
    while (out.length < count && out.length) out.push(M.pick(out)); // per si hi ha poques operacions
    return out;
  };
  /* Operacions per practicar una sola taula (sempre la taula com a primer o segon factor) */
  M.tablePick = function (n, count = 10) {
    const p = M.me();
    const items = M.TAULES.map(i => {
      const f = M.fact(p, n, i);
      let w = f.last ? Math.pow(5 - f.b, 2) * 0.5 + 0.4 + Math.min(f.ko, 4) * 0.6 : 1.4;
      if (i <= 1) w *= 0.35;
      return { i, w };
    });
    const out = [];
    let pool = [...items];
    while (out.length < count) {
      if (!pool.length) pool = [...items];
      const tot = pool.reduce((s, c) => s + c.w, 0);
      let r = Math.random() * tot, idx = 0;
      for (; idx < pool.length - 1; idx++) { r -= pool[idx].w; if (r <= 0) break; }
      const c = pool.splice(idx, 1)[0];
      out.push(Math.random() < 0.65 ? [n, c.i] : [c.i, n]);
    }
    return out;
  };

  /* ---------- Estrelles, adhesius i sessions ---------- */
  M.addStars = function (n) {
    const p = M.me(); if (!p || !n) return null;
    const before = Math.floor(p.stars / M.ESTRELLES_PER_ADHESIU);
    p.stars += n;
    const after = Math.floor(p.stars / M.ESTRELLES_PER_ADHESIU);
    let won = null;
    for (let i = before; i < after && p.stickers.length < M.ADHESIUS.length; i++) {
      const next = M.ADHESIUS.find(s => !p.stickers.includes(s));
      if (next) { p.stickers.push(next); won = next; p.newSticker = next; }
    }
    M.save();
    M.updateTop();
    return won;
  };
  M.logSession = function (mode, ok, ko, extra) {
    const p = M.me(); if (!p) return;
    p.sessions.push(Object.assign({ d: Date.now(), mode, ok, ko }, extra || {}));
    if (p.sessions.length > 150) p.sessions.splice(0, p.sessions.length - 150);
    M.save();
  };
  /* Taules estudiades a la secció "Les taules": en acabar-ne la pràctica o després d'una estona dins la taula */
  M.markStudied = function (n) {
    const p = M.me(); if (!p) return;
    p.studied = p.studied || {};
    if (!p.studied[n]) { p.studied[n] = Date.now(); M.save(); }
  };
  M.studiedTables = function (p = M.me()) {
    if (!p) return [];
    const st = Object.assign({}, p.studied || {});
    (p.sessions || []).forEach(s => { if (s.mode === 'taula' && s.t != null && !st[s.t]) st[s.t] = s.d; }); // perfils antics
    return Object.keys(st).map(Number).filter(n => n >= 0 && n <= 10).sort((a, b) => a - b);
  };
  M.markTool = id => { const p = M.me(); if (p && !p.tools[id]) { p.tools[id] = Date.now(); M.saveSoon(); } };

  /* ---------- Temps de pràctica (només mentre hi ha activitat) ---------- */
  let lastAct = Date.now();
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true }));
  setInterval(() => {
    const p = M.me();
    if (!p || document.hidden || Date.now() - lastAct > 90000 || M.route === 'pares' || M.route === 'perfils') return;
    const d = M.dayKey();
    p.days[d] = (p.days[d] || 0) + 10;
    M.saveSoon();
  }, 10000);

  /* ---------- Finestres, avisos i celebracions ---------- */
  /* Finestra amb <dialog> natiu: el navegador bloqueja la pàgina de darrere, manté el focus a dins,
     tanca amb Esc o el gest d'enrere i torna el focus on era. */
  M.modal = function (content, { buttons = [{ label: "D'acord", value: true, primary: true }], dismiss = true, cls = '' } = {}) {
    return new Promise(res => {
      let result = null;
      const dlg = M.h('dialog', { class: 'modal ' + cls, closedby: dismiss ? 'any' : 'none' });
      const pick = v => { result = v; dlg.close(); };
      dlg.append(M.h('form', { method: 'dialog' },
        content,
        buttons.length ? M.h('div', { class: 'modal-btns' }, buttons.map(b =>
          // el botó principal és de tipus "submit": així la tecla Retorn d'un camp de text l'activa
          M.h('button', { class: 'btn ' + (b.primary ? 'btn-primary' : b.danger ? 'btn-danger' : 'btn-ghost'), type: b.primary ? 'submit' : 'button',
            onclick: () => pick(b.value !== undefined ? b.value : b.label) }, b.label))) : null));
      const title = dlg.querySelector('h1, h2, h3');
      if (title) { title.id = title.id || 'dlg-' + Date.now().toString(36); dlg.setAttribute('aria-labelledby', title.id); }
      const f = dlg.querySelector('input, .btn-primary, button'); if (f) f.autofocus = true;
      if (!dismiss) dlg.addEventListener('cancel', e => e.preventDefault());
      else if (!('closedBy' in HTMLDialogElement.prototype)) {
        // Safari encara no entén closedby="any": tanquem en tocar fora de la finestra
        const outside = e => { const r = dlg.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
        let pressedOutside = false;
        dlg.addEventListener('pointerdown', e => { pressedOutside = outside(e); });
        dlg.addEventListener('pointerup', e => { if (pressedOutside && outside(e)) dlg.close(); });
      }
      dlg.addEventListener('close', () => { dlg.remove(); res(result); });
      document.body.append(dlg);
      dlg.showModal();
    });
  };
  M.confirm = (msg, ok = 'Sí', ko = 'No', danger = false) => M.modal(M.h('p', { class: 'modal-text' }, msg), {
    buttons: [{ label: ko, value: false }, { label: ok, value: true, primary: !danger, danger }]
  });
  M.toast = function (msg, ms = 2200) {
    const t = M.h('div', { class: 'toast', role: 'status' }, msg);
    document.body.append(t);
    requestAnimationFrame(() => t.classList.add('in'));
    setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, ms);
  };
  M.confetti = function (n = 40) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#ff6b6b', '#ffc93c', '#2fb67c', '#5b5bd6', '#3d9be9', '#ec5f9e'];
    const wrap = M.h('div', { class: 'confetti', 'aria-hidden': 'true' });
    for (let i = 0; i < n; i++) {
      wrap.append(M.h('i', { style: {
        left: Math.random() * 100 + '%', background: M.pick(colors),
        animationDelay: Math.random() * 0.4 + 's', animationDuration: 1.2 + Math.random() * 1.2 + 's',
        transform: 'rotate(' + M.rand(0, 360) + 'deg)'
      } }));
    }
    document.body.append(wrap);
    setTimeout(() => wrap.remove(), 3000);
  };
  M.bounce = el => { if (!el) return; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); };
  M.shake = el => { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };

  /* ---------- Teclat numèric gran (pensat per al mòbil) ---------- */
  M.keypad = function (onSubmit, { maxLen = 3 } = {}) {
    let val = '';
    const display = M.h('span', { class: 'kp-display empty', 'aria-live': 'polite' }, '?');
    const api = {
      display,
      get value() { return val; },
      set(v) { val = String(v); paint(); },
      clear() { val = ''; paint(); },
      disabled: false
    };
    function paint() { display.textContent = val === '' ? '?' : val; display.classList.toggle('empty', val === ''); }
    function press(k) {
      if (api.disabled) return;
      if (k === 'del') val = val.slice(0, -1);
      else if (k === 'ok') { if (val !== '') onSubmit(parseInt(val, 10)); return; }
      else if (val.length < maxLen) val = (val === '0' ? '' : val) + k;
      paint();
    }
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'];
    api.el = M.h('div', { class: 'keypad' }, keys.map(k => M.h('button', {
      class: 'kp-key' + (k === 'ok' ? ' kp-ok' : k === 'del' ? ' kp-del' : ''), type: 'button',
      'aria-label': k === 'del' ? 'Esborra' : k === 'ok' ? 'Comprova' : k,
      onclick: () => press(k)
    }, k === 'del' ? '⌫' : k === 'ok' ? '✓' : k)));
    api.press = press;
    M.activeKeypad = api;
    return api;
  };
  addEventListener('keydown', e => {
    const kp = M.activeKeypad;
    if (!kp || !document.body.contains(kp.el) || document.querySelector('dialog[open]')) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (/^[0-9]$/.test(e.key)) { kp.press(e.key); e.preventDefault(); }
    else if (e.key === 'Backspace') { kp.press('del'); e.preventDefault(); }
    else if (e.key === 'Enter') { kp.press('ok'); e.preventDefault(); }
  });

  /* Petit comptador − n + */
  M.stepper = function (label, value, min, max, onChange, { color } = {}) {
    let v = value;
    const out = M.h('strong', { class: 'st-val' }, String(v));
    const set = nv => { nv = Math.max(min, Math.min(max, nv)); if (nv === v) return; v = nv; out.textContent = v; M.bounce(out); onChange(v); };
    const el = M.h('div', { class: 'stepper', style: color ? { '--c': color } : null },
      M.h('span', { class: 'st-label' }, label),
      M.h('div', { class: 'st-row' },
        M.h('button', { class: 'st-btn', type: 'button', 'aria-label': 'Menys', onclick: () => set(v - 1) }, '−'),
        out,
        M.h('button', { class: 'st-btn', type: 'button', 'aria-label': 'Més', onclick: () => set(v + 1) }, '+')));
    el.setValue = nv => { v = nv; out.textContent = v; };
    el.getValue = () => v;
    return el;
  };

  /* Selector de taules (xips) per als jocs */
  M.tablePicker = function (selected, onChange, { min = 1, exclude = [] } = {}) {
    let sel = new Set(selected);
    const wrap = M.h('div', { class: 'chips', role: 'group', 'aria-label': 'Taules' });
    function paint() {
      wrap.innerHTML = '';
      M.TAULES.filter(n => !exclude.includes(n)).forEach(n => wrap.append(M.h('button', {
        class: 'chip' + (sel.has(n) ? ' on' : ''), type: 'button', style: { '--c': M.color(n) }, 'aria-pressed': sel.has(n) ? 'true' : 'false',
        onclick: () => {
          if (sel.has(n)) { if (sel.size <= min) { M.toast('Tria com a mínim una taula'); return; } sel.delete(n); } else sel.add(n);
          paint(); onChange([...sel].sort((a, b) => a - b));
        }
      }, String(n))));
      wrap.append(M.h('button', { class: 'chip chip-all', type: 'button', onclick: () => {
        const all = M.TAULES.filter(n => !exclude.includes(n));
        sel = sel.size === all.length ? new Set(all.slice(all.length > 3 ? 2 : 0).slice(0, min)) : new Set(all);
        paint(); onChange([...sel].sort((a, b) => a - b));
      } }, sel.size === M.TAULES.filter(n => !exclude.includes(n)).length ? 'Cap' : 'Totes'));
    }
    paint();
    return wrap;
  };
  M.defaultTables = function (exclude = []) {
    const p = M.me();
    let t = (p && p.lastTables && p.lastTables.length) ? p.lastTables : [2, 3, 4, 5];
    t = t.filter(n => !exclude.includes(n));
    return t.length ? t : [2, 3, 4, 5];
  };
  M.rememberTables = t => { const p = M.me(); if (p) { p.lastTables = t; M.saveSoon(); } };

  /* ---------- Navegació (hash) ---------- */
  M.routes = {};
  M.route = '';
  let cleanups = [];
  M.onLeave = fn => cleanups.push(fn);
  M.go = path => { const h = '#/' + path; if (location.hash === h) render(); else location.hash = h; };
  M.back = fallback => { if (history.length > 1 && M._navCount > 1) history.back(); else M.go(fallback || 'inici'); };
  M._navCount = 0;
  function render() {
    cleanups.forEach(f => { try { f(); } catch (e) { console.error(e); } });
    cleanups = [];
    M.activeKeypad = null;
    const raw = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    const [path, q] = raw.split('?');
    const parts = path.split('/').filter(Boolean);
    let name = parts[0] || 'inici';
    if (!M.me() && name !== 'pares') name = 'perfils';
    const fn = M.routes[name] || M.routes.inici;
    const main = M.$('#app');
    main.innerHTML = '';
    main.className = 'route-' + name;
    M.route = name;
    document.body.dataset.route = name;
    window.scrollTo(0, 0);
    M._navCount++;
    try { fn(main, parts.slice(1), new URLSearchParams(q || '')); }
    catch (e) { console.error(e); main.append(M.h('div', { class: 'card' }, 'Vaja, alguna cosa ha fallat. ', M.h('a', { href: '#/inici' }, "Torna a l'inici"))); }
    M.updateTop();
    M.$$('.nav-btn').forEach(b => b.classList.toggle('on', b.dataset.nav === name || (b.dataset.nav === 'inici' && name === 'taula')));
  }
  addEventListener('hashchange', render);
  M.start = render;

  M.updateTop = function () {
    const p = M.me();
    const who = M.$('#who'); const st = M.$('#topStars');
    if (!who) return;
    if (p) { who.innerHTML = ''; who.append(M.h('span', { class: 'who-av' }, p.avatar), M.h('span', { class: 'who-name' }, p.name)); st.textContent = p.stars; }
  };

  /* Capçalera reutilitzable per a cada pantalla */
  M.pageHead = function (title, { back = 'inici', sub, emoji, color } = {}) {
    return M.h('div', { class: 'page-head', style: color ? { '--c': color } : null },
      back ? M.h('button', { class: 'back', type: 'button', 'aria-label': 'Enrere', onclick: () => M.go(back) }, '←') : null,
      M.h('div', { class: 'ph-txt' },
        M.h('h1', null, emoji ? M.h('span', { class: 'ph-emoji', 'aria-hidden': 'true' }, emoji) : null, title),
        sub ? M.h('p', null, sub) : null));
  };
})(window.M);
