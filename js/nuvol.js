/* Taules en joc · compte de família: guarda el progrés dels infants al núvol (Firebase)
   i el comparteix entre els aparells de la família.
   - Només hi entren els pares (correu i contrasenya, o Google). Els infants no tenen compte.
   - Primer sempre es desa en aquest aparell; quan hi ha connexió, es combina amb el núvol.
   - Si no hi ha configuració (js/nuvol-config.js), no es carrega res i tot funciona com abans. */
'use strict';
(function (M) {
  const { h } = M;
  const CFG = window.NUVOL_CONFIG || {};
  const FB = CFG.firebase && CFG.firebase.apiKey ? CFG.firebase : null;
  const SDK = 'https://www.gstatic.com/firebasejs/13.5.0/';
  const ESPERA = 15000; // es sincronitza com a molt uns 15 s després de cada canvi

  const N = M.nuvol = { available: !!FB, user: null, status: 'off', last: 0, error: '' };
  let api = null, loading = null, syncing = null, again = false, timer = null, quiet = false;
  const listeners = new Set();
  const notify = () => listeners.forEach(fn => { try { fn(); } catch (e) { /* res */ } });

  /* ---------- Missatges d'error en català ---------- */
  const ERRORS = {
    'auth/invalid-email': 'El correu no és correcte.',
    'auth/missing-email': 'Escriu el correu.',
    'auth/missing-password': 'Escriu la contrasenya.',
    'auth/weak-password': 'La contrasenya ha de tenir almenys 6 caràcters.',
    'auth/password-does-not-meet-requirements': 'La contrasenya és massa senzilla.',
    'auth/email-already-in-use': 'Ja hi ha un compte amb aquest correu. Prova «Entra».',
    'auth/invalid-credential': 'El correu o la contrasenya no són correctes.',
    'auth/invalid-login-credentials': 'El correu o la contrasenya no són correctes.',
    'auth/wrong-password': 'La contrasenya no és correcta.',
    'auth/user-not-found': 'No hi ha cap compte amb aquest correu.',
    'auth/too-many-requests': 'Massa intents seguits. Espera una estona i torna-hi.',
    'auth/network-request-failed': 'No hi ha connexió a internet.',
    'auth/popup-closed-by-user': 'S’ha tancat la finestra abans d’acabar.',
    'auth/cancelled-popup-request': 'S’ha tancat la finestra abans d’acabar.',
    'auth/popup-blocked': 'El navegador ha bloquejat la finestra de Google. Permet les finestres emergents o entra amb correu.',
    'auth/unauthorized-domain': 'Aquesta adreça web no està autoritzada al projecte de Firebase (mira la guia, pas 3).',
    'auth/operation-not-allowed': 'Aquest tipus d’entrada no està activat al projecte de Firebase (mira la guia, pas 2).',
    'auth/requires-recent-login': 'Per seguretat, cal tornar a entrar abans de fer això.',
    'permission-denied': 'El núvol no ha deixat desar les dades (revisa les regles de seguretat, guia pas 4).',
    'unavailable': 'No hi ha connexió amb el núvol ara mateix.'
  };
  const msg = e => ERRORS[e && e.code] || (e && e.code && e.code.startsWith('auth/') ? 'No s’ha pogut fer (' + e.code.slice(5) + ').' : 'Hi ha hagut un problema amb el núvol.');
  const offline = e => !navigator.onLine || (e && (e.code === 'unavailable' || e.code === 'auth/network-request-failed' || e.name === 'TypeError'));

  /* ---------- Càrrega de Firebase (només quan cal) ---------- */
  function load() {
    if (!FB) return Promise.reject(new Error('Sense configuració'));
    if (api) return Promise.resolve(api);
    if (loading) return loading;
    loading = (async () => {
      const [app, auth, fs] = await Promise.all(['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(f => import(SDK + f)));
      const fapp = app.initializeApp(FB);
      const a = auth.getAuth(fapp);
      a.languageCode = 'ca';
      const db = fs.getFirestore(fapp);
      if (window.NUVOL_EMULADOR) { // només per a proves locals
        auth.connectAuthEmulator(a, 'http://127.0.0.1:9099', { disableWarnings: true });
        fs.connectFirestoreEmulator(db, '127.0.0.1', 8080);
      }
      api = { auth, fs, a, db };
      await a.authStateReady();
      setUser(a.currentUser);
      auth.onAuthStateChanged(a, setUser);
      return api;
    })();
    loading.catch(() => { loading = null; });
    return loading;
  }

  function setUser(u) {
    const before = N.user && N.user.uid;
    N.user = u ? { uid: u.uid, email: u.email || '', google: (u.providerData || []).some(p => p.providerId === 'google.com') } : null;
    if (u && (!M.state.cloud || M.state.cloud.uid !== u.uid)) {
      M.state.cloud = { uid: u.uid, email: u.email || '', first: true };
      quietSave();
    } else if (!u && M.state.cloud && api) {
      M.state.cloud = null; quietSave(); N.status = 'off';
    }
    if (u && before !== u.uid) N.sync();
    notify();
  }

  /* ---------- Desar: cada canvi local programa una sincronització ---------- */
  const rawSave = M.save;
  M.save = function () {
    const r = rawSave();
    if (!quiet && N.user) schedule();
    return r;
  };
  function quietSave() { quiet = true; try { rawSave(); } finally { quiet = false; } }
  function schedule(ms = ESPERA) { clearTimeout(timer); timer = setTimeout(() => N.sync(), ms); }

  const norm = s => String(s || '').trim().toLocaleLowerCase('ca');
  const forCloud = p => { const c = Object.assign({}, p); delete c.newSticker; return JSON.stringify(c); };

  /* ---------- Sincronització ---------- */
  N.sync = function () {
    if (!N.user || !api) return Promise.resolve(false);
    if (syncing) { again = true; return syncing; }
    clearTimeout(timer);
    N.status = 'syncing'; notify();
    syncing = doSync().then(() => {
      N.status = 'ok'; N.error = ''; N.last = Date.now(); return true;
    }, e => {
      console.warn('Sincronització', e);
      N.status = offline(e) ? 'offline' : 'error'; N.error = offline(e) ? '' : msg(e);
      return false;
    }).finally(() => {
      syncing = null; notify();
      if (again) { again = false; schedule(1000); }
    });
    return syncing;
  };

  async function doSync() {
    const { fs, db } = api;
    const uid = N.user.uid;
    const st = M.state;
    st.deleted = st.deleted || {};
    const col = fs.collection(db, 'families', uid, 'nens');
    const snap = await fs.getDocs(col);
    if (!N.user || N.user.uid !== uid) return; // ha sortit mentrestant
    const remote = {};
    snap.forEach(d => { remote[d.id] = d.data(); });
    let changed = false;

    // 1. Portem el que hi ha al núvol i ho combinem amb el que hi ha aquí
    for (const [id, r] of Object.entries(remote)) {
      if (r.deleted) {
        if (st.profiles.some(p => p.id === id)) { st.profiles = st.profiles.filter(p => p.id !== id); changed = true; }
        st.deleted[id] = st.deleted[id] || Date.now();
        continue;
      }
      if (st.deleted[id]) continue; // eliminat aquí: més avall ho marquem al núvol
      let inc;
      try { inc = M.sanitizeProfile(JSON.parse(r.data)); inc.id = id; } catch (e) { continue; }
      let cur = st.profiles.find(p => p.id === id);
      // primer cop en aquest aparell: si ja hi havia un infant amb el mateix nom, és el mateix
      if (!cur && st.cloud && st.cloud.first) {
        cur = st.profiles.find(p => !remote[p.id] && norm(p.name) === norm(inc.name));
        if (cur) { if (st.active === cur.id) st.active = id; cur.id = id; }
      }
      if (cur) {
        const before = JSON.stringify(cur);
        M.mergeProfile(cur, inc);
        if (JSON.stringify(cur) !== before) changed = true;
      } else { st.profiles.push(inc); changed = true; }
    }

    // 2. Pugem el que ha canviat aquí
    const writes = [];
    for (const p of st.profiles) {
      const data = forCloud(p);
      if (!remote[p.id] || remote[p.id].data !== data) writes.push(fs.setDoc(fs.doc(col, p.id), { data, deleted: false, at: fs.serverTimestamp() }));
    }
    for (const id of Object.keys(st.deleted)) {
      if (remote[id] && !remote[id].deleted) writes.push(fs.setDoc(fs.doc(col, id), { data: '', deleted: true, at: fs.serverTimestamp() }));
      else if (!remote[id] && Date.now() - st.deleted[id] > 400 * 86400000) delete st.deleted[id];
    }
    await Promise.all(writes);

    if (st.cloud) st.cloud.first = false;
    if (st.active && !st.profiles.some(p => p.id === st.active)) st.active = null;
    quietSave();
    if (changed) refreshScreen();
  }

  // si s'han rebut canvis, actualitzem la pantalla (mai a mig joc)
  function refreshScreen() {
    M.updateTop && M.updateTop();
    if (M.route === 'pares') { if (M._dash && M._dash.refresh) M._dash.refresh(); }
    else if (['perfils', 'inici', 'album'].includes(M.route)) M.go(!M.me() ? 'perfils' : M.route);
  }

  /* ---------- Entrar, sortir i esborrar ---------- */
  N.signIn = async function (how, email, pass) {
    const { auth, a } = await load();
    if (how === 'google') return auth.signInWithPopup(a, new auth.GoogleAuthProvider());
    if (how === 'nou') return auth.createUserWithEmailAndPassword(a, email, pass);
    return auth.signInWithEmailAndPassword(a, email, pass);
  };
  N.resetPassword = async function (email) {
    const { auth, a } = await load();
    return auth.sendPasswordResetEmail(a, email);
  };
  N.signOut = async function (keepHere) {
    if (!api) return;
    await N.sync().catch(() => {});
    await api.auth.signOut(api.a);
    M.state.cloud = null;
    if (!keepHere) { M.state.profiles = []; M.state.active = null; M.state.deleted = {}; }
    quietSave();
    N.status = 'off'; notify();
  };
  async function reauth() {
    const { auth, a } = api;
    if (N.user.google) return auth.reauthenticateWithPopup(a.currentUser, new auth.GoogleAuthProvider());
    const inp = h('input', { class: 'input', type: 'password', autocomplete: 'current-password', 'aria-label': 'Contrasenya' });
    const ok = await M.modal(h('div', null, h('h2', null, 'Confirma que ets tu'), h('p', null, 'Escriu la contrasenya del compte ' + N.user.email + '.'), inp),
      { buttons: [{ label: 'Cancel·la', value: false }, { label: 'Continua', value: true, primary: true }] });
    if (!ok) throw { code: 'cancel' };
    return auth.reauthenticateWithCredential(a.currentUser, auth.EmailAuthProvider.credential(N.user.email, inp.value));
  }
  N.deleteAccount = async function () {
    const { auth, fs, db, a } = api;
    const uid = N.user.uid;
    // primer comprovem que es pot esborrar l'usuari (pot demanar tornar a entrar)
    try { await reauth(); } catch (e) { if (e && e.code === 'cancel') return false; throw e; }
    const snap = await fs.getDocs(fs.collection(db, 'families', uid, 'nens'));
    await Promise.all(snap.docs.map(d => fs.deleteDoc(d.ref)));
    await auth.deleteUser(a.currentUser);
    M.state.cloud = null; M.state.deleted = {};
    quietSave();
    N.status = 'off'; notify();
    return true;
  };

  /* ---------- Targeta de la zona de pares ---------- */
  N.card = function () {
    const box = h('div', { class: 'card cloud-card' });
    const paint = () => {
      if (!box.isConnected && box.dataset.painted) { listeners.delete(paint); return; }
      box.dataset.painted = '1';
      box.innerHTML = '';
      box.append(h('h3', null, '☁️ Compte de família'));
      if (M.state.cloud && !N.user) {
        box.append(h('p', { class: 'muted small' }, N.status === 'offline' ? 'Sense connexió. El progrés es desa en aquest aparell i s’enviarà quan n’hi hagi.' : 'Connectant amb el compte ' + (M.state.cloud.email || '') + '…'));
        if (N.status === 'offline') box.append(h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { N.status = 'connecting'; paint(); start(); } }, 'Torna-ho a provar'));
        return;
      }
      if (N.user) return box.append(...linked());
      box.append(...loginForm());
    };
    listeners.add(paint);
    paint();
    return box;
  };

  function statusLine() {
    const t = N.last ? new Date(N.last).toLocaleTimeString('ca-ES', { hour: '2-digit', minute: '2-digit' }) : '';
    const txt = { syncing: '🔄 Sincronitzant…', ok: '✅ Tot desat al núvol' + (t ? ' (' + t + ')' : ''), offline: '📴 Sense connexió: es desarà quan n’hi hagi.', error: '⚠️ ' + N.error }[N.status] || '';
    return h('p', { class: 'small cloud-status ' + N.status }, txt);
  }

  function linked() {
    return [
      h('p', { class: 'small' }, 'Connectat com a ', h('b', null, N.user.email || 'compte de Google'), '. Tots els aparells on entreu amb aquest compte comparteixen els infants i el seu progrés.'),
      statusLine(),
      h('div', { class: 'row-btns' },
        h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => N.sync() }, '🔄 Sincronitza ara'),
        h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: askSignOut }, 'Surt del compte')),
      h('details', { class: 'cloud-more' }, h('summary', null, 'Privacitat i esborrar el compte'),
        h('p', { class: 'small muted' }, 'Al núvol només hi ha el correu del compte i, de cada infant, el nom o sobrenom, l’animal i el progrés. ', h('a', { href: 'privacitat.html', target: '_blank', rel: 'noopener' }, 'Política de privacitat')),
        h('button', { class: 'btn btn-ghost btn-sm danger-text', type: 'button', onclick: askDelete }, '🗑 Esborra el compte i les dades del núvol'))
    ];
  }

  async function askSignOut() {
    const r = await M.modal(h('div', null, h('h2', null, 'Sortir del compte'), h('p', null, 'El progrés ja és al núvol. Vols deixar els infants també en aquest aparell?'),
      h('p', { class: 'muted small' }, 'Si és un aparell que no és vostre, treu-los.')),
      { buttons: [{ label: 'Cancel·la', value: null }, { label: 'Treu-los d’aquí', value: 'treu' }, { label: 'Deixa’ls aquí', value: 'deixa', primary: true }] });
    if (!r) return;
    await N.signOut(r === 'deixa');
    M.toast('Has sortit del compte');
    if (r === 'treu') M.go('pares?' + Date.now()); else M._dash && M._dash.refresh && M._dash.refresh();
    M.updateTop && M.updateTop();
  }

  async function askDelete() {
    const ok = await M.confirm('S’esborraran el compte i totes les dades dels infants que hi ha al núvol. En aquest aparell es queden, i podeu continuar sense compte. No es pot desfer.', 'Esborra-ho tot', 'Cancel·la', true);
    if (!ok) return;
    try { if (await N.deleteAccount()) M.modal(h('div', null, h('h2', null, 'Compte esborrat'), h('p', null, 'Ja no queda cap dada vostra al núvol. Els infants continuen en aquest aparell.'))); }
    catch (e) { M.modal(h('div', null, h('h2', null, 'No s’ha pogut esborrar'), h('p', null, msg(e)))); }
  }

  function loginForm() {
    const email = h('input', { class: 'input', type: 'email', autocomplete: 'email', placeholder: 'Correu del pare, la mare o tutor', 'aria-label': 'Correu' });
    const pass = h('input', { class: 'input', type: 'password', autocomplete: 'current-password', placeholder: 'Contrasenya (mínim 6 caràcters)', 'aria-label': 'Contrasenya' });
    const consent = h('input', { type: 'checkbox', id: 'cloudConsent' });
    const out = h('p', { class: 'small cloud-msg', role: 'status' });
    const busy = on => M.$$('button', form).forEach(b => { b.disabled = on; });
    const needConsent = () => { if (consent.checked) return true; out.textContent = 'Per crear el compte, marca primer la casella de sota.'; M.shake(consent.parentNode); return false; };
    async function go(how) {
      out.textContent = '';
      if (how !== 'entra' && !needConsent()) return;
      if (how !== 'google' && (!email.value.trim() || !pass.value)) { out.textContent = 'Escriu el correu i la contrasenya.'; return; }
      busy(true); out.textContent = 'Un moment…';
      try { await N.signIn(how, email.value.trim(), pass.value); out.textContent = ''; M.toast('Compte connectat ☁️'); }
      catch (e) { out.textContent = e && e.message === 'Sense configuració' ? 'Falta configurar Firebase.' : msg(e); }
      finally { busy(false); }
    }
    async function forgot() {
      if (!email.value.trim()) { out.textContent = 'Escriu primer el correu del compte.'; return; }
      try { await N.resetPassword(email.value.trim()); out.textContent = 'T’hem enviat un correu per triar una contrasenya nova. Mira també el correu brossa.'; }
      catch (e) { out.textContent = msg(e); }
    }
    const form = h('form', { class: 'stack', onsubmit: e => { e.preventDefault(); go('entra'); } },
      email, pass,
      h('div', { class: 'row-btns' },
        h('button', { class: 'btn btn-primary btn-sm', type: 'submit' }, 'Entra'),
        h('button', { class: 'btn btn-soft btn-sm', type: 'button', onclick: () => go('nou') }, 'Crea el compte'),
        h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => go('google') }, 'Entra amb Google')),
      h('label', { class: 'consent small', for: 'cloudConsent' }, consent,
        h('span', null, 'Soc el pare, la mare o tutor legal dels infants i accepto la ', h('a', { href: 'privacitat.html', target: '_blank', rel: 'noopener' }, 'política de privacitat'), '. (Cal per crear el compte.)')),
      out,
      h('button', { class: 'linkish small', type: 'button', onclick: forgot }, 'He oblidat la contrasenya'));
    return [
      h('p', { class: 'small' }, 'Guardeu el progrés dels infants al núvol i continueu des de qualsevol mòbil o tauleta. Només hi entren els adults: els infants no necessiten cap compte. Opcional.'),
      h('ol', { class: 'small cloud-steps' },
        h('li', null, h('b', null, 'Primer aparell: '), 'escriviu un correu i una contrasenya nova, marqueu la casella i premeu «Crea el compte». Els infants d’aquest aparell s’hi guarden.'),
        h('li', null, h('b', null, 'Altres aparells: '), 'el mateix correu i la mateixa contrasenya, i premeu «Entra». Hi apareixeran els mateixos infants.')),
      h('p', { class: 'muted small' }, '💡 Per als infants, n’hi ha prou amb un sobrenom. No cal el nom complet.'),
      form
    ];
  }

  /* ---------- Arrencada ---------- */
  function start() {
    load().catch(e => { console.warn('Núvol', e); N.status = 'offline'; notify(); });
  }
  if (FB) {
    // només carreguem Firebase si aquest aparell ja està connectat (o quan els pares ho demanin)
    if (M.state.cloud) start();
    addEventListener('online', () => { if (M.state.cloud) { if (api) N.sync(); else start(); } });
    document.addEventListener('visibilitychange', () => { if (N.user) N.sync(); });
  }
})(window.M);
