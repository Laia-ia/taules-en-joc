/* Taules en joc · panell de pares (PIN), progrés, perfils i còpia entre aparells */
'use strict';
(function (M) {
  const { h } = M;
  let unlocked = false;
  const MODES = { repas: 'Repàs intel·ligent', taula: 'Pràctica', memoria: 'Memòria', uneix: 'Uneix les parelles', grups: 'Fes grups', forats: 'Taula amb forats', barreja: 'Forats barrejats', errors: "Caça l'error", problemes: 'Problemes' };

  /* ---------- Codi d'exportació (comprimit si el navegador ho permet) ---------- */
  const toB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const fromB64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  M.encodeProfiles = async function (profiles) {
    const json = JSON.stringify({ app: 'taules-en-joc', v: 1, at: Date.now(), profiles });
    const bytes = new TextEncoder().encode(json);
    if ('CompressionStream' in window) {
      try {
        const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
        return 'TJ2-' + toB64(new Uint8Array(await new Response(stream).arrayBuffer()));
      } catch (e) { /* tornem al format simple */ }
    }
    return 'TJ1-' + toB64(bytes);
  };
  M.decodeProfiles = async function (code) {
    code = String(code).replace(/\s+/g, '');
    let bytes;
    if (code.startsWith('TJ2-')) {
      if (!('DecompressionStream' in window)) throw new Error('Aquest navegador no pot llegir el codi comprimit.');
      const stream = new Blob([fromB64(code.slice(4))]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    } else if (code.startsWith('TJ1-')) bytes = fromB64(code.slice(4));
    else if (code.startsWith('{')) bytes = new TextEncoder().encode(code);
    else throw new Error('Aquest codi no és de Taules en joc.');
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || data.app !== 'taules-en-joc' || !Array.isArray(data.profiles)) throw new Error('El codi no té dades vàlides.');
    return data.profiles;
  };
  /* Combina dos progressos del mateix infant (p. ex. mòbil i tauleta): es queda amb el més recent de cada operació.
     Si en un dels dos s'ha esborrat el progrés (resetAt), només compta el que s'ha fet després d'esborrar-lo. */
  const PROGRES = ['facts', 'stars', 'stickers', 'days', 'sessions', 'tools', 'studied'];
  function sinceReset(p, t) {
    const facts = {}, studied = {}, tools = {};
    for (const [k, f] of Object.entries(p.facts || {})) if ((f.last || 0) > t) facts[k] = f;
    for (const [k, d] of Object.entries(p.studied || {})) if (d > t) studied[k] = d;
    for (const [k, d] of Object.entries(p.tools || {})) if (d > t) tools[k] = d;
    return { facts, studied, tools, stars: 0, stickers: [], days: {}, sessions: (p.sessions || []).filter(x => x.d > t) };
  }
  function mergeProgress(cur, inc) {
    for (const [k, f] of Object.entries(inc.facts || {})) {
      const c = cur.facts[k];
      if (!c) cur.facts[k] = f;
      else {
        const newer = (f.last || 0) > (c.last || 0) ? f : c;
        cur.facts[k] = Object.assign({}, newer, { ok: Math.max(c.ok, f.ok), ko: Math.max(c.ko, f.ko) });
      }
    }
    cur.stars = Math.max(cur.stars || 0, inc.stars || 0);
    cur.stickers = [...new Set([...(cur.stickers || []), ...(inc.stickers || [])])];
    for (const [d, s] of Object.entries(inc.days || {})) cur.days[d] = Math.max(cur.days[d] || 0, s);
    const seen = new Set(cur.sessions.map(s => s.d + s.mode));
    (inc.sessions || []).forEach(s => { if (!seen.has(s.d + s.mode)) cur.sessions.push(s); });
    cur.sessions.sort((a, b) => a.d - b.d);
    if (cur.sessions.length > 150) cur.sessions.splice(0, cur.sessions.length - 150);
    Object.assign(cur.tools, inc.tools || {});
    cur.studied = Object.assign({}, inc.studied || {}, cur.studied || {});
  }
  M.mergeProfile = function (cur, inc) {
    const cr = cur.resetAt || 0, ir = inc.resetAt || 0;
    if (ir > cr) {
      // l'altre aparell va esborrar el progrés més tard: ens quedem el seu i hi afegim només el que s'ha fet aquí després
      const mine = sinceReset(cur, ir);
      PROGRES.forEach(k => { cur[k] = JSON.parse(JSON.stringify(inc[k])); });
      cur.resetAt = ir;
      mergeProgress(cur, mine);
    } else if (ir < cr) mergeProgress(cur, sinceReset(inc, cr));
    else mergeProgress(cur, inc);
    if ((inc.nameAt || 0) > (cur.nameAt || 0)) { cur.name = inc.name; cur.avatar = inc.avatar; cur.nameAt = inc.nameAt; }
  };
  const mergeProfile = M.mergeProfile;
  M.sanitizeProfile = sanitize;
  function sanitize(p) {
    const base = M.newProfile(p.name, p.avatar);
    return Object.assign(base, {
      id: typeof p.id === 'string' ? p.id : base.id, created: p.created || Date.now(),
      facts: p.facts && typeof p.facts === 'object' ? p.facts : {}, stars: +p.stars || 0,
      stickers: Array.isArray(p.stickers) ? p.stickers : [], days: p.days || {}, sessions: Array.isArray(p.sessions) ? p.sessions : [],
      studied: p.studied && typeof p.studied === 'object' ? p.studied : {}, tools: p.tools || {}, lastTables: Array.isArray(p.lastTables) ? p.lastTables : [],
      resetAt: +p.resetAt || 0, nameAt: +p.nameAt || 0
    });
  }
  M.importProfiles = function (list) {
    const msgs = [];
    list.forEach(raw => {
      const p = sanitize(raw);
      if (M.state.deleted && M.state.deleted[p.id]) p.id = M.newProfile('x').id; // s'havia eliminat: torna com a perfil nou
      const cur = M.state.profiles.find(x => x.id === p.id);
      if (cur) { mergeProfile(cur, p); msgs.push(`${cur.name}: progrés combinat`); }
      else { M.state.profiles.push(p); msgs.push(`${p.name}: afegit`); }
    });
    if (!M.state.active && M.state.profiles.length) M.state.active = M.state.profiles[0].id;
    M.save();
    return msgs;
  };

  /* ---------- Entrada de PIN ---------- */
  function pinPad(title, sub, onDone) {
    let val = '';
    const dots = h('div', { class: 'pin-dots' }, [0, 1, 2, 3].map(() => h('i')));
    const paint = () => M.$$('i', dots).forEach((d, i) => d.classList.toggle('on', i < val.length));
    const press = k => {
      if (k === 'del') val = val.slice(0, -1);
      else if (val.length < 4) val += k;
      paint();
      if (val.length === 4) { const v = val; setTimeout(() => { val = ''; paint(); onDone(v, dots); }, 150); }
    };
    const pad = h('div', { class: 'keypad pin' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map(k => k === '' ? h('span') :
      h('button', { class: 'kp-key' + (k === 'del' ? ' kp-del' : ''), type: 'button', 'aria-label': k === 'del' ? 'Esborra' : k, onclick: () => press(k) }, k === 'del' ? '⌫' : k)));
    const onKey = e => {
      if (!pad.isConnected) { removeEventListener('keydown', onKey); return; } // el PIN ja no és a la pantalla
      if (document.querySelector('dialog[open]')) return; // hi ha una finestra oberta
      const t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return; // s'escriu en un camp
      if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('del');
    };
    addEventListener('keydown', onKey); M.onLeave(() => removeEventListener('keydown', onKey));
    pad.cleanup = () => removeEventListener('keydown', onKey);
    return h('div', { class: 'card pin-card center' }, h('h2', null, title), sub ? h('p', { class: 'muted' }, sub) : null, dots, pad);
  }

  M.routes.pares = function (main) {
    M.onLeave(() => { unlocked = false; });
    main.append(M.pageHead('Zona de pares', { back: M.me() ? 'inici' : 'perfils', emoji: '👪', sub: 'Progrés, perfils i còpia de seguretat.' }));
    const area = h('div');
    main.append(area);
    if (unlocked) return dashboard(area);
    if (!M.state.pin) {
      let first = null;
      const step1 = () => { area.innerHTML = ''; area.append(pinPad('Crea un PIN de pares', 'Quatre xifres que els infants no sàpiguen.', v => { first = v; step2(); })); };
      const step2 = () => { area.innerHTML = ''; area.append(pinPad('Repeteix el PIN', null, (v, dots) => {
        if (v === first) { M.state.pin = v; M.save(); unlocked = true; M.toast('PIN desat'); area.innerHTML = ''; dashboard(area); }
        else { M.shake(dots); M.toast('No coincideix. Torna-hi.'); setTimeout(step1, 700); }
      })); };
      step1();
    } else {
      area.append(pinPad('Escriu el PIN', null, (v, dots) => {
        if (v === M.state.pin) { unlocked = true; area.innerHTML = ''; dashboard(area); }
        else { M.shake(dots); M.toast('PIN incorrecte'); }
      }), h('button', { class: 'linkish center-block', type: 'button', onclick: forgot }, 'He oblidat el PIN'));
    }
    async function forgot() {
      const a = M.rand(13, 39), b = M.rand(12, 29);
      const inp = h('input', { type: 'number', inputmode: 'numeric', class: 'input', 'aria-label': 'Resultat' });
      const r = await M.modal(h('div', null, h('h2', null, 'Comprovació per a adults'), h('p', null, `Quant fa ${a} × ${b}?`), inp, h('p', { class: 'muted small' }, 'Si l’encertes, podràs crear un PIN nou.')),
        { buttons: [{ label: 'Cancel·la', value: false }, { label: 'Comprova', value: true, primary: true }] });
      if (r && +inp.value === a * b) { M.state.pin = null; M.save(); M.toast('Crea un PIN nou'); M.go('pares?' + Date.now()); }
      else if (r) M.toast('No és correcte');
    }
  };

  /* ---------- Tauler ---------- */
  function dashboard(area) {
    let pid = (M.me() || M.state.profiles[0] || {}).id;
    const content = h('div');
    const chooser = h('div', { class: 'chips' });
    const mng = management();
    area.append(M.nuvol && M.nuvol.available ? M.nuvol.card() : null, chooser, content, mng, backup(), security());
    function paintChooser() {
      chooser.innerHTML = '';
      M.state.profiles.forEach(p => chooser.append(h('button', { class: 'chip' + (p.id === pid ? ' on' : ''), type: 'button', onclick: () => { pid = p.id; paintChooser(); paint(); } }, p.avatar + ' ' + p.name)));
    }
    function paint() {
      content.innerHTML = '';
      const p = M.state.profiles.find(x => x.id === pid);
      if (!p) { content.append(h('div', { class: 'card' }, h('p', null, 'Encara no hi ha cap perfil. Crea’n un a sota.'))); return; }
      content.append(stats(p));
    }
    paintChooser(); paint();
    area.refresh = () => { if (!M.state.profiles.find(x => x.id === pid)) pid = (M.state.profiles[0] || {}).id; paintChooser(); paint(); mng.repaint(); };
    M._dash = area;
  }
  const fmtMin = s => { const m = Math.round(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; };

  function stats(p) {
    const wrap = h('div');
    const now = Date.now();
    const days = [];
    for (let i = 13; i >= 0; i--) { const d = new Date(now - i * 86400000); days.push({ k: M.dayKey(d), lbl: ['dg', 'dl', 'dt', 'dc', 'dj', 'dv', 'ds'][d.getDay()], s: p.days[M.dayKey(d)] || 0 }); }
    const week = days.slice(7).reduce((s, d) => s + d.s, 0);
    const total = Object.values(p.days).reduce((s, x) => s + x, 0);
    const recent = p.sessions.filter(s => now - s.d < 30 * 86400000);
    const ok = recent.reduce((s, x) => s + (x.ok || 0), 0), ko = recent.reduce((s, x) => s + (x.ko || 0), 0);
    const facts = Object.values(p.facts);
    const mastered = facts.filter(f => f.b >= 4).length;
    wrap.append(h('div', { class: 'kpis' },
      kpi('⏱', fmtMin(week), 'aquesta setmana'), kpi('📅', fmtMin(total), 'en total'),
      kpi('🎯', ok + ko ? Math.round(100 * ok / (ok + ko)) + '%' : '—', 'encerts (30 dies)'), kpi('✅', mastered + '/66', 'operacions dominades')));
    // barres de temps
    const maxS = Math.max(300, ...days.map(d => d.s));
    wrap.append(h('div', { class: 'card' }, h('h3', null, 'Minuts de pràctica (14 dies)'),
      h('div', { class: 'bars' }, days.map(d => h('div', { class: 'bar', title: d.k + ': ' + fmtMin(d.s) },
        h('i', { style: { height: Math.max(2, 100 * d.s / maxS) + '%' } }), h('small', null, d.lbl))))));
    // mapa de calor
    const heat = h('div', { class: 'heat' });
    heat.append(h('span', { class: 'hh' }, '×'));
    M.TAULES.forEach(c => heat.append(h('span', { class: 'hh' }, String(c))));
    M.TAULES.forEach(r => {
      heat.append(h('span', { class: 'hh' }, String(r)));
      M.TAULES.forEach(c => {
        const f = M.fact(p, r, c);
        const lvl = M.level(f);
        heat.append(h('span', { class: 'hc ' + lvl, title: `${r}×${c}: ${f.ok} encerts, ${f.ko} errors` }));
      });
    });
    wrap.append(h('div', { class: 'card' }, h('h3', null, 'Mapa de les operacions'),
      h('p', { class: 'muted small' }, 'Cada casella és una operació. 3 × 7 i 7 × 3 compten com la mateixa.'), heat,
      h('div', { class: 'legend' }, h('span', { class: 'lg new' }, 'No feta'), h('span', { class: 'lg low' }, 'Costa'), h('span', { class: 'lg mid' }, 'En camí'), h('span', { class: 'lg good' }, 'Dominada'))));
    // taules
    const st = M.studiedTables(p);
    wrap.append(h('div', { class: 'card' }, h('h3', null, 'Domini per taula'),
      h('p', { class: 'muted small' }, 'Taules estudiades a «Les taules»: ' + (st.length ? st.join(', ') : 'encara cap') + '. Són les que fa servir «Forats barrejats» per defecte.'),
      h('div', { class: 'tbars' }, M.TAULES.map(n => { const m = M.tableMastery(n, p); return h('div', { class: 'tbar' }, h('b', { style: { color: M.color(n) } }, String(n)), h('div', { class: 'tbar-track' }, h('i', { style: { width: Math.round(m * 100) + '%', background: M.color(n) } })), h('small', null, Math.round(m * 100) + '%')); }))));
    // operacions que costen
    const hard = Object.entries(p.facts).filter(([, f]) => f.ko > 0).sort((a, b) => (b[1].ko - b[1].b) - (a[1].ko - a[1].b)).slice(0, 8);
    wrap.append(h('div', { class: 'card' }, h('h3', null, 'Operacions que costen'),
      hard.length ? h('div', { class: 'hard' }, hard.map(([k, f]) => { const [a, b] = k.split('x').map(Number); return h('div', { class: 'hard-row' }, h('b', null, `${a} × ${b} = ${a * b}`), h('small', null, `${f.ko} ${M.plural(f.ko, 'error', 'errors')} · ${f.ok} ${M.plural(f.ok, 'encert', 'encerts')}`), h('small', { class: 'muted' }, M.hint(a, b).title)); }))
        : h('p', { class: 'muted' }, 'Encara no hi ha errors registrats.'),
      hard.length ? h('p', { class: 'muted small' }, 'El repàs intel·ligent ja les pregunta més sovint. A la tercera columna hi ha el truc que l’app li proposa.') : null));
    // activitat
    const last = [...p.sessions].reverse().slice(0, 8);
    wrap.append(h('div', { class: 'card' }, h('h3', null, 'Darreres activitats'),
      last.length ? h('ul', { class: 'act' }, last.map(s => h('li', null, h('span', null, new Date(s.d).toLocaleDateString('ca-ES', { day: 'numeric', month: 'short' }) + ' · ' + (MODES[s.mode] || s.mode) + (s.t != null ? ' ' + s.t : '')), h('small', null, `${s.ok} ✓ · ${s.ko} ✗`))))
        : h('p', { class: 'muted' }, 'Encara no ha fet cap activitat.'),
      h('p', { class: 'muted small' }, 'Eines explorades: ' + (Object.keys(p.tools).filter(k => M.EINES.some(e => e.id === k)).map(k => M.EINES.find(e => e.id === k).t).join(', ') || 'cap'))));
    return wrap;
  }
  const kpi = (e, v, l) => h('div', { class: 'kpi card' }, h('span', null, e), h('b', null, v), h('small', null, l));

  /* ---------- Gestió de perfils ---------- */
  function management() {
    const box = h('div', { class: 'card' }, h('h3', null, 'Perfils'));
    const list = h('div', { class: 'plist' });
    function paint() {
      list.innerHTML = '';
      M.state.profiles.forEach(p => list.append(h('div', { class: 'prow' },
        h('span', { class: 'prow-av' }, p.avatar), h('b', null, p.name),
        h('div', { class: 'prow-btns' },
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: async () => { const r = await M.editProfile(p); if (r) { M.save(); paint(); M._dash.refresh(); M.updateTop(); } } }, '✏️'),
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', 'aria-label': 'Reinicia el progrés', onclick: async () => {
            if (await M.confirm(`Vols esborrar tot el progrés de ${p.name}? Es mantindrà el perfil.`, 'Esborra el progrés', 'Cancel·la', true)) {
              Object.assign(p, { facts: {}, stars: 0, stickers: [], days: {}, sessions: [], tools: {}, studied: {}, resetAt: Date.now() }); M.save(); M._dash.refresh(); M.updateTop();
            } } }, '↺'),
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', 'aria-label': 'Elimina', onclick: async () => {
            if (await M.confirm(`Vols eliminar ${p.name} i tot el seu progrés? No es pot desfer.`, 'Elimina', 'Cancel·la', true)) {
              M.state.profiles = M.state.profiles.filter(x => x !== p);
              (M.state.deleted || (M.state.deleted = {}))[p.id] = Date.now(); // perquè no torni a aparèixer des del núvol
              if (M.state.active === p.id) M.state.active = (M.state.profiles[0] || {}).id || null;
              M.save(); paint(); M._dash.refresh(); M.updateTop();
            } } }, '🗑')))));
    }
    paint();
    box.repaint = paint;
    box.append(list, h('button', { class: 'btn btn-soft', type: 'button', onclick: async () => {
      const p = M.newProfile('', null);
      if (await M.editProfile(p, true)) { M.state.profiles.push(p); if (!M.state.active) M.state.active = p.id; M.save(); paint(); M._dash.refresh(); }
    } }, '＋ Afegeix un infant'));
    return box;
  }

  /* ---------- Còpia de seguretat i pas entre aparells ---------- */
  function backup() {
    const box = h('div', { class: 'card' }, h('h3', null, '📲 Passar el progrés a un altre aparell'),
      h('p', { class: 'muted small' }, (M.state.cloud ? 'Amb el compte de família no cal: el progrés ja es comparteix sol. Aquest codi serveix com a còpia de seguretat. ' : 'Sense compte de família, les dades només es guarden en aquest navegador. ') + 'Per continuar en un altre aparell, copia el codi i enganxa’l allà, a la zona de pares. Si l’infant ja existeix a l’altre aparell, els progressos es combinen.'));
    const out = h('textarea', { class: 'input code', readonly: true, rows: 4, 'aria-label': 'Codi exportat', placeholder: 'Aquí sortirà el codi…' });
    const sel = h('select', { class: 'input', 'aria-label': 'Què vols exportar' }, h('option', { value: '*' }, 'Tots els infants'), M.state.profiles.map(p => h('option', { value: p.id }, p.name)));
    const make = async () => {
      const list = sel.value === '*' ? M.state.profiles : M.state.profiles.filter(p => p.id === sel.value);
      out.value = await M.encodeProfiles(list);
      return out.value;
    };
    const copy = h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: async () => {
      const code = await make();
      try { await navigator.clipboard.writeText(code); M.toast('Codi copiat!'); } catch (e) { out.select(); M.toast('Selecciona i copia el codi'); }
    } }, '📋 Genera i copia el codi');
    const dl = h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: async () => {
      const code = await make();
      const a = h('a', { href: URL.createObjectURL(new Blob([code], { type: 'text/plain' })), download: `taules-en-joc-${M.dayKey()}.txt` });
      document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    } }, '💾 Descarrega’l en un fitxer');
    const inp = h('textarea', { class: 'input code', rows: 3, placeholder: 'Enganxa aquí el codi (comença per TJ…)', 'aria-label': 'Codi per importar' });
    const file = h('input', { type: 'file', accept: '.txt,.json,text/plain', class: 'visually-hidden', id: 'impFile' });
    file.onchange = async () => { if (file.files[0]) { inp.value = await file.files[0].text(); doImport(); } };
    async function doImport() {
      try {
        const list = await M.decodeProfiles(inp.value);
        const msgs = M.importProfiles(list);
        inp.value = '';
        M.modal(h('div', null, h('h2', null, 'Importació feta ✔'), h('ul', null, msgs.map(m => h('li', null, m)))));
        M._dash.refresh(); M.updateTop();
      } catch (e) { M.modal(h('div', null, h('h2', null, 'No s’ha pogut importar'), h('p', null, e.message || 'El codi no és correcte.'))); }
    }
    box.append(h('div', { class: 'stack' }, sel, h('div', { class: 'row-btns' }, copy, dl), out),
      h('hr'),
      h('h4', null, 'Importar en aquest aparell'),
      h('div', { class: 'stack' }, inp, h('div', { class: 'row-btns' },
        h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: doImport }, '⬇️ Importa el codi'),
        h('label', { class: 'btn btn-ghost btn-sm', for: 'impFile' }, '📂 Des d’un fitxer'), file)));
    return box;
  }

  function security() {
    return h('div', { class: 'card' }, h('h3', null, '🔒 Seguretat'),
      h('div', { class: 'row-btns' },
        h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { M.state.pin = null; M.save(); M.go('pares?' + Date.now()); } }, 'Canvia el PIN'),
        h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => { unlocked = false; M.go(M.me() ? 'inici' : 'perfils'); } }, 'Surt i bloqueja')),
      versio());
  }

  function versio() {
    const v = window.VERSIO;
    if (!v) return null;
    const [a, m, d] = v.data.split('-').map(Number);
    const mesos = ['de gener', 'de febrer', 'de març', 'd’abril', 'de maig', 'de juny', 'de juliol', 'd’agost', 'de setembre', 'd’octubre', 'de novembre', 'de desembre'];
    return h('p', { class: 'muted small center', style: { marginTop: '14px' } }, `Taules en joc · versió ${v.numero} · ${d} ${mesos[m - 1]} de ${a}`);
  }
})(window.M);
