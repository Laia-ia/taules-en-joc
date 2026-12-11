/* Taules en joc · motor de preguntes i jocs */
'use strict';
(function (M) {
  const { h } = M;
  const PRAISE = ['Molt bé!', 'Genial!', 'Correcte!', 'Fantàstic!', 'Ho has clavat!', 'Bravo!', 'Perfecte!', 'Increïble!'];
  M.PRAISE = PRAISE;
  M.games = {};

  /* ---------- Pantalla final comuna ---------- */
  M.finish = function (container, { stars, title, lines = [], again, extra }) {
    stars = Math.max(1, Math.min(3, stars));
    const won = M.addStars(stars);
    container.innerHTML = '';
    const box = h('div', { class: 'finish card' },
      h('div', { class: 'finish-stars', 'aria-label': stars + ' estrelles' }, [1, 2, 3].map(i => h('span', { class: i <= stars ? 'on' : '', style: { animationDelay: (i * 0.18) + 's' } }, '★'))),
      h('h2', null, title || (stars === 3 ? 'Ets un crac!' : stars === 2 ? 'Molt bona feina!' : 'Bon esforç! Cada intent compta.')),
      lines.map(l => typeof l === 'string' ? h('p', null, l) : l),
      extra || null,
      h('div', { class: 'row-btns' },
        again ? h('button', { class: 'btn btn-primary', type: 'button', onclick: again }, '↻ Torna-hi') : null,
        h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => M.go('inici') }, '🏠 Inici')));
    container.append(box);
    if (stars >= 2) M.confetti(stars === 3 ? 60 : 30);
    if (won) setTimeout(() => M.modal(h('div', { class: 'center' },
      h('div', { class: 'sticker-big pop' }, won),
      h('h2', null, 'Nou adhesiu!'),
      h('p', null, "L'has guanyat amb les teves estrelles. Mira'l a l'àlbum.")), { buttons: [{ label: 'Genial!', primary: true, value: 1 }] }), 900);
  };

  /* ---------- Motor de preguntes (pràctica d'una taula i repàs intel·ligent) ---------- */
  M.quiz = function (container, { questions, mode = 'practica', table = null, again }) {
    const total = questions.length;
    const queue = questions.map(q => ({ a: q[0], b: q[1], retry: false }));
    let idx = 0, firstOk = 0, done = 0;
    const missed = [];
    const bar = h('i');
    const prog = h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total }, bar);
    const card = h('div', { class: 'quiz-card card' });
    container.append(prog, card);
    const setProg = () => { bar.style.width = (100 * done / total) + '%'; prog.setAttribute('aria-valuenow', done); };
    setProg();

    function ask() {
      if (idx >= queue.length) return end();
      const q = queue[idx];
      let tries = 0, helped = q.retry;
      const t0 = performance.now();
      card.innerHTML = '';
      const kp = M.keypad(check);
      const hintSlot = h('div', { class: 'hint-slot' });
      const fb = h('div', { class: 'feedback', 'aria-live': 'polite' });
      const hintBtn = h('button', { class: 'btn btn-soft btn-sm', type: 'button', onclick: () => { helped = true; showHint(); } }, '💡 Pista');
      const qEl = h('div', { class: 'q' }, h('span', null, `${q.a} × ${q.b} = `), kp.display);
      card.append(
        h('div', { class: 'q-meta' }, q.retry ? h('span', { class: 'tag tag-warm' }, '🔁 La repassem') : h('span', null, `Pregunta ${done + 1} de ${total}`), hintBtn),
        qEl, fb, hintSlot, kp.el);
      function showHint() { hintSlot.innerHTML = ''; hintSlot.append(M.hintCard(q.a, q.b)); hintBtn.disabled = true; }
      function check(v) {
        if (v === q.a * q.b) {
          kp.disabled = true;
          if (!q.retry && tries === 0) { M.record(q.a, q.b, true, helped, performance.now() - t0); if (!helped) firstOk++; }
          fb.className = 'feedback good'; fb.textContent = M.pick(PRAISE);
          qEl.classList.add('ok'); M.bounce(qEl);
          if (!q.retry) done++;
          idx++; setProg();
          setTimeout(ask, tries || helped ? 1500 : 800);
        } else {
          tries++;
          M.shake(qEl);
          if (tries === 1) {
            if (!q.retry) { M.record(q.a, q.b, false); missed.push([q.a, q.b]); queue.push({ a: q.a, b: q.b, retry: true }); }
            fb.className = 'feedback bad'; fb.textContent = 'Gairebé! Mira la pista i torna-ho a provar.';
            helped = true; showHint(); kp.clear();
          } else {
            kp.disabled = true;
            fb.className = 'feedback bad';
            fb.textContent = `És ${q.a * q.b}. ${q.retry ? 'Ja la tens més a prop!' : 'No passa res: la tornarem a fer al final.'}`;
            kp.set(q.a * q.b); qEl.classList.add('shown');
            if (!q.retry) done++;
            idx++; setProg();
            const next = h('button', { class: 'btn btn-primary', type: 'button', onclick: ask }, 'Continua →');
            kp.el.replaceWith(next); next.focus();
          }
        }
      }
    }
    function end() {
      const ratio = firstOk / total;
      const stars = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : 1;
      M.logSession(mode, firstOk, total - firstOk, table != null ? { t: table } : null);
      const uniq = [...new Map(missed.map(m => [M.key(m[0], m[1]), m])).values()];
      M.finish(container, {
        stars,
        lines: [`Has encertat ${firstOk} de ${total} a la primera.`],
        extra: uniq.length ? h('div', { class: 'missed' }, h('p', { class: 'muted' }, 'Aquestes et costen una mica. Les tornarem a fer aviat:'),
          h('div', { class: 'chips static' }, uniq.map(m => h('span', { class: 'chip on', style: { '--c': '#ff8a3d' } }, `${m[0]} × ${m[1]} = ${m[0] * m[1]}`)))) : null,
        again
      });
    }
    ask();
  };

  /* ---------- Llista de jocs ---------- */
  M.JOCS = [
    { id: 'repas', e: '🧠', t: 'Repàs intel·ligent', d: 'Et pregunta més les que et costen.', c: '#5b5bd6' },
    { id: 'memoria', e: '🃏', t: 'Memòria', d: 'Troba les parelles amagades.', c: '#ec5f9e' },
    { id: 'uneix', e: '🔗', t: 'Uneix les parelles', d: "Toca l'operació i després el resultat.", c: '#3d9be9' },
    { id: 'grups', e: '🧺', t: 'Fes grups', d: 'Arrossega les coses a les cistelles.', c: '#2fb67c' },
    { id: 'forats', e: '🕳️', t: 'Taula amb forats', d: 'Omple els resultats que falten.', c: '#f08a24' },
    { id: 'errors', e: '🕵️', t: "Caça l'error", d: 'Troba els resultats equivocats.', c: '#e64a4a' },
    { id: 'problemes', e: '🐙', t: 'Problemes de la vida', d: 'Potes, rodes, ous i molt més.', c: '#7b68ee' }
  ];

  /* Capçalera de joc amb selector de taules */
  function gameShell(main, id, opts) {
    const exclude = opts.exclude || [];
    const onStart = (area, t) => opts.onStart(area, t);
    const g = M.JOCS.find(j => j.id === id);
    main.append(M.pageHead(g.t, { back: 'jocs', sub: g.d, emoji: g.e, color: g.c }));
    let tables = M.defaultTables(exclude);
    const area = h('div', { class: 'game-area' });
    const picker = h('details', { class: 'picker card' },
      h('summary', null, 'Taules: ', h('b', { class: 'picker-sum' }, tables.join(', '))),
      M.tablePicker(tables, t => { tables = t; M.rememberTables(t); picker.querySelector('.picker-sum').textContent = t.join(', '); onStart(area, tables); }, { exclude }));
    main.append(picker, area);
    onStart(area, tables);
  }

  /* ---------- Repàs intel·ligent ---------- */
  M.routes.repas = function (main) {
    const p = M.me();
    const seen = M.TAULES.filter(n => M.tableSeen(n, p));
    let tables = [...new Set([...seen, ...M.defaultTables()])];
    main.append(M.pageHead('Repàs intel·ligent', { back: 'inici', sub: 'Deu preguntes triades per a tu: més de les que costen.', emoji: '🧠', color: '#5b5bd6' }));
    const area = h('div');
    main.append(area);
    M.quiz(area, { questions: M.smartPick(tables, 10), mode: 'repas', again: () => M.go('repas?' + Date.now()) });
  };

  /* ---------- Memòria ---------- */
  M.games.memoria = function (main) {
    gameShell(main, 'memoria', {
      exclude: [0], onStart(area, tables) {
        area.innerHTML = '';
        const pairs = [], used = new Set();
        let guard = 0;
        while (pairs.length < 6 && guard++ < 400) {
          const a = M.pick(tables), b = M.rand(guard > 200 ? 1 : 2, 10);
          if (used.has(a * b)) continue;
          used.add(a * b); pairs.push([a, b]);
        }
        const cards = M.shuffle(pairs.flatMap((p, i) => [{ id: i, txt: `${p[0]} × ${p[1]}`, op: true }, { id: i, txt: String(p[0] * p[1]), op: false }]));
        let open = [], moves = 0, found = 0, lock = false;
        const info = h('p', { class: 'center muted' }, 'Gira dues cartes. Si són parella, es queden!');
        const board = h('div', { class: 'memo', style: { '--n': cards.length > 8 ? 4 : 3 } });
        cards.forEach(c => {
          const el = h('button', { class: 'mcard', type: 'button', 'aria-label': 'Carta tapada' },
            h('span', { class: 'mback' }, '?'), h('span', { class: 'mface' + (c.op ? ' op' : '') }, c.txt));
          el.onclick = () => {
            if (lock || el.classList.contains('open') || el.classList.contains('done')) return;
            el.classList.add('open'); el.setAttribute('aria-label', c.txt);
            open.push({ c, el });
            if (open.length === 2) {
              moves++;
              const [x, y] = open;
              if (x.c.id === y.c.id && x.c.op !== y.c.op) {
                [x, y].forEach(o => { o.el.classList.add('done'); M.bounce(o.el); });
                open = []; found++;
                if (found === pairs.length) setTimeout(() => {
                  M.logSession('memoria', pairs.length, moves - pairs.length);
                  M.finish(area, { stars: moves <= 9 ? 3 : moves <= 14 ? 2 : 1, lines: [`Ho has fet en ${moves} jugades.`], again: () => this.onStart(area, tables) });
                }, 600);
              } else {
                lock = true;
                setTimeout(() => { [x, y].forEach(o => { o.el.classList.remove('open'); o.el.setAttribute('aria-label', 'Carta tapada'); }); open = []; lock = false; }, 1000);
              }
            }
          };
          board.append(el);
        });
        area.append(info, board);
      }
    });
  };

  /* ---------- Uneix les parelles ---------- */
  M.games.uneix = function (main) {
    gameShell(main, 'uneix', {
      exclude: [0], onStart(area, tables) {
        let round = 0, errors = 0, okCount = 0;
        const ROUNDS = 3;
        const self = this;
        function play() {
          area.innerHTML = '';
          const pairs = [], used = new Set(); let guard = 0;
          while (pairs.length < 5 && guard++ < 400) {
            const a = M.pick(tables), b = M.rand(guard > 200 ? 1 : 2, 10);
            if (used.has(a * b)) continue; used.add(a * b); pairs.push([a, b]);
          }
          const colors = ['#5b5bd6', '#ec5f9e', '#2fb67c', '#f08a24', '#3d9be9'];
          let sel = null, matched = 0;
          const board = h('div', { class: 'link-board' });
          const lines = M.svg('svg', { class: 'link-lines', 'aria-hidden': 'true' });
          const L = h('div', { class: 'link-col' }), R = h('div', { class: 'link-col' });
          const links = [];
          pairs.forEach((p, i) => L.append(h('button', { class: 'link-item op', type: 'button', 'data-i': i, onclick: e => choose(e.currentTarget) }, `${p[0]} × ${p[1]}`)));
          M.shuffle(pairs.map((p, i) => [p, i])).forEach(([p, i]) => R.append(h('button', { class: 'link-item', type: 'button', 'data-i': i, onclick: e => answer(e.currentTarget) }, String(p[0] * p[1]))));
          board.append(lines, L, R);
          area.append(h('p', { class: 'center muted' }, `Ronda ${round + 1} de ${ROUNDS}: toca una operació i després el seu resultat.`), board);
          function choose(el) {
            if (el.classList.contains('done')) return;
            M.$$('.link-item.op', L).forEach(x => x.classList.remove('sel'));
            el.classList.add('sel'); sel = el;
          }
          function answer(el) {
            if (el.classList.contains('done')) return;
            if (!sel) { M.toast("Primer toca una operació de l'esquerra"); M.shake(L); return; }
            const p = pairs[+sel.dataset.i];
            if (el.dataset.i === sel.dataset.i) {
              const c = colors[matched % colors.length];
              [sel, el].forEach(x => { x.classList.remove('sel'); x.classList.add('done'); x.style.setProperty('--c', c); M.bounce(x); });
              links.push([sel, el, c]); draw();
              M.record(p[0], p[1], true, true); okCount++;
              sel = null; matched++;
              if (matched === pairs.length) {
                round++;
                setTimeout(() => {
                  if (round < ROUNDS) play();
                  else { M.logSession('uneix', okCount, errors); M.finish(area, { stars: errors <= 1 ? 3 : errors <= 4 ? 2 : 1, lines: [errors ? `${errors} ${M.plural(errors, 'error', 'errors')} en total.` : 'Sense cap error!'], again: () => self.onStart(area, tables) }); }
                }, 700);
              }
            } else {
              errors++; M.shake(el); M.record(p[0], p[1], false);
            }
          }
          function draw() {
            const br = board.getBoundingClientRect();
            lines.setAttribute('viewBox', `0 0 ${br.width} ${br.height}`);
            lines.innerHTML = '';
            links.forEach(([a, b, c]) => {
              const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
              lines.append(M.svg('line', { x1: ra.right - br.left, y1: ra.top + ra.height / 2 - br.top, x2: rb.left - br.left, y2: rb.top + rb.height / 2 - br.top, stroke: c, 'stroke-width': 5, 'stroke-linecap': 'round' }));
            });
          }
          const onR = () => draw();
          addEventListener('resize', onR); M.onLeave(() => removeEventListener('resize', onR));
        }
        play();
      }
    });
  };

  /* ---------- Fes grups (arrossegar o tocar) ---------- */
  M.games.grups = function (main) {
    gameShell(main, 'grups', {
      exclude: [0, 1], onStart(area, tables) {
        let round = 0, errors = 0;
        const ROUNDS = 4, self = this;
        function play() {
          area.innerHTML = '';
          const n = M.pick(tables);
          const k = M.rand(2, n > 6 ? 3 : n > 4 ? 4 : 5);
          const item = M.OBJECTES[n];
          const total = k * n;
          let selected = null, placed = 0;
          const pool = h('div', { class: 'pool drop', 'data-pool': '1' });
          for (let i = 0; i < total; i++) pool.append(makeItem());
          const baskets = h('div', { class: 'drop-baskets' });
          const bs = [];
          for (let g = 0; g < k; g++) {
            const cnt = h('small', { class: 'bcount' }, `0 / ${n}`);
            const b = h('div', { class: 'dbasket drop', 'data-b': g }, h('div', { class: 'dbasket-in' }), cnt);
            b.addEventListener('click', e => { if (e.target.closest('.gitem')) return; placeInto(b); });
            bs.push(b); baskets.append(b);
          }
          const task = h('div', { class: 'task card' }, h('p', null, `Posa ${n} ${item} a cada cistella.`), h('p', { class: 'muted small' }, 'Arrossega-les o toca una cosa i després la cistella.'));
          const after = h('div');
          area.append(h('p', { class: 'center muted' }, `Ronda ${round + 1} de ${ROUNDS}`), task, baskets, pool, after);

          function makeItem() {
            const it = h('button', { class: 'gitem', type: 'button', 'aria-label': 'Objecte' }, item);
            it.addEventListener('pointerdown', e => startDrag(e, it));
            return it;
          }
          function count(b) { return b.querySelectorAll('.gitem').length; }
          function placeInto(b, it) {
            it = it || selected || pool.querySelector('.gitem');
            if (!it) return;
            if (count(b) >= n) { M.shake(b); M.toast(`Aquesta cistella ja en té ${n}!`); return; }
            b.querySelector('.dbasket-in').append(it);
            it.classList.remove('sel'); selected = null;
            b.querySelector('.bcount').textContent = `${count(b)} / ${n}`;
            b.classList.toggle('full', count(b) === n);
            M.bounce(b);
            placed = bs.reduce((s, x) => s + count(x), 0);
            if (placed === total) allPlaced();
          }
          function startDrag(e, it) {
            if (it.closest('.dbasket')) { // treure'l de la cistella
              e.preventDefault();
              const b = it.closest('.dbasket');
              pool.append(it); b.querySelector('.bcount').textContent = `${count(b)} / ${n}`; b.classList.remove('full');
              return;
            }
            const sx = e.clientX, sy = e.clientY;
            let ghost = null, moved = false;
            it.setPointerCapture(e.pointerId);
            const move = ev => {
              if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) {
                moved = true;
                ghost = h('div', { class: 'ghost' }, item); document.body.append(ghost);
                it.classList.add('dragging');
              }
              if (ghost) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; ev.preventDefault(); }
            };
            const up = ev => {
              it.removeEventListener('pointermove', move); it.removeEventListener('pointerup', up); it.removeEventListener('pointercancel', up);
              if (!moved) { // toc
                M.$$('.gitem.sel', area).forEach(x => x.classList.remove('sel'));
                it.classList.add('sel'); selected = it; return;
              }
              ghost.remove(); it.classList.remove('dragging');
              const target = document.elementFromPoint(ev.clientX, ev.clientY);
              const b = target && target.closest('.dbasket');
              if (b && area.contains(b)) placeInto(b, it);
            };
            it.addEventListener('pointermove', move); it.addEventListener('pointerup', up); it.addEventListener('pointercancel', up);
          }
          function allPlaced() {
            pool.remove();
            area.append(task);
            bs.forEach((b, i) => b.append(h('span', { class: 'skip' }, String((i + 1) * n))));
            task.innerHTML = '';
            const kp = M.keypad(v => {
              if (v === total) {
                M.record(k, n, true, true);
                task.innerHTML = '';
                task.append(h('div', { class: 'big-eq pop' }, `${k} grups de ${n} → ${k} × ${n} = ${total}`));
                round++;
                setTimeout(() => {
                  if (round < ROUNDS) play();
                  else { M.logSession('grups', ROUNDS, errors); M.finish(area, { stars: errors === 0 ? 3 : errors <= 2 ? 2 : 1, again: () => self.onStart(area, tables) }); }
                }, 1800);
              } else { errors++; M.shake(task); M.toast('Compta de ' + n + ' en ' + n + ': mira els números de sota les cistelles!'); kp.clear(); }
            });
            task.append(h('p', null, `Has fet ${k} grups de ${n}. Quantes ${item} hi ha en total?`), h('div', { class: 'q small' }, kp.display), kp.el);
          }
        }
        play();
      }
    });
  };

  /* ---------- Taula amb forats ---------- */
  M.games.forats = function (main) {
    gameShell(main, 'forats', {
      onStart(area, tables) {
        let round = 0, errors = 0, ok = 0;
        const ROUNDS = Math.min(3, Math.max(2, tables.length)), self = this;
        const order = M.shuffle(tables);
        function play() {
          area.innerHTML = '';
          const n = order[round % order.length];
          const holes = new Set(M.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 5));
          let current = null;
          const rows = {};
          const grid = h('div', { class: 'tgrid' });
          M.TAULES.forEach(i => {
            const val = h('span', { class: 'tval' }, holes.has(i) ? '?' : String(n * i));
            const r = h('button', { class: 'trow' + (holes.has(i) ? ' hole' : ''), type: 'button', disabled: !holes.has(i), onclick: () => select(i) }, h('span', null, `${n} × ${i} =`), val);
            rows[i] = { r, val }; grid.append(r);
          });
          const hintSlot = h('div', { class: 'hint-slot' });
          const kp = M.keypad(check);
          area.append(h('p', { class: 'center muted' }, `La taula ${M.del(n)} · ronda ${round + 1} de ${ROUNDS}`), grid, hintSlot, h('div', { class: 'kp-dock' }, kp.el));
          function select(i) {
            if (current != null && holes.has(current) && rows[current].val === kp.display) {
              const s = h('span', { class: 'tval' }, '?'); kp.display.replaceWith(s); rows[current].val = s;
            }
            current = i; kp.clear(); hintSlot.innerHTML = '';
            Object.values(rows).forEach(x => x.r.classList.remove('sel'));
            rows[i].r.classList.add('sel');
            rows[i].val.replaceWith(kp.display); rows[i].val = kp.display;
            if (rows[i].r.isConnected && round + i > 0) rows[i].r.scrollIntoView({ block: 'center', behavior: 'smooth' });
          }
          function check(v) {
            if (current == null) return;
            const i = current, R = rows[i];
            if (v === n * i) {
              M.record(n, i, true, false); ok++;
              const span = h('span', { class: 'tval' }, String(v));
              R.val.replaceWith(span); R.val = span;
              R.r.classList.remove('sel', 'hole'); R.r.classList.add('good'); R.r.disabled = true; M.bounce(R.r);
              holes.delete(i); hintSlot.innerHTML = '';
              if (!holes.size) {
                round++;
                setTimeout(() => {
                  if (round < ROUNDS) play();
                  else { M.logSession('forats', ok, errors); M.finish(area, { stars: errors === 0 ? 3 : errors <= 3 ? 2 : 1, again: () => self.onStart(area, tables) }); }
                }, 800);
              } else select([...holes].sort((a, b) => a - b)[0]);
            } else {
              errors++; M.record(n, i, false); M.shake(R.r); kp.clear();
              hintSlot.innerHTML = ''; hintSlot.append(h('p', { class: 'muted small center' }, `Pista: el de dalt més ${n}, o el de sota menys ${n}.`), M.hintCard(n, i, { showArray: false }));
            }
          }
          select([...holes].sort((a, b) => a - b)[0]);
        }
        play();
      }
    });
  };

  /* ---------- Caça l'error ---------- */
  M.games.errors = function (main) {
    gameShell(main, 'errors', {
      onStart(area, tables) {
        let round = 0, score = 0, totalErr = 0;
        const ROUNDS = 3, self = this;
        function play() {
          area.innerHTML = '';
          const n = M.pick(tables);
          const nErr = M.rand(2, 3);
          const bad = new Set(M.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, nErr));
          const shown = {};
          M.TAULES.forEach(i => {
            let v = n * i;
            if (bad.has(i)) {
              const opts = [v + 1, v - 1, v + 2, v + n, v - n, v + 10, v - 10].filter(x => x >= 0 && x !== v);
              const sw = String(v).length === 2 ? +(String(v)[1] + String(v)[0]) : null;
              if (sw && sw !== v) opts.push(sw, sw);
              v = M.pick(opts);
            }
            shown[i] = v;
          });
          const marked = new Set();
          const grid = h('div', { class: 'tgrid' });
          const rows = {};
          M.TAULES.forEach(i => {
            const r = h('button', { class: 'trow', type: 'button', 'aria-pressed': 'false', onclick: () => { marked.has(i) ? marked.delete(i) : marked.add(i); r.classList.toggle('marked'); r.setAttribute('aria-pressed', marked.has(i)); } },
              h('span', null, `${n} × ${i} =`), h('span', { class: 'tval' }, String(shown[i])));
            rows[i] = r; grid.append(r);
          });
          const btn = h('button', { class: 'btn btn-primary wide', type: 'button' }, '🔍 Comprova');
          area.append(h('p', { class: 'center muted' }, `Ronda ${round + 1} de ${ROUNDS} · Hi ha ${nErr} errors amagats a la taula ${M.del(n)}. Toca'ls!`), grid, btn);
          btn.onclick = () => {
            let found = 0, wrongMarks = 0;
            M.TAULES.forEach(i => {
              const r = rows[i]; r.disabled = true;
              if (bad.has(i)) {
                r.querySelector('.tval').innerHTML = `<s>${shown[i]}</s> ${n * i}`;
                if (marked.has(i)) { found++; r.classList.remove('marked'); r.classList.add('good'); } else r.classList.add('missed-row');
              } else if (marked.has(i)) { wrongMarks++; r.classList.add('wrong-mark'); }
            });
            score += Math.max(0, found - wrongMarks); totalErr += nErr;
            btn.textContent = round + 1 < ROUNDS ? 'Següent →' : 'Acaba';
            area.insertBefore(h('div', { class: 'feedback ' + (found === nErr && !wrongMarks ? 'good' : 'bad') },
              found === nErr && !wrongMarks ? 'Els has trobat tots! Ets un bon detectiu 🕵️' : `N'has trobat ${found} de ${nErr}.${wrongMarks ? ' Alguna que has marcat era correcta.' : ''}`), btn);
            btn.onclick = () => {
              round++;
              if (round < ROUNDS) play();
              else { const r = score / totalErr; M.logSession('errors', score, totalErr - score); M.finish(area, { stars: r >= 0.95 ? 3 : r >= 0.6 ? 2 : 1, again: () => self.onStart(area, tables) }); }
            };
          };
        }
        play();
      }
    });
  };

  /* ---------- Problemes de la vida real ---------- */
  const PROB = [
    { n: 1, e: '🦄', q: k => `Al bosc màgic hi ha ${k} unicorns. Cada unicorn té 1 banya. Quantes banyes hi ha?` },
    { n: 2, e: '🚲', q: k => `Hi ha ${k} bicicletes aparcades a l'escola. Cada bicicleta té 2 rodes. Quantes rodes hi ha?` },
    { n: 2, e: '🧦', q: k => `A l'estenedor hi ha ${k} parells de mitjons. Quants mitjons hi ha?` },
    { n: 3, e: '☘️', q: k => `Has trobat ${k} trèvols. Cada trèvol té 3 fulles. Quantes fulles hi ha?` },
    { n: 3, e: '🍦', q: k => `Compres ${k} gelats de 3 boles. Quantes boles de gelat hi ha?` },
    { n: 4, e: '🐱', q: k => `Al jardí hi ha ${k} gats. Cada gat té 4 potes. Quantes potes hi ha?` },
    { n: 4, e: '🚗', q: k => `Al pàrquing hi ha ${k} cotxes. Cada cotxe té 4 rodes. Quantes rodes hi ha?` },
    { n: 4, e: '🪑', q: k => `A la classe hi ha ${k} taules i a cada taula seuen 4 nens. Quants nens hi ha?` },
    { n: 5, e: '✋', q: k => `${k} amics aixequen una mà cadascun. Quants dits hi ha enlaire?` },
    { n: 5, e: '🖍️', q: k => `Tens ${k} capses de 5 ceres. Quantes ceres tens?` },
    { n: 6, e: '🥚', q: k => `Tens ${k} capses d'ous. A cada capsa hi ha 6 ous. Quants ous tens?` },
    { n: 6, e: '🐞', q: k => `Sobre una fulla hi ha ${k} marietes. Cada marieta té 6 potes. Quantes potes hi ha?` },
    { n: 6, e: '🧃', q: k => `Compres ${k} paquets de 6 sucs. Quants sucs tens?` },
    { n: 7, e: '📅', q: k => `Les vacances duren ${k} setmanes. Cada setmana té 7 dies. Quants dies de vacances són?` },
    { n: 7, e: '🌈', q: k => `Veus ${k} arcs de Sant Martí. Cadascun té 7 colors. Quants colors hi ha en total?` },
    { n: 8, e: '🐙', q: k => `A l'aquari hi ha ${k} pops. Cada pop té 8 braços. Quants braços hi ha?` },
    { n: 8, e: '🕷️', q: k => `A la teranyina hi ha ${k} aranyes. Cada aranya té 8 potes. Quantes potes hi ha?` },
    { n: 9, e: '#️⃣', q: k => `Dibuixes ${k} taulers de tres en ratlla. Cada tauler té 9 caselles. Quantes caselles hi ha?` },
    { n: 9, e: '🃏', q: k => `Tens ${k} sobres de cromos. A cada sobre hi ha 9 cromos. Quants cromos tens?` },
    { n: 10, e: '🙌', q: k => `${k} nens piquen de mans. Cada nen té 10 dits. Quants dits hi ha?` },
    { n: 10, e: '💶', q: k => `Tens ${k} bitllets de 10 €. Quants euros tens?` }
  ];
  M.games.problemes = function (main) {
    gameShell(main, 'problemes', {
      exclude: [0], onStart(area, tables) {
        const pool = PROB.filter(p => tables.includes(p.n));
        const list = pool.length ? pool : PROB.filter(p => p.n === 2);
        let i = 0, first = 0;
        const N = 6, self = this;
        const bag = M.shuffle([...list, ...list, ...list]).slice(0, N);
        function play() {
          area.innerHTML = '';
          if (i >= N) { M.logSession('problemes', first, N - first); M.finish(area, { stars: first >= 6 ? 3 : first >= 4 ? 2 : 1, lines: [`${first} de ${N} a la primera.`], again: () => self.onStart(area, tables) }); return; }
          const P = bag[i];
          const k = M.rand(2, P.n >= 8 ? 6 : 9);
          let tries = 0, helped = false;
          const pic = h('div', { class: 'prob-pic', 'aria-hidden': 'true' }, Array.from({ length: k }, () => h('span', null, P.e)));
          const help = h('button', { class: 'btn btn-soft btn-sm', type: 'button', onclick: () => {
            helped = true; help.disabled = true;
            pic.classList.add('counted');
            M.$$('span', pic).forEach((s, j) => s.append(h('small', null, String((j + 1) * P.n))));
          } }, '🔍 Ajuda’m a comptar');
          const fb = h('div', { class: 'feedback', 'aria-live': 'polite' });
          const hintSlot = h('div', { class: 'hint-slot' });
          const kp = M.keypad(v => {
            if (v === k * P.n) {
              if (!tries) { M.record(k, P.n, true, helped); if (!helped) first++; }
              fb.className = 'feedback good'; fb.textContent = `${M.pick(PRAISE)} ${k} × ${P.n} = ${k * P.n}`;
              kp.disabled = true; i++; setTimeout(play, 1500);
            } else {
              tries++; M.shake(card);
              if (tries === 1) { M.record(k, P.n, false); fb.className = 'feedback bad'; fb.textContent = `Pensa-hi: són ${k} grups de ${P.n}. Quina multiplicació és?`; hintSlot.append(M.hintCard(k, P.n)); kp.clear(); }
              else { fb.className = 'feedback bad'; fb.textContent = `La resposta és ${k} × ${P.n} = ${k * P.n}.`; kp.disabled = true; i++; const nx = h('button', { class: 'btn btn-primary', type: 'button', onclick: play }, 'Continua →'); kp.el.replaceWith(nx); }
            }
          }, { maxLen: 3 });
          const card = h('div', { class: 'card prob' },
            h('div', { class: 'q-meta' }, h('span', null, `Problema ${i + 1} de ${N}`), help),
            h('p', { class: 'prob-text' }, P.q(k)), pic,
            h('div', { class: 'q small' }, h('span', null, 'Resposta: '), kp.display), fb, hintSlot, kp.el);
          area.append(card);
        }
        play();
      }
    });
  };

  /* ---------- Rutes ---------- */
  M.routes.jocs = function (main) {
    main.append(M.pageHead('Jocs', { back: null, sub: 'Tria un joc. A cada joc pots escollir les taules.', emoji: '🎮' }));
    main.append(h('div', { class: 'cards-list' }, M.JOCS.map(j => h('a', { class: 'big-card', href: j.id === 'repas' ? '#/repas' : '#/joc/' + j.id, style: { '--c': j.c } },
      h('span', { class: 'bc-emoji' }, j.e), h('span', { class: 'bc-txt' }, h('b', null, j.t), h('small', null, j.d)), h('span', { class: 'bc-go' }, '›')))));
  };
  M.routes.joc = function (main, parts) {
    const g = M.games[parts[0]];
    if (!g) return M.go('jocs');
    g(main);
  };
})(window.M);
