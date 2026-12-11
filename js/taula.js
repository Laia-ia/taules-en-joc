/* Taules en joc · pantalla de cada taula */
'use strict';
(function (M) {
  const { h } = M;

  M.routes.taula = function (main, parts) {
    const n = Math.max(0, Math.min(10, parseInt(parts[0], 10) || 0));
    const tab = parts[1] || 'entendre';
    const A = M.AMICS[n];
    const stars = M.tableStars(n);
    main.append(h('div', { class: 'table-hero', style: { '--c': A.color } },
      h('button', { class: 'back', type: 'button', 'aria-label': 'Enrere', onclick: () => M.go('inici') }, '←'),
      h('div', { class: 'th-num' }, String(n)),
      h('div', { class: 'th-txt' },
        h('h1', null, 'La taula ', M.del(n)),
        h('p', null, h('span', { class: 'th-amic' }, A.e), ' ', A.on),
        h('div', { class: 'stars-row', 'aria-label': stars + ' de 3 estrelles' }, [1, 2, 3].map(i => h('span', { class: i <= stars ? 'on' : '' }, '★'))))));
    const TABS = [['entendre', '👀', 'Entén-la'], ['trucs', '🪄', 'Trucs'], ['taula', '📋', 'Taula'], ['practica', '✏️', 'Practica']];
    main.append(h('nav', { class: 'tabs', style: { '--c': A.color } }, TABS.map(([id, e, t]) =>
      h('a', { class: 'tab' + (id === tab ? ' on' : ''), href: `#/taula/${n}/${id}`, 'aria-current': id === tab ? 'page' : null }, h('span', null, e), t))));
    const studyTimer = setTimeout(() => M.markStudied(n), 20000);
    M.onLeave(() => clearTimeout(studyTimer));
    const body = h('div', { class: 'tab-body' });
    main.append(body);
    ({ entendre, trucs, taula, practica }[tab] || entendre)(body, n);
  };

  /* ---------- 1. Entén-la: grups, matriu i salts ---------- */
  function entendre(body, n) {
    const views = [['grups', '🧺 Grups'], ['matriu', '🔲 Matriu'], ['salts', '🐸 Salts']];
    let view = 'grups', k = n === 0 ? 3 : Math.min(3, 10);
    const seg = h('div', { class: 'seg' });
    const stage = h('div', { class: 'stage card' });
    const eq = h('div', { class: 'big-eq' });
    const say = h('p', { class: 'center say' });
    const step = M.stepper(n === 0 ? 'Quants grups?' : `Quantes vegades ${n}?`, k, 0, 10, v => { k = v; draw(true); }, { color: M.color(n) });
    function paintSeg() {
      seg.innerHTML = '';
      views.forEach(([id, t]) => seg.append(h('button', { class: 'seg-btn' + (id === view ? ' on' : ''), type: 'button', onclick: () => { view = id; paintSeg(); draw(); } }, t)));
    }
    let rotated = false, nl = null;
    function draw(changed) {
      stage.innerHTML = '';
      eq.textContent = `${k} × ${n} = ${k * n}`;
      if (view === 'grups') {
        stage.append(M.vis.groups(k, n, M.OBJECTES[n]));
        say.textContent = k ? `${k} ${M.plural(k, 'grup', 'grups')} de ${n} fan ${k * n}. És com sumar ${Array(k).fill(n).join(' + ')}.` : 'Si no fem cap grup, no tenim res: 0.';
        if (k > 6) say.textContent = `${k} grups de ${n} fan ${k * n}. Fixa't en els números de sota: anem comptant de ${n} en ${n}!`;
      } else if (view === 'matriu') {
        const rows = rotated ? n : k, cols = rotated ? k : n;
        const arr = M.vis.array(rows, cols, { colors: [M.color(n)] });
        arr.classList.add('turning');
        const rot = h('button', { class: 'btn btn-soft', type: 'button', onclick: () => { rotated = !rotated; draw(); } }, '🔄 Gira-la');
        stage.append(arr, h('div', { class: 'center' }, rot));
        eq.textContent = rotated ? `${n} × ${k} = ${k * n}` : `${k} × ${n} = ${k * n}`;
        say.textContent = `${rows} ${M.plural(rows, 'fila', 'files')} de ${cols} ${M.plural(cols, 'punt', 'punts')}. Si la gires, els punts són els mateixos: ${k} × ${n} = ${n} × ${k}. Això és la propietat commutativa!`;
      } else {
        const max = Math.max(n * 10, 10);
        nl = M.vis.numberLine(n, k, { max });
        stage.append(h('div', { class: 'nline-wrap' }, nl));
        nl.hopTo(k, !!changed);
        say.textContent = n ? `La granota fa ${k} ${M.plural(k, 'salt', 'salts')} de ${n} i arriba al ${k * n}.` : 'Amb salts de 0, la granota no es mou mai del 0!';
      }
    }
    paintSeg();
    body.append(seg, step, eq, stage, say);
    draw();
    M.markTool('entendre');
  }

  /* ---------- 2. Trucs de cada taula ---------- */
  const TRUCS = {
    0: [{ t: 'El forat del zero', p: 'Si fas grups buits, o no fas cap grup, no tens res. Qualsevol nombre per 0 dona 0.', demo: 'zero' }],
    1: [{ t: 'El mirall', p: 'Per 1 és fer un sol grup: el nombre es queda igual. 1 × 7 = 7 i 7 × 1 = 7.', demo: 'u' }],
    2: [{ t: 'Els dobles', p: 'Multiplicar per 2 és fer el doble: sumar el nombre amb ell mateix.', demo: 'doble' },
      { t: 'Sempre parell', p: 'Tots els resultats de la taula del 2 acaben en 0, 2, 4, 6 o 8. Són els nombres parells!' }],
    3: [{ t: 'Doble i un més', p: 'Fes el doble i afegeix-hi un grup més.', demo: 'split', split: [2, 1] },
      { t: 'Les xifres màgiques', p: 'Suma les xifres de cada resultat: 12 → 1 + 2 = 3, 27 → 2 + 7 = 9. Sempre surt 3, 6 o 9!' }],
    4: [{ t: 'Doble del doble', p: 'Fes el doble i, després, el doble una altra vegada.', demo: 'chain', steps: 2 },
      { t: 'Germana del 2', p: 'Cada resultat del 4 és el doble del resultat del 2: 2 × 6 = 12, 4 × 6 = 24.' }],
    5: [{ t: 'La meitat del 10', p: 'Multiplica per 10 i fes-ne la meitat.', demo: 'half' },
      { t: 'El rellotge', p: 'Al rellotge, cada número són 5 minuts. Toca un número!', demo: 'clock' },
      { t: 'Acaba en 0 o en 5', p: 'Tots els resultats del 5 acaben en 0 o en 5, alternant: 5, 10, 15, 20…' }],
    6: [{ t: '5 i un més', p: 'Fes la taula del 5 i afegeix-hi un grup més.', demo: 'split', split: [5, 1] },
      { t: 'El doble del 3', p: '6 × 4 és el doble de 3 × 4: 12 + 12 = 24.' },
      { t: 'Parells bessons', p: '6 × 2 = 12, 6 × 4 = 24, 6 × 6 = 36, 6 × 8 = 48. Amb un nombre parell, el resultat acaba igual que ell!' }],
    7: [{ t: '5 i 2', p: 'Parteix el 7 en 5 + 2. Fes les dues taules fàcils i suma-les.', demo: 'split', split: [5, 2] },
      { t: 'La cançó del 56', p: '5, 6, 7, 8 → 56 = 7 × 8. Els números van seguits!' }],
    8: [{ t: 'Doble, doble i doble', p: 'Fes el doble tres vegades seguides.', demo: 'chain', steps: 3 },
      { t: 'Unitats que baixen', p: 'Mira com acaben: 8, 16, 24, 32, 40… Les unitats baixen de 2 en 2: 8, 6, 4, 2, 0, i tornem a començar.' }],
    9: [{ t: 'Els dits màgics', p: 'Posa les dues mans obertes. Plega el dit del número que multipliques.', demo: 'hands9' },
      { t: '10 i en treus un', p: 'Multiplica per 10 i treu-ne un grup.', demo: 'tenminus' },
      { t: "L'escala del 9", p: '09, 18, 27, 36, 45, 54, 63, 72, 81, 90: les desenes pugen, les unitats baixen, i les dues xifres sempre sumen 9.' }],
    10: [{ t: 'Enganxa un zero', p: 'Per 10, escrius el nombre i un zero al darrere.', demo: 'zero10' },
      { t: 'Dits de tota la colla', p: 'Cada persona té 10 dits. 4 persones → 40 dits.' }]
  };

  function trucs(body, n) {
    const list = TRUCS[n] || [];
    // targeta comuna: "ja en saps moltes"
    if (n >= 2) {
      const known = M.TAULES.filter(i => i < n);
      const nou = M.TAULES.filter(i => i >= n);
      body.append(h('div', { class: 'card trick known' },
        h('h3', null, '🤝 Ja en saps moltes!'),
        h('p', null, `Com que ${n} × 3 és el mateix que 3 × ${n}, les operacions de la taula ${M.del(n)} amb nombres més petits ja les coneixes d'altres taules.`),
        h('div', { class: 'chips static' }, known.map(i => h('span', { class: 'chip', title: 'Ja la saps de la taula ' + M.del(i) }, `${n}×${i}`)),
          nou.map(i => h('span', { class: 'chip on', style: { '--c': M.color(n) } }, `${n}×${i}`))),
        h('p', { class: 'muted small' }, `Només ${nou.length === 1 ? "n'has d'aprendre 1 de nova" : `n'has d'aprendre ${nou.length} de noves`} (les de color).`)));
    }
    list.forEach(tr => {
      const card = h('div', { class: 'card trick' }, h('h3', null, '🪄 ', tr.t), h('p', null, tr.p));
      if (tr.demo && DEMOS[tr.demo]) card.append(DEMOS[tr.demo](n, tr));
      body.append(card);
    });
    body.append(h('a', { class: 'card more-tools', href: '#/eines' }, '🧰 Vols més maneres de multiplicar? Mira la ', h('b', null, "caixa d'eines"), ' →'));
    M.markTool('trucs');
  }

  /* Demos interactives dels trucs */
  function withK(n, render, { min = 1, max = 10, start = 4, label = 'Prova amb:' } = {}) {
    const out = h('div', { class: 'demo' });
    let k = start;
    const st = M.stepper(label, k, min, max, v => { k = v; out.innerHTML = ''; out.append(render(k)); }, { color: M.color(n) });
    out.append(render(k));
    return h('div', { class: 'demo-wrap' }, st, out);
  }
  const DEMOS = {
    zero: n => withK(n, k => h('div', null, M.vis.groups(k, 0, ''), h('p', { class: 'big-eq small' }, `${k} × 0 = 0`)), { label: 'Grups buits:', start: 3 }),
    u: n => withK(n, k => h('div', null, M.vis.groups(1, k, M.OBJECTES[1]), h('p', { class: 'big-eq small' }, `1 × ${k} = ${k}`))),
    doble: n => withK(n, k => h('div', { class: 'center' }, M.vis.array(2, k, { split: [1, 1] }), h('p', { class: 'big-eq small' }, `${k} + ${k} = ${2 * k}`))),
    split: (n, tr) => withK(n, k => {
      const [a, b] = tr.split;
      return h('div', { class: 'center' },
        M.vis.array(n, k, { split: tr.split }),
        h('p', { class: 'steps' },
          h('span', { class: 'tag', style: { background: '#5b5bd6' } }, `${a} × ${k} = ${a * k}`), ' + ',
          h('span', { class: 'tag', style: { background: '#ff8a3d' } }, `${b} × ${k} = ${b * k}`), ' = ', h('b', null, String(n * k))),
        h('p', { class: 'big-eq small' }, `${n} × ${k} = ${n * k}`));
    }),
    chain: (n, tr) => withK(n, k => {
      const vals = [k]; for (let i = 0; i < tr.steps; i++) vals.push(vals[vals.length - 1] * 2);
      return h('div', { class: 'chain' }, vals.map((v, i) => [i ? h('span', { class: 'chain-arrow' }, 'doble →') : null, h('span', { class: 'chain-box', style: { '--d': i } }, String(v))]),
        h('p', { class: 'big-eq small' }, `${n} × ${k} = ${n * k}`));
    }),
    half: n => withK(n, k => h('div', { class: 'center' },
      h('div', { class: 'halfbar' }, Array.from({ length: 10 }, (_, i) => h('span', { class: i < 5 ? 'in' : 'out' }, String(k)))),
      h('p', { class: 'steps' }, `10 × ${k} = ${10 * k} → la meitat → `, h('b', null, String(5 * k))),
      h('p', { class: 'big-eq small' }, `5 × ${k} = ${5 * k}`))),
    tenminus: n => withK(n, k => h('div', { class: 'center' },
      h('div', { class: 'halfbar' }, Array.from({ length: 10 }, (_, i) => h('span', { class: i < 9 ? 'in' : 'out cross' }, String(k)))),
      h('p', { class: 'steps' }, `10 × ${k} = ${10 * k}, treu-ne ${k} → `, h('b', null, String(9 * k))),
      h('p', { class: 'big-eq small' }, `9 × ${k} = ${9 * k}`))),
    zero10: n => withK(n, k => h('div', { class: 'center' }, h('p', { class: 'zero10' }, h('span', null, String(k)), h('span', { class: 'z' }, '0')), h('p', { class: 'big-eq small' }, `10 × ${k} = ${10 * k}`))),
    clock: () => clock(),
    hands9: () => M.vis.hands9()
  };
  function clock() {
    const out = h('p', { class: 'big-eq small' }, 'Toca un número del rellotge');
    const S = M.svg;
    const s = S('svg', { viewBox: '0 0 240 240', class: 'clock', role: 'img', 'aria-label': 'Rellotge' });
    s.append(S('circle', { cx: 120, cy: 120, r: 112, fill: '#fff', stroke: '#2b2d42', 'stroke-width': 6 }));
    const hand = S('line', { x1: 120, y1: 120, x2: 120, y2: 40, stroke: '#e2ab00', 'stroke-width': 7, 'stroke-linecap': 'round', class: 'clock-hand' });
    for (let i = 1; i <= 12; i++) {
      const a = i * Math.PI / 6;
      const x = 120 + 86 * Math.sin(a), y = 120 - 86 * Math.cos(a);
      const g = S('g', { class: 'clock-num', tabindex: 0, role: 'button', 'aria-label': i + ' vegades 5' });
      g.append(S('circle', { cx: x, cy: y, r: 19, fill: '#fff7e0' }), S('text', { x, y: y + 8, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 800 }, String(i)));
      const act = () => {
        hand.setAttribute('transform', `rotate(${i * 30} 120 120)`);
        out.innerHTML = ''; out.append(`${i} × 5 = `, h('b', null, String(i * 5)), ` minuts`);
      };
      g.addEventListener('click', act); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
      s.append(g);
    }
    s.append(hand, S('circle', { cx: 120, cy: 120, r: 8, fill: '#2b2d42' }));
    hand.setAttribute('transform', 'rotate(0 120 120)');
    return h('div', { class: 'center' }, s, out);
  }

  /* ---------- 3. Taula completa amb targetes que es giren ---------- */
  function taula(body, n) {
    const p = M.me();
    let showAll = false;
    const grid = h('div', { class: 'facts' });
    const toggle = h('button', { class: 'btn btn-soft btn-sm', type: 'button' }, '👁 Mostra-les totes');
    const detail = h('div', { class: 'fact-detail' });
    function paint() {
      grid.innerHTML = '';
      M.TAULES.forEach(i => {
        const f = M.fact(p, n, i);
        const lvl = M.level(f);
        const card = h('button', { class: 'fact ' + lvl + (showAll ? ' flipped' : ''), type: 'button', 'aria-label': `${n} per ${i}` },
          h('span', { class: 'fact-q' }, `${n} × ${i}`),
          h('span', { class: 'fact-a' }, showAll ? String(n * i) : '?'));
        card.onclick = () => {
          card.classList.add('flipped'); card.querySelector('.fact-a').textContent = n * i;
          M.$$('.fact.sel', grid).forEach(x => x.classList.remove('sel')); card.classList.add('sel');
          detail.innerHTML = '';
          detail.append(h('div', { class: 'card' }, h('p', { class: 'big-eq small' }, `${n} × ${i} = ${n * i}`), M.hintCard(n, i)));
        };
        grid.append(card);
      });
    }
    toggle.onclick = () => { showAll = !showAll; toggle.textContent = showAll ? '🙈 Amaga-les' : '👁 Mostra-les totes'; paint(); };
    body.append(
      h('div', { class: 'row-between' }, h('p', { class: 'muted small' }, 'Pensa el resultat i toca la targeta per comprovar-ho.'), toggle),
      grid,
      h('div', { class: 'legend' }, h('span', { class: 'lg new' }, 'Nova'), h('span', { class: 'lg low' }, 'Costa'), h('span', { class: 'lg mid' }, 'Gairebé'), h('span', { class: 'lg good' }, 'Dominada')),
      detail);
    paint();
  }

  /* ---------- 4. Practica ---------- */
  function practica(body, n) {
    M.quiz(body, { questions: M.tablePick(n, 10), mode: 'taula', table: n, again: () => M.go(`taula/${n}/practica?${Date.now()}`) });
  }
})(window.M);
