/* Taules en joc · caixa d'eines: maneres diferents de multiplicar */
'use strict';
(function (M) {
  const { h } = M;
  const S = M.svg;

  M.EINES = [
    { id: 'japones', e: '🎋', t: 'Mètode japonès', d: 'Multiplica dibuixant línies i comptant creuaments.', c: '#e64a4a' },
    { id: 'dits', e: '🖐️', t: 'Multiplica amb els dits', d: 'Del 6 al 10, només amb les mans.', c: '#f08a24' },
    { id: 'dits9', e: '✋', t: 'Els dits del 9', d: 'Plega un dit i llegeix el resultat.', c: '#16a5a0' },
    { id: 'egipcia', e: '🏺', t: 'Multiplicació egípcia', d: 'Només cal doblar i sumar, com fa 4.000 anys.', c: '#e2ab00' },
    { id: 'trenca', e: '✂️', t: 'Trenca la matriu', d: 'Parteix una multiplicació difícil en dues de fàcils.', c: '#7b68ee' },
    { id: 'pitagores', e: '🟦', t: 'Taula de Pitàgores', d: 'Totes les taules en un quadre, i el seu mirall.', c: '#3d9be9' },
    { id: 'cent', e: '💯', t: 'Taulell del 100', d: 'Pinta els múltiples i descobreix dibuixos.', c: '#2fb67c' },
    { id: 'cercle', e: '⭐', t: 'El cercle de les xifres', d: 'Cada taula dibuixa una estrella diferent.', c: '#ec5f9e' }
  ];

  M.routes.eines = function (main) {
    const p = M.me();
    main.append(M.pageHead("Caixa d'eines", { back: null, sub: 'Maneres diferents (i sorprenents) de multiplicar. Prova-les totes!', emoji: '🧰' }));
    main.append(h('div', { class: 'cards-list' }, M.EINES.map(t => h('a', { class: 'big-card', href: '#/eina/' + t.id, style: { '--c': t.c } },
      h('span', { class: 'bc-emoji' }, t.e), h('span', { class: 'bc-txt' }, h('b', null, t.t), h('small', null, t.d)),
      h('span', { class: 'bc-go' }, p && p.tools[t.id] ? '✓' : '›')))));
  };
  M.routes.eina = function (main, parts) {
    const t = M.EINES.find(x => x.id === parts[0]);
    if (!t) return M.go('eines');
    main.append(M.pageHead(t.t, { back: 'eines', sub: t.d, emoji: t.e, color: t.c }));
    TOOLS[t.id](main);
    M.markTool(t.id);
  };

  const how = (...ps) => h('details', { class: 'card how' }, h('summary', null, '📖 Com funciona?'), ps.map(p => h('p', null, p)));

  const TOOLS = {
    /* ---------- Mètode japonès (de les línies) ---------- */
    japones(main) {
      let A = { t: 1, u: 2 }, B = { t: 1, u: 3 };
      const stage = h('div', { class: 'card center' });
      const res = h('div', { class: 'jp-res' });
      const presets = [[0, 3, 0, 4], [0, 6, 0, 7], [1, 2, 0, 3], [1, 3, 1, 2], [2, 1, 1, 3], [2, 3, 1, 4]];
      const presetRow = h('div', { class: 'chips' }, presets.map(([a, b, c, d]) => h('button', { class: 'chip', type: 'button', onclick: () => { A = { t: a, u: b }; B = { t: c, u: d }; syncSteppers(); draw(); } }, `${a * 10 + b} × ${c * 10 + d}`)));
      const sAt = M.stepper('Desenes', A.t, 0, 3, v => { A.t = v; draw(); }, { color: '#3d9be9' });
      const sAu = M.stepper('Unitats', A.u, 1, 9, v => { A.u = v; draw(); }, { color: '#3d9be9' });
      const sBt = M.stepper('Desenes', B.t, 0, 3, v => { B.t = v; draw(); }, { color: '#ec5f9e' });
      const sBu = M.stepper('Unitats', B.u, 1, 9, v => { B.u = v; draw(); }, { color: '#ec5f9e' });
      function syncSteppers() { sAt.setValue(A.t); sAu.setValue(A.u); sBt.setValue(B.t); sBu.setValue(B.u); }
      const C = 212;
      const rot = (x, y) => { const dx = x - 150, dy = y - 150; return [C + 0.7071 * (dx + dy), C + 0.7071 * (dy - dx)]; };
      function positions(t, u) {
        const sp = Math.min(26, 200 / Math.max(1, t + u - 1 + (t ? 2 : 0))), gap = sp * 2.6;
        const tot = (t ? (t - 1) * sp + gap : 0) + (u - 1) * sp;
        let p = 150 - tot / 2;
        const out = [];
        for (let i = 0; i < t; i++) { out.push({ p, g: 't' }); p += sp; }
        if (t) p += gap - sp;
        for (let i = 0; i < u; i++) { out.push({ p, g: 'u' }); p += sp; }
        return out;
      }
      const ZC = { 2: '#7b68ee', 1: '#ff8a3d', 0: '#2fb67c' };
      const ZN = { 2: 'centenes', 1: 'desenes', 0: 'unitats' };
      function draw() {
        const a = A.t * 10 + A.u, b = B.t * 10 + B.u;
        stage.innerHTML = ''; res.innerHTML = '';
        const LA = positions(A.t, A.u), LB = positions(B.t, B.u);
        const ext = (L) => [L[0].p - 34, L[L.length - 1].p + 34];
        const [bx0, bx1] = ext(LB), [ay0, ay1] = ext(LA);
        const corners = [rot(bx0, ay0), rot(bx1, ay0), rot(bx0, ay1), rot(bx1, ay1)];
        const minX = Math.min(...corners.map(c => c[0])) - 14, maxX = Math.max(...corners.map(c => c[0])) + 14;
        const minY = Math.min(...corners.map(c => c[1])) - 14, maxY = Math.max(...corners.map(c => c[1])) + 14;
        const labelY = maxY + 30;
        const svg = S('svg', { viewBox: `${minX} ${minY} ${maxX - minX} ${labelY + 12 - minY}`, class: 'jp', role: 'img', 'aria-label': `Línies per a ${a} per ${b}` });
        LA.forEach(l => { const [x1, y1] = rot(bx0, l.p), [x2, y2] = rot(bx1, l.p); svg.append(S('line', { x1, y1, x2, y2, stroke: '#3d9be9', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: l.g === 't' ? 1 : 0.75 })); });
        LB.forEach(l => { const [x1, y1] = rot(l.p, ay0), [x2, y2] = rot(l.p, ay1); svg.append(S('line', { x1, y1, x2, y2, stroke: '#ec5f9e', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: l.g === 't' ? 1 : 0.75 })); });
        const zones = { 0: [], 1: [], 2: [] };
        const dots = S('g');
        LA.forEach(la => LB.forEach(lb => {
          const z = (la.g === 't') + (lb.g === 't');
          const [x, y] = rot(lb.p, la.p);
          const d = S('circle', { cx: x, cy: y, r: 6, fill: ZC[z], class: 'jp-dot', opacity: 0 });
          zones[z].push(d); dots.append(d);
        }));
        svg.append(dots);
        const labels = S('g'); svg.append(labels);
        stage.append(
          h('p', { class: 'big-eq small' }, h('span', { style: { color: '#3d9be9' } }, String(a)), ' × ', h('span', { style: { color: '#ec5f9e' } }, String(b))),
          svg);
        const btn = h('button', { class: 'btn btn-primary', type: 'button' }, '✨ Compta els creuaments');
        stage.append(btn);
        btn.onclick = async () => {
          btn.disabled = true;
          const counts = {};
          for (const z of [2, 1, 0]) {
            if (!zones[z].length) continue;
            for (const d of zones[z]) { d.setAttribute('opacity', 1); d.classList.add('pop'); await M.sleep(zones[z].length > 30 ? 12 : 45); }
            counts[z] = zones[z].length;
            const cx = zones[z].reduce((s, d) => s + +d.getAttribute('cx'), 0) / zones[z].length;
            labels.append(S('text', { x: cx, y: labelY, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 900, fill: ZC[z] }, String(counts[z])));
          }
          // resultat amb portant
          const places = [counts[2] || 0, counts[1] || 0, counts[0] || 0];
          const lines = [];
          lines.push(h('div', { class: 'jp-cols' }, [2, 1, 0].filter(z => zones[z].length || z === 0).map(z => h('div', { class: 'jp-col', style: { '--c': ZC[z] } }, h('b', null, String(counts[z] || 0)), h('small', null, ZN[z])))));
          let u = places[2], d = places[1], c = places[0];
          if (u >= 10) { lines.push(h('p', null, `Les unitats fan ${u}: em quedo ${u % 10} i en porto ${Math.floor(u / 10)} a les desenes.`)); d += Math.floor(u / 10); u %= 10; }
          if (d >= 10) { lines.push(h('p', null, `Les desenes fan ${d}: em quedo ${d % 10} i en porto ${Math.floor(d / 10)} a les centenes.`)); c += Math.floor(d / 10); d %= 10; }
          lines.push(h('p', { class: 'big-eq pop' }, `${a} × ${b} = ${a * b}`));
          res.append(...lines);
          if (a * b === c * 100 + d * 10 + u) M.confetti(25);
        };
      }
      main.append(
        how('Al Japó (i en molts vídeos d’internet!) es multiplica dibuixant línies.',
          'El primer nombre són línies blaves, en una direcció. El segon, línies roses, en l’altra. Si el nombre té desenes, es fa un grup de línies per a les desenes i un altre, separat, per a les unitats.',
          'Després es compten els punts on es creuen: els de l’esquerra són centenes, els del mig desenes i els de la dreta unitats.',
          'Amb nombres d’una xifra, és el mateix que una matriu: 3 × 4 són 12 creuaments!'),
        h('div', { class: 'card' }, h('p', { class: 'small muted' }, 'Tria una operació o fes-te-la tu:'), presetRow,
          h('div', { class: 'two-st' }, h('div', null, h('p', { class: 'st-title', style: { color: '#3d9be9' } }, 'Línies blaves'), sAt, sAu), h('div', null, h('p', { class: 'st-title', style: { color: '#ec5f9e' } }, 'Línies roses'), sBt, sBu))),
        stage, res);
      draw();
    },

    /* ---------- Multiplicar amb els dits (6–10) ---------- */
    dits(main) {
      let a = 7, b = 8;
      const out = h('div', { class: 'dits-out' });
      const handsEl = h('div', { class: 'hands610' });
      function hand(side) {
        const col = h('div', { class: 'hand610' });
        for (let v = 10; v >= 6; v--) col.append(h('button', { class: 'f610', type: 'button', 'data-v': v, onclick: () => { if (side === 'L') a = v; else b = v; paint(); } }, String(v)));
        col.append(h('small', { class: 'muted' }, side === 'L' ? 'Mà esquerra' : 'Mà dreta'));
        return col;
      }
      const L = hand('L'), R = hand('R');
      handsEl.append(L, R);
      function paint() {
        [[L, a], [R, b]].forEach(([col, val]) => M.$$('.f610', col).forEach(f => {
          const v = +f.dataset.v;
          f.classList.toggle('low', v <= val); f.classList.toggle('high', v > val); f.classList.toggle('sel', v === val);
        }));
        const la = a - 5, lb = b - 5, ha = 10 - a, hb = 10 - b;
        out.innerHTML = '';
        out.append(
          h('p', { class: 'big-eq small' }, `${a} × ${b}`),
          h('p', null, h('span', { class: 'tag', style: { background: '#ff8a3d' } }, `Dits de baix: ${la} + ${lb} = ${la + lb}`), ' → són desenes → ', h('b', null, String((la + lb) * 10))),
          h('p', null, h('span', { class: 'tag', style: { background: '#3d9be9' } }, `Dits de dalt: ${ha} × ${hb} = ${ha * hb}`), ' → són unitats'),
          h('p', { class: 'big-eq' }, `${(la + lb) * 10} + ${ha * hb} = ${a * b}`));
      }
      main.append(
        how('Numera els dits de cada mà de baix a dalt: el polze és el 10, després 9, 8, 7 i el dit petit és el 6.',
          'Toca a cada mà el número que vols multiplicar. El dit triat i tots els de sota són “dits de baix”.',
          'Compta els dits de baix de les dues mans: són les desenes. Multiplica els dits de dalt d’una mà pels de l’altra: són les unitats. Suma-ho tot!',
          'Funciona per a qualsevol parella del 6 al 10. Prova el 6 × 6: dona 20 + 16 = 36.'),
        h('div', { class: 'card' }, h('p', { class: 'center muted small' }, 'Toca un dit a cada mà'), handsEl, out));
      paint();
    },

    /* ---------- Dits del 9 ---------- */
    dits9(main) {
      main.append(
        how('Obre les dues mans davant teu. Numera els dits de l’1 al 10, d’esquerra a dreta.',
          'Per fer 9 × 4, plega el dit número 4. A l’esquerra del dit plegat queden 3 dits (les desenes) i a la dreta 6 dits (les unitats): 36!'),
        h('div', { class: 'card' }, M.vis.hands9()));
    },

    /* ---------- Multiplicació egípcia ---------- */
    egipcia(main) {
      let a = 13, b = 7;
      const area = h('div', { class: 'card' });
      const sa = M.stepper('Quantes vegades?', a, 1, 20, v => { a = v; draw(); }, { color: '#e2ab00' });
      const sb = M.stepper('Quin nombre?', b, 1, 10, v => { b = v; draw(); }, { color: '#e2ab00' });
      function draw() {
        area.innerHTML = '';
        const rows = [];
        for (let x = 1; x <= a; x *= 2) rows.push(x);
        const sel = new Set();
        const status = h('div', { class: 'eg-status' });
        const table = h('div', { class: 'eg' });
        rows.forEach(x => {
          const r = h('button', { class: 'eg-row', type: 'button', onclick: () => { sel.has(x) ? sel.delete(x) : sel.add(x); r.classList.toggle('on'); upd(); } },
            h('span', { class: 'eg-l' }, String(x)), h('span', { class: 'eg-r' }, String(x * b)));
          table.append(r);
        });
        function upd() {
          const sl = [...sel].reduce((s, x) => s + x, 0);
          const sr = [...sel].reduce((s, x) => s + x * b, 0);
          status.innerHTML = '';
          if (sl === a) {
            status.append(h('p', null, `${[...sel].sort((x, y) => x - y).join(' + ')} = ${a} ✔`), h('p', { class: 'big-eq pop' }, `${a} × ${b} = ${[...sel].sort((x, y) => x - y).map(x => x * b).join(' + ')} = ${sr}`));
            M.confetti(25);
          } else if (sl > a) status.append(h('p', { class: 'bad-txt' }, `Has triat ${sl}: et passes de ${a}! Treu-ne alguna.`));
          else status.append(h('p', null, `Has triat ${sl || 0}. Et falten ${a - sl} per arribar a ${a}.`));
        }
        const solve = h('button', { class: 'btn btn-soft btn-sm', type: 'button', onclick: () => {
          sel.clear(); let rest = a;
          [...rows].reverse().forEach(x => { if (x <= rest) { sel.add(x); rest -= x; } });
          M.$$('.eg-row', table).forEach((r, i) => r.classList.toggle('on', sel.has(rows[i])));
          upd();
        } }, '🪄 Ajuda’m');
        area.append(h('div', { class: 'eg-head' }, h('span', null, 'Vegades'), h('span', null, `Resultat (× ${b})`)), table,
          h('p', { class: 'muted small' }, `Cada fila és el doble de l’anterior. Toca les files de l’esquerra que sumen ${a}.`), solve, status);
        upd();
      }
      main.append(
        how('Els antics egipcis no es sabien les taules! Només sabien doblar i sumar.',
          'Fan dues columnes: a l’esquerra 1, 2, 4, 8, 16… i a la dreta el nombre, el seu doble, el doble del doble…',
          'Després trien les files de l’esquerra que sumen les vegades que volen. Sumen les de la dreta i ja tenen el resultat.'),
        h('div', { class: 'card two-st' }, sa, sb), area);
      draw();
    },

    /* ---------- Trenca la matriu (propietat distributiva) ---------- */
    trenca(main) {
      let r = 7, c = 6, cut = 5;
      const out = h('div', { class: 'card center' });
      const sr = M.stepper('Files', r, 2, 10, v => { r = v; cut = Math.min(cut, r - 1); scut.setValue(cut); draw(); }, { color: '#7b68ee' });
      const sc = M.stepper('Columnes', c, 1, 10, v => { c = v; draw(); }, { color: '#7b68ee' });
      const scut = M.stepper('Talla després de la fila', cut, 1, 9, v => { cut = Math.min(v, r - 1); scut.setValue(cut); draw(); }, { color: '#ff8a3d' });
      function draw() {
        out.innerHTML = '';
        const r2 = r - cut;
        out.append(
          h('p', { class: 'big-eq small' }, `${r} × ${c} = ?`),
          M.vis.array(r, c, { split: [cut, r2] }),
          h('p', { class: 'steps' },
            h('span', { class: 'tag', style: { background: '#5b5bd6' } }, `${cut} × ${c} = ${cut * c}`), ' + ',
            h('span', { class: 'tag', style: { background: '#ff8a3d' } }, `${r2} × ${c} = ${r2 * c}`), ' = ', h('b', null, String(r * c))),
          h('p', { class: 'big-eq' }, `${r} × ${c} = ${r * c}`),
          h('div', { class: 'row-btns' },
            h('button', { class: 'btn btn-soft btn-sm', type: 'button', onclick: () => { if (r > 5) { cut = 5; scut.setValue(5); draw(); } else M.toast('Per tallar pel 5 calen més de 5 files'); } }, '✂️ Talla pel 5'),
            h('button', { class: 'btn btn-soft btn-sm', type: 'button', onclick: () => { cut = Math.floor(r / 2); scut.setValue(cut); draw(); } }, '✂️ Talla per la meitat')));
      }
      main.append(
        how('Quan una multiplicació és difícil, la podem partir en dues de fàcils.',
          'Per fer 7 × 6, talla les 7 files en 5 i 2: 5 × 6 = 30 i 2 × 6 = 12. Junts fan 42!',
          'Els punts no canvien: només els hem separat en dos trossos. Talla on vulguis i mira com sempre surt el mateix.'),
        h('div', { class: 'card two-st' }, sr, sc), h('div', { class: 'card' }, scut), out);
      draw();
    },

    /* ---------- Taula de Pitàgores ---------- */
    pitagores(main) {
      let hide = false, selR = null, selC = null;
      const info = h('div', { class: 'pg-info card' }, h('p', null, 'Toca una casella per veure-la com un rectangle.'));
      const grid = h('div', { class: 'pg', role: 'grid' });
      const cells = {};
      function build() {
        grid.innerHTML = '';
        grid.append(h('span', { class: 'pg-h corner' }, '×'));
        for (let c = 0; c <= 10; c++) grid.append(h('span', { class: 'pg-h', style: { color: M.color(c) } }, String(c)));
        for (let r = 0; r <= 10; r++) {
          grid.append(h('span', { class: 'pg-h', style: { color: M.color(r) } }, String(r)));
          for (let c = 0; c <= 10; c++) {
            const el = h('button', { class: 'pg-c' + (r === c ? ' diag' : ''), type: 'button', 'aria-label': `${r} per ${c}`, onclick: () => pick(r, c) }, hide ? '' : String(r * c));
            cells[r + '-' + c] = el; grid.append(el);
          }
        }
      }
      function pick(r, c) {
        selR = r; selC = c;
        Object.entries(cells).forEach(([k, el]) => {
          const [rr, cc] = k.split('-').map(Number);
          el.classList.toggle('in', rr >= 1 && cc >= 1 && rr <= r && cc <= c);
          el.classList.toggle('sel', rr === r && cc === c);
          el.classList.toggle('mirror', r !== c && rr === c && cc === r);
          if (hide) el.textContent = (rr === r && cc === c) || (rr === c && cc === r) ? String(rr * cc) : '';
        });
        info.innerHTML = '';
        info.append(h('p', { class: 'big-eq small' }, `${r} × ${c} = ${r * c}`),
          h('p', null, r && c ? `Un rectangle de ${r} ${M.plural(r, 'fila', 'files')} i ${c} ${M.plural(c, 'columna', 'columnes')} té ${r * c} caselles.` : 'Amb un 0, el rectangle no té caselles: 0.'),
          r !== c ? h('p', { class: 'muted small' }, `🪞 La casella del mirall (contorn de punts) és ${c} × ${r}: dona el mateix! La diagonal fa de mirall.`) : h('p', { class: 'muted small' }, `És a la diagonal: ${r} × ${r} és un quadrat perfecte!`));
      }
      const tg = h('button', { class: 'btn btn-soft btn-sm', type: 'button', onclick: () => { hide = !hide; tg.textContent = hide ? '👁 Mostra els resultats' : '🙈 Amaga els resultats'; build(); if (selR != null) pick(selR, selC); } }, '🙈 Amaga els resultats');
      main.append(
        how('Aquest quadre té totes les taules juntes: les files i les columnes són els dos nombres que multipliques.',
          'Cada resultat és com un rectangle de caselles. I la diagonal fa de mirall: a banda i banda hi ha els mateixos resultats.',
          'Amaga els resultats i prova d’endevinar-los abans de tocar!'),
        h('div', { class: 'center' }, tg), h('div', { class: 'pg-scroll' }, grid), info);
      build();
    },

    /* ---------- Taulell del 100 ---------- */
    cent(main) {
      let sel = [3];
      const INS = {
        1: 'Totes les caselles! Tots els nombres són a la taula de l’1.',
        2: 'Fan columnes: tots acaben en 0, 2, 4, 6 o 8. Són els nombres parells.',
        3: 'Fan diagonals que baixen cap a l’esquerra.',
        4: 'Fan un dibuix que es repeteix cada dues files. Tots són també del 2!',
        5: 'Només dues columnes: les que acaben en 5 i en 0.',
        6: 'Són a la taula del 2 i a la del 3 alhora. Marca el 2 i el 3 i mira on coincideixen!',
        7: 'Fan una escala de salts llargs. És la taula més amagada!',
        8: 'Fan diagonals que es repeteixen cada cinc files. Tots són també del 2 i del 4.',
        9: 'Fan una diagonal perfecta: 9, 18, 27, 36… Les desenes pugen i les unitats baixen.',
        10: 'Tots a l’última columna: acaben en 0.'
      };
      const chips = h('div', { class: 'chips' });
      const board = h('div', { class: 'cent' });
      const info = h('div', { class: 'card' });
      const cells = [];
      for (let v = 1; v <= 100; v++) { const c = h('span', { class: 'cc' }, String(v)); cells.push(c); board.append(c); }
      function paint() {
        chips.innerHTML = '';
        for (let n = 1; n <= 10; n++) chips.append(h('button', { class: 'chip' + (sel.includes(n) ? ' on' : ''), type: 'button', style: { '--c': M.color(n) }, onclick: () => {
          if (sel.includes(n)) sel = sel.filter(x => x !== n); else { sel.push(n); if (sel.length > 2) sel.shift(); }
          paint();
        } }, String(n)));
        const [a, b] = sel;
        cells.forEach((c, i) => {
          const v = i + 1, inA = a && v % a === 0, inB = b && v % b === 0;
          c.className = 'cc' + (inA && inB ? ' both' : inA ? ' a' : inB ? ' b' : '');
          c.style.setProperty('--a', a ? M.color(a) : '');
          c.style.setProperty('--b', b ? M.color(b) : '');
        });
        info.innerHTML = '';
        if (!sel.length) info.append(h('p', null, 'Tria una o dues taules.'));
        sel.forEach(n => info.append(h('p', null, h('b', { style: { color: M.color(n) } }, `Taula ${M.del(n)}: `), INS[n])));
        if (a && b) info.append(h('p', { class: 'muted small' }, 'Les caselles de dos colors són a les dues taules alhora.'));
      }
      main.append(how('Tria una taula i es pintaran tots els seus resultats. Cada taula fa un dibuix diferent!', 'Pots triar dues taules alhora per veure on coincideixen.'), chips, board, info);
      paint();
    },

    /* ---------- Cercle de les xifres ---------- */
    cercle(main) {
      let n = 3, timer = null;
      const chips = h('div', { class: 'chips' });
      const box = h('div', { class: 'card center' });
      const pos = d => { const a = d * Math.PI / 5; return [150 + 115 * Math.sin(a), 150 - 115 * Math.cos(a)]; };
      function paint() {
        chips.innerHTML = '';
        for (let k = 1; k <= 10; k++) chips.append(h('button', { class: 'chip' + (k === n ? ' on' : ''), type: 'button', style: { '--c': M.color(k) }, onclick: () => { n = k; paint(); } }, String(k)));
        clearTimeout(timer);
        box.innerHTML = '';
        const svg = S('svg', { viewBox: '0 0 300 300', class: 'cercle', role: 'img', 'aria-label': 'Cercle de les xifres de la taula ' + M.del(n) });
        svg.append(S('circle', { cx: 150, cy: 150, r: 115, fill: 'none', stroke: '#e6e2d6', 'stroke-width': 3 }));
        const path = S('polyline', { fill: 'none', stroke: M.color(n), 'stroke-width': 5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', points: '' });
        svg.append(path);
        const nodes = [];
        for (let d = 0; d < 10; d++) {
          const [x, y] = pos(d);
          const g = S('g'); g.append(S('circle', { cx: x, cy: y, r: 17, fill: '#fff', stroke: '#2b2d42', 'stroke-width': 2.5 }), S('text', { x, y: y + 7, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 800 }, String(d)));
          nodes.push(g.firstChild); svg.append(g);
        }
        const seq = h('div', { class: 'seq' });
        box.append(svg, seq, h('p', { class: 'muted small' }, n === 5 ? 'La taula del 5 només va i ve entre el 0 i el 5.' : n === 10 ? 'La taula del 10 sempre acaba en 0: no es mou!' : `Mira l’última xifra de cada resultat i uneix els punts. La taula ${M.del(n)} i la ${M.del(10 - n)} fan el mateix dibuix, però al revés!`));
        const pts = [pos(0)];
        let i = 1;
        const go = () => {
          if (i > 10) return;
          const v = n * i, d = v % 10;
          pts.push(pos(d));
          path.setAttribute('points', pts.map(p => p.join(',')).join(' '));
          nodes.forEach((c, j) => c.setAttribute('fill', j === d ? M.color(n) : '#fff'));
          seq.append(h('span', { class: 'pop' }, h('small', null, `${n}×${i}=`), String(v).slice(0, -1), h('b', null, String(d))));
          i++; timer = setTimeout(go, 550);
        };
        timer = setTimeout(go, 300);
      }
      M.onLeave(() => clearTimeout(timer));
      main.append(how('Escriu els números del 0 al 9 en un cercle. Després agafa la taula i mira només l’última xifra de cada resultat.', 'Uneix-les en ordre amb una línia: cada taula dibuixa una figura diferent. Algunes semblen estrelles!'), chips, box);
      paint();
    }
  };
})(window.M);
