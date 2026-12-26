/* Smoke test (tools/ui_test.py runs it at 1280 px and at 390 px): every page address opens without errors, is not
   empty and doesn't scroll sideways, signed out (a roll, the Maker, a story, words, blocks, the album, the grown-up gate), then as a new member
   (the guest's two cubes move into the Cubby, so the 3D pages have a cube: Cubby, Maker, cube card, World with the
   send-out dialog), then as admin (every Admin tab). Python/JS errors are also caught by ui_test.py from the browser
   log. Resolves to {ok, log}. */
(async function () {
  const log = [], bad = [];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function until(fn, what, ms) {
    const end = Date.now() + (ms || 20000);
    while (Date.now() < end) { try { const v = fn(); if (v) return v; } catch (e) {} await sleep(150); }
    throw new Error('timed out waiting for: ' + what);
  }
  const q = (s) => document.querySelector(s), qq = (s) => Array.from(document.querySelectorAll(s));
  const errs = [];
  window.addEventListener('error', (e) => { if (e.message) errs.push(String(e.message)); });
  function type(input, value) {
    input.focus(); input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function button(re, root) { return qq((root || '') + ' button').find((b) => re.test(b.textContent) && b.offsetParent !== null); }
  const modalOpen = () => qq('.anvil-modal, .modal').some((m) => m.offsetParent !== null && getComputedStyle(m).display !== 'none' && m.classList.contains('in'));
  async function open(hash, expect, landed) {
    if (location.hash !== hash) window.UI_READY = false;
    location.hash = hash;
    await until(() => window.UI_READY && (landed ? landed() : location.hash === hash), hash, 30000);
    await sleep(1200);
    const main = q('.ui-main');
    const text = main ? main.innerText.trim() : '';
    const w = document.documentElement.scrollWidth, vw = screen.width <= 500 ? screen.width : window.innerWidth;
    const problems = [];
    if (text.length < 40) problems.push('empty page');
    if (expect && !new RegExp(expect.source, 'i').test(text)) problems.push('missing ' + expect);
    if (w > vw + 1) {
      const wide = qq('body *').filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > vw + 1; })
        .slice(0, 3).map((e) => e.tagName.toLowerCase() + '.' + String(e.className).split(' ').slice(0, 2).join('.'));
      problems.push('scrolls sideways (' + w + ' > ' + vw + ') ' + wide.join(' '));
    }
    if (errs.length) problems.push('errors: ' + errs.splice(0).join(' / '));
    if (problems.length) bad.push(hash + ': ' + problems.join('; '));
    log.push((problems.length ? 'BAD  ' : 'ok   ') + hash);
  }
  async function stage(hash) {   // a 3D stage drew a canvas (SwiftShader in headless Chrome)
    try { await until(() => q('.qb-stage canvas'), 'the 3D stage', 25000); log.push('ok   ' + hash + ' 3D stage drawn'); }
    catch (e) { bad.push(hash + ': no 3D stage'); }
  }
  async function signUp(name, email, password) {
    location.hash = '#auth/signup';
    await until(() => window.UI_READY && qq('.au-card input').length >= 3, 'sign-up form');
    await sleep(400);
    const inputs = qq('.au-card input[type=text], .au-card input[type=email], .au-card input[type=password]');
    type(inputs[0], name); type(inputs[1], email); type(inputs[2], password);
    const tick = q('.au-card input[type=checkbox]'); if (tick && !tick.checked) tick.click();
    button(/Create account/, '.au-card .anvil-role-btn-block').click();
    const end = Date.now() + 40000;
    while (Date.now() < end) {
      if (location.hash.indexOf('#cubby') === 0 && window.UI_READY) return true;
      const msg = q('.au-card .anvil-role-msg-error');
      if (msg && msg.offsetParent !== null && msg.textContent.trim()) { log.push('sign-up said: ' + msg.textContent.trim()); return false; }
      await sleep(200);
    }
    log.push('sign-up: still on ' + location.hash);
    return false;
  }
  async function signIn(email, password) {
    location.hash = '#auth';
    await until(() => window.UI_READY && qq('.au-card input[type=password]').length, 'sign-in form');
    await sleep(400);
    type(q('.au-card input[type=email]'), email); type(q('.au-card input[type=password]'), password);
    button(/Sign in/, '.au-card .anvil-role-btn-block').click();
    await until(() => location.hash.indexOf('#cubby') === 0 && window.UI_READY, 'signed in as ' + email, 40000);
  }
  async function signOut() {
    location.hash = '#profile';
    await until(() => window.UI_READY && location.hash === '#profile', 'profile');
    await sleep(400);
    button(/Sign out/, '.pf-links').click();
    await until(() => {
      const a = q('.anvil-role-avatar button');
      return location.hash === '#landing' && window.UI_READY && (!a || a.offsetParent === null);
    }, 'signed out');
    await sleep(600);
  }
  try {
    // ---- signed out: rolling, the Maker, a story, words, blocks, the album, the grown-up gate
    ['draft', 'shelf', 'making', 'books', 'built', 'cubes', 'timer'].forEach((k) => localStorage.removeItem('quickybricks.' + k));
    const kept = (k) => JSON.parse(localStorage.getItem('quickybricks.' + k) || 'null');
    const tiles = (root) => qq((root || '.ui-main') + ' button.qbn-tile').filter((t) => t.offsetParent !== null);
    await open('#landing', /Roll a cube/);
    await stage('#landing');
    await until(() => window.QB.lastStage && Object.keys(window.QB.lastStage.actors).length, 'the cube', 25000);
    button(/Roll/, '.anvil-role-qbn-roll').click();
    try { await until(() => (kept('draft') || {}).rolls > 0, 'the roll to finish', 20000); log.push('ok   #landing: rolled'); }
    catch (e) { bad.push('#landing: rolling the cube did nothing'); }
    const small = qq('.qbn-play a, .qbn-play button, .qbn-tiles a').filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.width < 60 || r.height < 60); });
    if (small.length) bad.push('#landing: ' + small.length + ' play targets under 60 px');
    // the gate: a child's tap on a way out changes nothing until a grown-up holds the button
    q('.ui-footer a[href="/about"]').click();
    await until(() => q('.qbn-gate .qb-hold'), 'the grown-up gate');
    await sleep(700);
    if (location.pathname !== '/') bad.push('gate: the link left the game');
    button(/Back to the cubes/, '.qbn-gate').click();
    await until(() => !modalOpen(), 'the gate closing');
    log.push('ok   gate: a link out asks for a grown-up');
    await open('#make', /A new cube/);
    if (qq('.mk-opt').length !== 20) bad.push('#make: ' + qq('.mk-opt').length + ' face options (want 20)');
    qq('.mk-opt')[3].click(); await sleep(400);
    if (!kept('making')) bad.push('#make: a stray tap would lose the new cube');
    button(/Hatch my cube/).click();
    await until(() => location.hash === '#landing' && window.UI_READY, 'back on the front page');
    if ((kept('shelf') || []).length !== 2) bad.push('#make: the shelf has ' + (kept('shelf') || []).length + ' cubes (want 2)');
    await open('#story', /Who is in the story/);
    for (let n = 0; n < 3; n++) { tiles()[n].click(); await sleep(900); }
    await until(() => q('.qbn-show') && q('.qbn-show').offsetParent && q('.qbn-stage canvas'), 'the story stage', 25000);
    for (let n = 0; n < 3; n++) { await sleep(900); q('.anvil-role-qbn-go button').click(); }
    try { await until(() => (kept('books') || []).length === 1, 'the story on the bookshelf', 30000); log.push('ok   #story: three taps, four parts, on the bookshelf'); }
    catch (e) { bad.push('#story: the finished story was not kept'); }
    await open('#words', /sarkans/);
    await stage('#words');
    button(/Find it/).click(); await sleep(1500);
    if (!/Where is it/.test(q('.ui-main').innerText)) bad.push('#words: Find it did not ask');
    await open('#bricks', /your own blocks/);
    tiles()[1].click(); await sleep(2500);
    for (let n = 0; n < 3; n++) { q('.anvil-role-qbn-go button').click(); await sleep(500); }
    button(/We built it/).click(); await sleep(700);
    if (!(kept('built') || []).length) bad.push('#bricks: a finished build got no star');
    await open('#album', /My cubes/);
    if (tiles().length !== 2) bad.push('#album: ' + tiles().length + ' cubes (want 2)');
    await open('#grownups', /For grown-ups/);
    const hold = q('.qbn-lock .qb-hold');
    hold.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }));
    await until(() => /What is stored/.test(q('.ui-main').innerText), 'the grown-up corner after the hold', 8000);
    log.push('ok   #grownups: opens after three seconds');
    await open('#auth', /Sign in/);
    await open('#auth/signup', /Create account/);

    // ---- a new member: the landing cube moves into the Cubby
    const ok = await signUp('Smoke Tester', 'smoke' + Date.now() + '@example.com', 'Qb-' + Math.random().toString(36).slice(2) + '-Kq7');
    if (!ok) throw new Error('sign-up failed');
    await open('#cubby', /Cubby/, () => location.hash === '#cubby' && qq('.cb-cube[data-key]').length === 2);   // the front-page cube and the shelf moved in
    await stage('#cubby');
    const id = (q('.cb-cube[data-key]') || { getAttribute: () => '' }).getAttribute('data-key');
    if (!id) bad.push('#cubby: the landing cube was not adopted');
    const spark = () => (q('.anvil-role-qb-sparkles') || {}).innerText || '';
    const before = spark();
    await until(() => q('.cb-pad .qb-dpad button[data-dir="E"]') && window.QB.lastStage && Object.keys(window.QB.lastStage.actors).length, 'the Cubby mat', 25000);
    q('.cb-pad .qb-dpad button[data-dir="E"]').click();
    try { await until(() => spark() !== before, 'a server roll (sparkles change)', 25000); log.push('ok   #cubby: rolled on the server (' + before + ' -> ' + spark() + ')'); }
    catch (e) { bad.push('#cubby: the roll did not reach the server'); }
    await open('#make', /Cube Maker/);
    const eyes = qq('.mk-opt'); if (eyes.length !== 20) bad.push('#make: ' + eyes.length + ' face options (want 20)');
    if (eyes[3]) { eyes[3].click(); await sleep(500); }
    await open('#make/' + encodeURIComponent(id), /Fix up/);
    await open('#cube/' + encodeURIComponent(id), /Wardrobe/);
    await stage('#cube');
    await open('#world', /cubes here/);
    await stage('#world');
    const send = button(/Send a cube/, '.wd-hud');
    if (send) {
      send.click();
      await until(() => q('.wd-pick-btn'), 'the send-out dialog');
      q('.wd-pick-btn').click();
      await until(() => qq('.wd-me').length > 0, 'my cube in the World', 30000);
      log.push('ok   #world: sent a cube out to play');
    } else bad.push('#world: no Send a cube button');
    await open('#shop', /Sparkle Shop/);
    await open('#champs', /Cubedex/);
    if (!qq('.ch-dex canvas').length) bad.push('#champs: Cubedex has no painted face');
    await open('#profile', /Your name/);
    await open('#album', /cube family/);
    await open('#landing', /Open my Cubby/);
    await signOut();

    // ---- admin (ADMIN_EMAILS in Accounts.py): sign up the first time, sign in after that
    const adminPw = 'Qb-smoke-adm-93Kx-7q';
    if (!(await signUp('Admin Tester', 'admin@example.com', adminPw))) await signIn('admin@example.com', adminPw);
    for (const t of ['overview', 'reports', 'chat', 'feedback', 'users', 'demo']) await open('#admin/' + t, /Admin/);
    await signOut();
    log.push(bad.length ? 'PROBLEMS: ' + bad.join(' | ') : 'PASSED');
    return { ok: !bad.length, log: log };
  } catch (e) {
    log.push(String(e && e.message || e));
    if (bad.length) log.push('PROBLEMS: ' + bad.join(' | '));
    return { ok: false, log: log };
  }
})();
