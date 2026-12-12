/* Taules en joc · pantalles principals i arrencada */
'use strict';
(function (M) {
  const { h } = M;

  /* Editor de perfil (nom + avatar) */
  M.editProfile = async function (p, isNew) {
    let av = p.avatar;
    const name = h('input', { class: 'input', maxlength: 20, value: p.name || '', placeholder: 'Nom', id: 'nomPerfil', autocomplete: 'off' });
    const grid = h('div', { class: 'av-grid', role: 'group', 'aria-labelledby': 'triaAnimal' });
    const paint = () => { grid.innerHTML = ''; M.AVATARS.forEach(a => grid.append(h('button', { class: 'av' + (a === av ? ' on' : ''), type: 'button', 'aria-label': 'Avatar ' + a, 'aria-pressed': a === av ? 'true' : 'false', onclick: () => { av = a; paint(); } }, a))); };
    paint();
    const ok = await M.modal(h('div', null, h('h2', null, isNew ? 'Nou jugador' : 'Edita el perfil'), h('label', { class: 'lbl', for: 'nomPerfil' }, 'Com et dius?'), name, h('p', { class: 'lbl', id: 'triaAnimal' }, 'Tria el teu animal'), grid),
      { buttons: [{ label: 'Cancel·la', value: false }, { label: isNew ? 'Crea' : 'Desa', value: true, primary: true }] });
    if (!ok) return false;
    const nm = name.value.trim();
    if (!nm) { M.toast('Cal escriure un nom'); return false; }
    p.name = nm.slice(0, 20); p.avatar = av; p.nameAt = Date.now();
    return true;
  };

  /* ---------- Qui juga? ---------- */
  M.routes.perfils = function (main) {
    const ps = M.state.profiles;
    if (!ps.length) {
      main.append(h('div', { class: 'welcome' },
        h('div', { class: 'welcome-art', 'aria-hidden': 'true' }, M.AMICS.slice(2, 9).map((a, i) => h('span', { style: { animationDelay: i * 0.15 + 's' } }, a.e))),
        h('h1', null, 'Taules en joc'),
        h('p', null, 'Entén les taules de multiplicar amb grups, salts, trucs i jocs. I descobreix maneres de multiplicar que potser no coneixies!'),
        h('button', { class: 'btn btn-primary btn-lg', type: 'button', onclick: create }, 'Comencem! →'),
        h('p', { class: 'muted small' }, 'Tot es guarda en aquest aparell. No cal internet ni cap compte.'),
        M.nuvol && M.nuvol.available ? h('p', { class: 'muted small' }, 'Ja teniu un compte de família? Entreu-hi a la ', h('a', { href: '#/pares' }, 'zona de pares'), ' i apareixeran els vostres infants.') : null));
    } else {
      main.append(h('h1', { class: 'center who-title' }, 'Qui juga avui?'),
        h('div', { class: 'players' }, ps.map(p => h('button', { class: 'player', type: 'button', onclick: () => { M.state.active = p.id; M.save(); M.go('inici'); } },
          h('span', { class: 'pl-av' }, p.avatar), h('b', null, p.name), h('small', null, '★ ' + p.stars))),
          h('button', { class: 'player add', type: 'button', onclick: create }, h('span', { class: 'pl-av' }, '＋'), h('b', null, 'Nou jugador'))));
    }
    main.append(h('a', { class: 'parents-link', href: '#/pares' }, '👪 Zona de pares'));
    async function create() {
      const p = M.newProfile('', M.pick(M.AVATARS));
      if (await M.editProfile(p, true)) { M.state.profiles.push(p); M.state.active = p.id; M.save(); M.go('inici'); }
    }
  };

  /* ---------- Inici ---------- */
  M.routes.inici = function (main) {
    const p = M.me();
    // proposta del dia: la taula menys dominada entre les ja començades, o la següent sense començar
    const started = M.studiedTables(p);
    // per repassar: la taula estudiada que menys domina; nova: la primera no estudiada per ordre numèric
    const review = started.filter(n => M.tableMastery(n, p) < 0.85).sort((a, b) => M.tableMastery(a, p) - M.tableMastery(b, p))[0];
    const fresh = M.TAULES.find(n => !started.includes(n));
    const sugCard = (n, label, tab) => h('a', { class: 'suggest', href: `#/taula/${n}/${tab}`, style: { '--c': M.color(n) } },
      h('span', { class: 'sg-n' }, String(n)), h('span', null, h('small', null, label), h('b', null, `La taula ${M.del(n)}`)), h('span', { class: 'sg-e' }, M.AMICS[n].e));
    const suggestions = [];
    if (fresh != null) suggestions.push(sugCard(fresh, started.length ? 'Taula nova per descobrir' : 'Comença per', 'entendre'));
    if (review != null) suggestions.push(sugCard(review, 'Per repassar', 'practica'));
    if (!suggestions.length) suggestions.push(h('div', { class: 'suggest done-all' }, h('span', { class: 'sg-n' }, '🏆'), h('span', null, h('small', null, 'Les has estudiat totes!'), h('b', null, 'Fes el repàs i els jocs'))));
    const toNext = M.ESTRELLES_PER_ADHESIU - (p.stars % M.ESTRELLES_PER_ADHESIU);

    main.append(
      h('div', { class: 'hello' },
        h('div', null, h('h1', null, `Hola, ${p.name}!`), h('p', { class: 'muted' }, M.pick(['Quina taula descobrim avui?', 'Preparat per a una aventura?', 'Cada dia una mica i seràs un crac!']))),
        h('a', { class: 'sticker-progress', href: '#/album', 'aria-label': 'Àlbum' }, h('span', null, '🎁'), h('small', null, `${toNext} ★ per al proper adhesiu`))),
      h('a', { class: 'cta', href: '#/repas' },
        h('span', { class: 'cta-emoji' }, '🧠'),
        h('span', null, h('b', null, 'Repàs intel·ligent'), h('small', null, started.length ? `De les taules que has estudiat: ${started.join(', ')}` : 'Primer estudia alguna taula')),
        h('span', { class: 'cta-go' }, '▶')),
      h('h2', { class: 'sec small-sec' }, 'Avui et proposo'),
      h('div', { class: 'suggests' }, suggestions),
      h('h2', { class: 'sec' }, 'Les taules'),
      h('div', { class: 'tables' }, M.TAULES.map(n => {
        const st = M.tableStars(n, p);
        return h('a', { class: 'ttile' + (started.includes(n) ? ' studied' : ''), href: `#/taula/${n}`, style: { '--c': M.color(n) }, title: started.includes(n) ? 'Estudiada' : null },
          h('span', { class: 'tt-e', 'aria-hidden': 'true' }, M.AMICS[n].e),
          h('span', { class: 'tt-n' }, String(n)),
          h('span', { class: 'tt-s', 'aria-label': st + ' estrelles' }, [1, 2, 3].map(i => h('i', { class: i <= st ? 'on' : '' }, '★'))));
      })),
      h('div', { class: 'sec-row' }, h('h2', { class: 'sec' }, "Caixa d'eines"), h('a', { href: '#/eines' }, 'Totes →')),
      h('div', { class: 'hscroll' }, M.EINES.map(t => h('a', { class: 'mini', href: '#/eina/' + t.id, style: { '--c': t.c } }, h('span', null, t.e), h('b', null, t.t)))),
      h('div', { class: 'sec-row' }, h('h2', { class: 'sec' }, 'Jocs'), h('a', { href: '#/jocs' }, 'Tots →')),
      h('div', { class: 'hscroll' }, M.JOCS.filter(j => j.id !== 'repas').map(j => h('a', { class: 'mini', href: '#/joc/' + j.id, style: { '--c': j.c } }, h('span', null, j.e), h('b', null, j.t)))));
  };

  /* ---------- Àlbum d'adhesius ---------- */
  M.routes.album = function (main) {
    const p = M.me();
    const toNext = M.ESTRELLES_PER_ADHESIU - (p.stars % M.ESTRELLES_PER_ADHESIU);
    main.append(M.pageHead("L'àlbum", { back: null, emoji: '⭐', sub: `Tens ${p.stars} estrelles. Cada ${M.ESTRELLES_PER_ADHESIU} estrelles guanyes un adhesiu.` }));
    main.append(h('div', { class: 'card' },
      h('div', { class: 'progress big' }, h('i', { style: { width: (100 * (M.ESTRELLES_PER_ADHESIU - toNext) / M.ESTRELLES_PER_ADHESIU) + '%' } })),
      h('p', { class: 'center small muted' }, p.stickers.length >= M.ADHESIUS.length ? 'Has completat l’àlbum! 🏆' : `Et falten ${toNext} ★ per al proper adhesiu.`)));
    main.append(h('div', { class: 'album' }, M.ADHESIUS.map((s, i) => {
      const have = p.stickers.includes(s);
      return h('div', { class: 'stk' + (have ? ' have' : '') + (p.newSticker === s ? ' fresh' : '') }, have ? s : h('span', null, String(i + 1)));
    })));
    main.append(h('p', { class: 'center muted small' }, 'Les estrelles es guanyen practicant, jugant i fent el repàs.'));
    if (p.newSticker) { p.newSticker = null; M.saveSoon(); }
  };

  /* ---------- Arrencada ---------- */
  function boot() {
    if (M.state.active && !M.me()) M.state.active = null;
    M.$('#who').addEventListener('click', () => M.go('perfils'));
    M.start();
    // Mode aplicació (només quan es publica a internet: amb file:// no funciona i no cal)
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/claudeusercontent|claude\.ai/.test(location.hostname)) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.M);
