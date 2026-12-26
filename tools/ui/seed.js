/* Sample member for screenshots (new-dawn `nd.py check --member`): a guest with three cubes on this device signs up with
   a fresh address (desktop and phone run at the same time on one database) and the cubes move into the Cubby.
   window.SEED = {cube: '#cube/<id>', edit: '#make/<id>'}. */
(async function () {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const q = (s) => document.querySelector(s), qq = (s) => Array.from(document.querySelectorAll(s));
  async function until(fn, what, ms) {
    const end = Date.now() + (ms || 40000);
    while (Date.now() < end) { try { const v = fn(); if (v) return v; } catch (e) {} await sleep(150); }
    throw new Error('seed timed out: ' + what);
  }
  function type(el, v) {
    el.focus(); el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  await until(() => window.UI_READY, 'the start');
  const cube = (sid, name, color, eyes, mouth) => ({ sid, name, color, eyes, mouth, drawing: '' });
  const cubes = [cube('g1', 'Wobble', '#ff5fa2', 1, 0), cube('g2', 'Gubster', '#34d6c4', 3, 2), cube('g3', 'Zigmo', '#ffd23f', 5, 4)];
  localStorage.setItem('quickybricks.shelf', JSON.stringify(cubes));
  localStorage.setItem('quickybricks.draft', JSON.stringify(Object.assign({ orient: '', sparkles: 0, rolls: 1 }, cubes[0])));
  location.hash = '#auth/signup';
  await until(() => window.UI_READY && qq('.au-card input').length >= 3, 'the sign-up form');
  await sleep(500);
  const inputs = qq('.au-card input[type=text], .au-card input[type=email], .au-card input[type=password]');
  type(inputs[0], 'Mia'); type(inputs[1], 'seed' + Date.now() + Math.floor(Math.random() * 1e6) + '@example.com');
  type(inputs[2], 'Qb-' + Math.random().toString(36).slice(2) + '-Kq7');
  const tick = q('.au-card input[type=checkbox]'); if (tick && !tick.checked) tick.click();
  qq('.au-card .anvil-role-btn-block button').find((b) => /Create account/.test(b.textContent)).click();
  await until(() => location.hash.indexOf('#cubby') === 0 && window.UI_READY && qq('.cb-cube[data-key]').length >= 3, 'the Cubby with three cubes', 60000);
  const id = encodeURIComponent(q('.cb-cube[data-key]').getAttribute('data-key'));
  window.SEED = { cube: '#cube/' + id, edit: '#make/' + id };
  return 1;
})();
