/* Taules en joc · peces visuals reutilitzables i pistes */
'use strict';
(function (M) {
  const { h, svg } = M;
  M.vis = {};

  /* Matriu de punts: files × columnes, amb franges de colors per a les estratègies */
  M.vis.array = function (rows, cols, { split = null, colors = null, size = null, label = true } = {}) {
    const palette = colors || ['#5b5bd6', '#ff8a3d', '#2fb67c', '#ec5f9e'];
    const grid = h('div', { class: 'dots', style: { '--cols': Math.max(cols, 1), '--dot': size || (cols > 8 || rows > 8 ? '14px' : '20px') }, role: 'img', 'aria-label': rows + ' files de ' + cols + ' punts' });
    let bands = split || [rows];
    let r = 0;
    bands.forEach((band, bi) => {
      for (let i = 0; i < band; i++, r++) {
        for (let c = 0; c < cols; c++) grid.append(h('i', { style: { background: palette[bi % palette.length] } }));
        if (i === band - 1 && bi < bands.length - 1) grid.append(h('b', { class: 'dots-cut' }));
      }
    });
    if (!rows || !cols) grid.append(h('span', { class: 'dots-empty' }, 'Cap punt: 0'));
    return label ? h('div', { class: 'dots-wrap' }, grid) : grid;
  };

  /* Recta numèrica amb granota que salta (SVG) */
  M.vis.numberLine = function (step, hops, { max } = {}) {
    max = max || Math.max(step * 10, 10);
    const W = 1000, H = 190, x0 = 30, x1 = W - 30, base = 140;
    const X = v => x0 + (x1 - x0) * v / max;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'nline', role: 'img', 'aria-label': `Recta numèrica: ${hops} salts de ${step}` });
    s.append(svg('line', { x1: x0, y1: base, x2: x1, y2: base, stroke: '#2b2d42', 'stroke-width': 4, 'stroke-linecap': 'round' }));
    const every = max <= 30 ? 1 : max <= 60 ? 2 : 5;
    for (let v = 0; v <= max; v++) {
      const big = step && v % step === 0;
      if (!big && v % every) continue;
      s.append(svg('line', { x1: X(v), y1: base - (big ? 14 : 7), x2: X(v), y2: base + (big ? 14 : 7), stroke: big ? '#2b2d42' : '#9aa0b4', 'stroke-width': big ? 3 : 2 }));
      if (big || max <= 20) s.append(svg('text', { x: X(v), y: base + 42, 'text-anchor': 'middle', 'font-size': max > 60 ? 26 : 30, 'font-weight': big ? 800 : 500, fill: big ? '#2b2d42' : '#9aa0b4' }, String(v)));
    }
    const arcs = svg('g'); s.append(arcs);
    const frog = svg('text', { x: X(0), y: base - 8, 'text-anchor': 'middle', 'font-size': 48, class: 'frog' }, '🐸');
    s.append(frog);
    let at = 0;
    function arc(i) {
      const a = X(i * step), b = X((i + 1) * step), mid = (a + b) / 2, top = base - 30 - Math.min(80, (b - a) * 0.7);
      const p = svg('path', { d: `M${a} ${base - 4} Q${mid} ${top} ${b} ${base - 4}`, fill: 'none', stroke: '#ff8a3d', 'stroke-width': 5, 'stroke-linecap': 'round', class: 'arc' });
      arcs.append(p);
      arcs.append(svg('text', { x: mid, y: top + 22, 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 800, fill: '#ff8a3d' }, '+' + step));
      return { a, b, mid, top };
    }
    s.hopTo = async function (n, animate = true) {
      if (n < at) { arcs.innerHTML = ''; at = 0; frog.setAttribute('x', X(0)); frog.setAttribute('y', base - 8); }
      while (at < n) {
        const g = arc(at);
        if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          const t0 = performance.now(), dur = 380;
          await new Promise(res => {
            function f(t) {
              const k = Math.min(1, (t - t0) / dur);
              const x = g.a + (g.b - g.a) * k;
              const y = (base - 8) - 4 * k * (1 - k) * (base - 8 - g.top + 10);
              frog.setAttribute('x', x); frog.setAttribute('y', y);
              k < 1 ? requestAnimationFrame(f) : res();
            }
            requestAnimationFrame(f);
          });
        }
        at++;
        frog.setAttribute('x', X(at * step)); frog.setAttribute('y', base - 8);
      }
    };
    return s;
  };

  /* Grups (cistelles) amb objectes */
  M.vis.groups = function (k, n, item) {
    const wrap = h('div', { class: 'groups' });
    if (!k) wrap.append(h('p', { class: 'muted center' }, 'Cap grup… per tant, 0!'));
    for (let g = 0; g < k; g++) {
      wrap.append(h('div', { class: 'basket', style: { animationDelay: (g * 40) + 'ms' } },
        h('div', { class: 'basket-items' }, n ? Array.from({ length: n }, () => h('span', null, item)) : h('small', { class: 'muted' }, 'buit')),
        h('small', { class: 'basket-sum' }, String((g + 1) * n))));
    }
    return wrap;
  };

  /* Mans: dits del 9 (es plega el dit número k) */
  M.vis.hands9 = function (onPick) {
    let k = 0;
    const fingers = [];
    const info = h('div', { class: 'h9-info' }, 'Toca un dit per multiplicar 9 per aquest nombre.');
    const handsEl = h('div', { class: 'hands9' });
    const left = h('div', { class: 'hand' }), right = h('div', { class: 'hand' });
    for (let i = 1; i <= 10; i++) {
      const f = h('button', { class: 'finger', type: 'button', 'aria-label': 'Dit ' + i, style: { '--h': [62, 78, 88, 82, 52][i <= 5 ? i - 1 : 10 - i] + 'px' }, onclick: () => pick(i) }, h('span', null, String(i)));
      fingers.push(f); (i <= 5 ? left : right).append(f);
    }
    handsEl.append(left, right);
    function pick(i) {
      k = i;
      fingers.forEach((f, idx) => {
        f.classList.toggle('down', idx + 1 === i);
        f.classList.toggle('tens', idx + 1 < i);
        f.classList.toggle('units', idx + 1 > i);
      });
      info.innerHTML = '';
      info.append(
        h('div', { class: 'h9-eq' }, `9 × ${i} = `, h('b', null, String(9 * i))),
        h('p', null, h('span', { class: 'tag tag-tens' }, `${i - 1} ${M.plural(i - 1, 'dit', 'dits')} a l'esquerra`), ' són les desenes i ',
          h('span', { class: 'tag tag-units' }, `${10 - i} ${M.plural(10 - i, 'dit', 'dits')} a la dreta`), ' són les unitats: ',
          h('b', null, `${i - 1}${10 - i}`.replace(/^0(?=\d)/, '')), '.'));
      if (onPick) onPick(i);
    }
    return h('div', { class: 'h9' }, handsEl, info);
  };

  /* ---------- Pistes: l'estratègia més fàcil per a cada operació ---------- */
  const PRIORITAT = [0, 1, 10, 2, 5, 9, 4, 3, 8, 6, 7];
  M.hint = function (a, b) {
    const t = PRIORITAT.indexOf(a) <= PRIORITAT.indexOf(b) ? a : b;
    const o = t === a ? b : a;
    const r = a * b;
    let title, text, split = null;
    switch (t) {
      case 0: title = 'El zero'; text = `Si un dels nombres és 0, no hi ha res per comptar.`; break;
      case 1: title = "L'u"; text = 'Per 1 és fer un sol grup: el nombre no canvia.'; break;
      case 10: title = 'Afegeix un zero'; text = `Per 10, escriu el ${o} i enganxa-hi un zero al darrere.`; split = [5, 5]; break;
      case 2: title = 'El doble'; text = `Fes el doble de ${o}: ${o} + ${o}.`; split = [1, 1]; break;
      case 5: title = 'La meitat de 10'; text = `Pensa quant fa ${o} × 10 i fes-ne la meitat.`; split = [5]; break;
      case 9: title = '10 i en treus un'; text = `Pensa quant fa ${o} × 10 i treu-ne un grup de ${o}.`; split = [9]; break;
      case 4: title = 'Doble del doble'; text = `Fes el doble de ${o} i, després, torna a fer el doble.`; split = [2, 2]; break;
      case 3: title = 'Doble i un més'; text = `Fes el doble de ${o} i afegeix-hi un ${o} més.`; split = [2, 1]; break;
      case 8: title = 'Doble, doble, doble'; text = `Fes el doble de ${o} tres vegades seguides.`; split = [4, 4]; break;
      case 6: title = '5 i un més'; text = `Fes 5 × ${o} i afegeix-hi un ${o} més.`; split = [5, 1]; break;
      case 7: title = '5 i 2'; text = `Parteix el 7 en 5 + 2: fes 5 × ${o}, després 2 × ${o}, i suma-ho.`; split = [5, 2]; break;
    }
    const extra = (a !== b && a > 1 && b > 1) ? `Recorda: ${a} × ${b} és el mateix que ${b} × ${a}.` : null;
    return { title, text, extra, t, o, split };
  };
  M.hintCard = function (a, b, { showArray = true } = {}) {
    const hh = M.hint(a, b);
    return h('div', { class: 'hint' },
      h('div', { class: 'hint-title' }, '💡 ', hh.title),
      h('p', null, hh.text),
      hh.extra ? h('p', { class: 'muted small' }, hh.extra) : null,
      (showArray && hh.t > 1 && hh.o > 0) ? M.vis.array(hh.t, hh.o, { split: hh.split, size: hh.o > 7 ? '11px' : '14px' }) : null,
      (showArray && hh.t > 1 && hh.o > 0) ? h('p', { class: 'muted small center' }, `${hh.t} files de ${hh.o} punts. Pots comptar-los!`) : null);
  };
})(window.M);
