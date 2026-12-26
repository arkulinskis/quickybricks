/* qb-more.js: the calm corners of QuickyBricks, on top of the engine (qb.js), the landscapes (qb-scene.js) and the page
   glue (qb-play.js).

   1. QB.act(stage, actor, name, ctx)   the cubes' little acting school: hop, wave, laugh, yawn ... (stories, New words, and
                                        QBP.demo, where a cube shows a Silly Move so nobody has to read or hear it)
   2. QBP.story(host, data, o)          Cube story time: two cubes, a place and a prop play one of client_code/stories.py
   3. QBP.words(host, data, o)          New words: a cube wears the colour, the size or the feeling; "find it" with three
   4. QBP.bricks(host, data, o)         Real bricks: a build shown block by block, from the front; QBP.buildThumb draws it
   5. QBP.voiceFor / sayLang            reading aloud ONLY with a voice that is stored on this device
   6. QBP.album                         the album poster (PNG)
   7. QBP.offline                       copies the whole game into this browser, so it opens without a connection */
(function () {
  'use strict';
  var QB = window.QB, QBP = window.QBP, UI = window.UI;
  function call(fn) { if (typeof fn === 'function') { try { return fn.apply(null, Array.prototype.slice.call(arguments, 1)); } catch (e) { console.error(e); } } }
  function ease(p) { return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
  function hump(p) { return Math.sin(p * Math.PI); }
  function failed(host, text) { return function (err) { console.error('3D', err && err.stack || err); noGL(host, text); }; }
  function noGL(host, text) { host.classList.add('qb-stage'); var b = document.createElement('div'); b.className = 'qb-nogl'; var p = document.createElement('p'); p.textContent = text; b.appendChild(p); host.appendChild(b); }

  /* ================================================================== 1. acting
     Every act returns how long it takes (ms). ctx: {to: x of the partner, pile, prop} is optional. Reduced motion keeps the
     faces and pictures and makes the jumps small. */
  var ACTS = {
    look: function (st, a, c) { a.face(6, 0, 1500); sway(st, a, 900, 'y', c.side ? -c.side * .5 : .45); return 1000; },
    hic: function (st, a) { a.face(10, 3, 520); st.pop(a, 'HIC!', 'small', '#8fe0f5', '🫧'); QB.sfx('pop'); up(st, a, 380, .55); st.burst(top(a), '🫧', 3, { up: 1.4, g: -.4, speed: .5, size: .26 }); return 700; },
    wow: function (st, a) { a.face(10, 3, 1300); a.sqv += 3.4; st.burst(top(a), '❕', 1, { up: 1, g: .4, speed: .1, size: .5, life: 1 }); return 1000; },
    laugh: function (st, a) { a.face(2, 1, 1700); QB.sfx('done'); var k = q(); st.anim(1100, function (p) { a.squash.position.y = Math.abs(Math.sin(p * Math.PI * 5)) * .13 * k; a.squash.rotation.z = Math.sin(p * Math.PI * 5) * .07 * k; }, rest(a)); st.burst(top(a), ['🎵', '😄'], 2, { up: 1, g: 0, speed: .4, size: .36 }); return 1200; },
    hop: function (st, a) { a.face(2, 0, 900); QB.sfx('roll'); st.anim(760, function (p) { a.squash.position.y = Math.abs(Math.sin(p * Math.PI * 2)) * .45 * q(); }, rest(a, 1)); return 820; },
    happy: function (st, a) { a.face(2, 0, 1700); up(st, a, 420, .25); st.burst(top(a), '✨', 4, { up: 1.5, speed: .8, size: .28 }); return 1000; },
    wave: function (st, a, c) { a.face(2, 0, 1500); sway(st, a, 1100, 'z', .16, 3); st.burst(side(a, c.side ? -c.side : 1), '👋', 1, { up: .4, g: 0, speed: .05, size: .55, life: 1.3 }); return 1100; },
    nod: function (st, a) { sway(st, a, 800, 'x', .2, 2); return 850; },
    stretch: function (st, a) { a.face(10, 0, 1200); st.anim(1300, function (p) { var s = hump(p) * .42; a.squash.scale.set(1 - s * .3, 1 + s, 1 - s * .3); a.squash.position.y = s * a.size / 2; }, rest(a)); return 1300; },
    close: function (st, a, c) { glide(st, a, (c.side || 0) * .56, a.home.z, 800); return 950; },
    sleepy: function (st, a) { a.face(3, 12, 1900); return 1100; },
    think: function (st, a) { a.face(6, 12, 1600); sway(st, a, 1200, 'z', .12, 1); st.burst(top(a), '❔', 1, { up: .7, g: 0, speed: .1, size: .46, life: 1.4 }); return 1250; },
    up: function (st, a) { a.face(6, 3, 1600); st.anim(1300, function (p) { a.squash.rotation.x = -hump(p) * .34; }, rest(a)); return 1300; },
    jump: function (st, a) { a.face(2, 1, 1200); QB.sfx('boing'); var k = q(); st.anim(800, function (p) { a.squash.position.y = hump(p) * 1.05 * k; a.squash.rotation.y = ease(p) * Math.PI * 2 * (k < 1 ? 0 : 1); }, rest(a, 1)); return 850; },
    hide: function (st, a, c) { glide(st, a, (c.side || 1) * 1.45, -1.35, 950); a.hid = true; return 1100; },
    back: function (st, a) { a.hid = false; glide(st, a, a.home.x, a.home.z, 750); return 800; },
    flat: function (st, a) { a.face(14, 6, 1500); st.anim(1500, function (p) { var s = Math.min(1, p * 4, (1 - p) * 4) * .36; a.squash.scale.set(1 + s * .5, 1 - s, 1 + s * .5); a.squash.position.y = -s * a.size / 2; }, rest(a)); return 1500; },
    wiggle: function (st, a) { a.face(2, 2, 1200); st.anim(1100, function (p) { a.squash.rotation.z = Math.sin(p * Math.PI * 6) * .16 * q(); a.squash.position.x = Math.sin(p * Math.PI * 3) * .12 * q(); }, rest(a)); return 1150; },
    breathe: function (st, a) { a.face(11, 12, 2100); st.anim(2100, function (p) { var s = hump(p) * .14; a.squash.scale.set(1 + s, 1 + s, 1 + s); a.squash.position.y = s * a.size / 2; }, rest(a)); return 2150; },
    love: function (st, a) { a.face(5, 0, 1700); QB.sfx('love'); st.burst(top(a), ['💖', '💕'], 5, { up: 1.5, g: .3, speed: .5, size: .32, life: 1.4 }); a.sqv += 1.4; return 1100; },
    sing: function (st, a) { a.face(2, 3, 1700); sway(st, a, 1500, 'z', .1, 3); st.burst(top(a), ['🎵', '🎶'], 4, { up: 1.2, g: -.1, speed: .6, size: .36, life: 1.6 }); QB.sfx('sunny'); return 1500; },
    yawn: function (st, a) { a.yawn(); return 1500; },
    sleep: function (st, a) { a.setMood([11, 12]); st.anim(1300, function (p) { a.squash.rotation.z = ease(p) * .1 * (a.home && a.home.x > 0 ? 1 : -1); a.squash.position.y = -ease(p) * .03; }); st.burst(top(a), '💤', 2, { up: .5, g: -.12, speed: .12, size: .4, life: 2 }); return 1700; },
    calm: function (st, a) { a.face(11, 0, 2300); return 1200; },
    float: function (st, a) { a.fl = 1; a.face(6, 3, 1800); var y0 = a.squash.position.y; st.anim(1700, function (p) { a.squash.position.y = y0 + ease(p) * 1.05 * (q() < 1 ? .5 : 1); a.squash.rotation.z = Math.sin(p * Math.PI * 2) * .12; }); return 1700; },
    land: function (st, a) { var y0 = a.squash.position.y; st.anim(1200, function (p) { a.squash.position.y = y0 * (1 - ease(p)); }, function () { a.fl = 0; rest(a, 1)(); }); return 1250; },
    puff: function (st, a) { a.face(10, 3, 900); QB.sfx('toot'); st.burst(side(a, 0), ['☁️', '💨'], 7, { up: 1.2, g: -.1, speed: 1.1, size: .44, life: 1.4 }); return 1000; },
    star: function (st, a) { a.face(4, 1, 2000); st.burst(top(a), ['⭐', '🌟', '✨'], 8, { up: 1.8, g: .3, speed: .9, size: .34, life: 1.7 }); QB.sfx('golden'); return 1400; },
    silly: function (st, a) { a.face(9, 2, 1800); sway(st, a, 1500, 'z', .3, 3); return 1550; },
    spin: function (st, a) { a.face(9, 1, 1500); var n = q() < 1 ? 1 : 3; st.anim(420 * n, function (p) { a.squash.rotation.y = ease(p) * Math.PI * 2 * n; }, rest(a)); return 420 * n + 60; },
    eat: function (st, a) { a.face(2, 1, 1700); QB.sfx('snack'); st.anim(1300, function (p) { var s = Math.abs(Math.sin(p * Math.PI * 4)) * .13; a.squash.scale.set(1 + s, 1 - s, 1 + s); a.squash.position.y = -s * a.size / 2; }, rest(a)); st.burst(side(a, 0), ['🟤', '✨'], 4, { up: 1, speed: .8, size: .13 }); return 1350; },
    // the Silly Moves of Play together
    frog: function (st, a) { a.face(1, 3, 1600); st.anim(1500, function (p) { var d = p < .45 ? ease(p / .45) * .4 : p < .55 ? .4 * (1 - (p - .45) * 10) : 0, u = p > .5 ? hump((p - .5) * 2) * 1.3 * q() : 0; a.squash.scale.set(1 + d * .5, 1 - d, 1 + d * .5); a.squash.position.y = u - d * a.size / 2; }, rest(a, 1)); return 1550; },
    tiptoe: function (st, a) { a.face(6, 12, 1500); st.anim(1300, function (p) { a.squash.position.y = hump(p) * .8 * q(); }, rest(a)); return 1400; },
    waddle: function (st, a) { a.face(0, 3, 1700); st.anim(1700, function (p) { a.squash.rotation.z = Math.sin(p * Math.PI * 6) * .2; a.squash.position.x = Math.sin(p * Math.PI * 2) * .3; }, rest(a)); st.burst(side(a, 0), '💨', 3, { up: .5, g: -.3, speed: .6, size: .36 }); return 1750; },
    bow: function (st, a) { a.face(2, 0, 1500); st.anim(1200, function (p) { a.squash.rotation.x = hump(p) * .5; }, rest(a)); return 1250; },
    kiss: function (st, a) { a.face(2, 8, 1600); sway(st, a, 900, 'x', .25, 1); st.burst(top(a), '💋', 1, { up: .8, g: 0, speed: .1, size: .4 }); st.burst(top(a), '💕', 3, { up: 1.4, g: 0, speed: .7, size: .32 }); return 1100; },
    robot: function (st, a) { a.face(1, 9, 1900); st.anim(1700, function (p) { var s = Math.floor(p * 6); a.squash.rotation.y = (s % 2 ? .5 : -.5) * (s < 5 ? 1 : 0); a.squash.rotation.z = (s % 3 - 1) * .12 * (s < 5 ? 1 : 0); }, rest(a)); return 1750; },
    cool: function (st, a) { a.face(8, 5, 2000); sway(st, a, 1200, 'y', .5, 1); st.burst(top(a), '✨', 3, { up: 1, speed: .8, size: .28 }); return 1400; },
    freeze: function (st, a) { a.face(10, 9, 1500); a.sqv += 2; st.burst(top(a), '❄️', 3, { up: 1, speed: .6, size: .28 }); return 900; }
  };
  function q() { return QB.calm() ? .3 : 1; }
  function top(a) { var v = a.root.position.clone(); v.y += a.size * .7 + a.squash.position.y; return v; }
  function side(a, s) { var v = a.root.position.clone(); v.x += s * a.size * .75; v.y += .1 + a.squash.position.y; v.z += a.size * .4; return v; }
  function rest(a, soft) { return function () { if (!a.fl) a.squash.position.set(0, 0, 0); a.squash.rotation.set(0, 0, 0); a.squash.scale.set(1, 1, 1); if (soft) a.sqv -= 3.2; }; }
  function up(st, a, ms, h) { var y0 = a.fl ? a.squash.position.y : 0; h *= q(); st.anim(ms, function (p) { a.squash.position.y = y0 + hump(p) * h; }, a.fl ? null : rest(a, 1)); }
  function sway(st, a, ms, ax, k, n) { st.anim(ms, function (p) { a.squash.rotation[ax] = Math.sin(p * Math.PI * (n || 1)) * k * (n > 1 ? 1 - p * .4 : 1); }, rest(a)); }
  function glide(st, a, x, z, ms) {   // to a spot, in little hops
    var x0 = a.root.position.x, z0 = a.root.position.z, n = Math.max(1, Math.round(ms / 260));
    st.anim(ms, function (p) { var e = ease(p); a.root.position.x = x0 + (x - x0) * e; a.root.position.z = z0 + (z - z0) * e; a.squash.position.y = Math.abs(Math.sin(p * Math.PI * n)) * .2 * q(); }, rest(a, 1));
  }
  QB.act = function (st, a, name, ctx) {
    var f = ACTS[name]; if (!f || !a) return 0;
    if (!a.home) a.home = { x: a.root.position.x, z: a.root.position.z };
    a.busy = true; clearTimeout(a._busyT);
    var ms = f(st, a, ctx || {});
    a._busyT = setTimeout(function () { if (!a.fl) a.busy = false; }, ms + 40);
    return ms;
  };
  /* The cube shows a Silly Move: acts = "hop hop hop" (client_code/moves.py). Used on the landing mat, Cubby and card. */
  QBP.demo = function (acts) {
    var st = QB.lastStage; if (!st || st.dead) return;
    var list = String(acts || '').split(' ').filter(Boolean), a = null, tries = 0;
    Object.keys(st.actors).forEach(function (k) { if (!a || st.actors[k].selected) a = st.actors[k]; });
    (function next() {
      if (st.dead || !a || !list.length || (QB.drowsy || 0) >= 1) return;
      if (a.rolling || a.waiting) return;                       // the child has rolled on: never in the way
      if (a.busy && tries++ < 12) { setTimeout(next, 150); return; }
      a.home = { x: a.root.position.x, z: a.root.position.z };
      setTimeout(next, QB.act(st, a, list.shift()) + 80);
    })();
  };

  /* ================================================================== 2. story time
     data: {a, b (cubes), place, event, beats: [{text, acts}]}; o.onDone(i): the acting of part i is over.
     Controller: beat(i), destroy(). Tapping a cube makes it laugh, so a waiting child always gets an answer. */
  var CLOUD_Y = { low: 1.75, high: 2.75 };
  function eyesOn(T, B, y, z, k) { [-1, 1].forEach(function (s) { B.add(new T.SphereGeometry(.05 * k, 10, 8), '#2b1d45', s * .16 * k, y, z, { sy: 1.4 }); B.add(new T.SphereGeometry(.05 * k, 8, 6), '#ff9cc8', s * .32 * k, y - .1 * k, z - .03, { sy: .6, sz: .4 }); }); B.add(new T.TorusGeometry(.07 * k, .017 * k, 6, 12, Math.PI), '#2b1d45', 0, y - .07 * k, z + .01, { rz: Math.PI }); }
  function buildProp(st, event, place) {
    var T = st.T, B = QB.builder(T), g = new T.Group();
    if (event === 'cloud') {
      var c = place === 'snow' ? ['#c3cbe0', '#eef2ff'] : ['#e2ecff', '#ffffff'];
      [[-.5, 0, 0, .34], [-.12, .16, 0, .46], [.36, .05, 0, .38], [.02, -.06, .16, .4], [.66, -.06, 0, .22]].forEach(function (b) { B.add(new T.SphereGeometry(b[3], 18, 14), c, b[0], b[1], b[2]); });
      eyesOn(T, B, .06, .53, 1.1);
    } else if (event === 'balloon') {
      B.add(new T.SphereGeometry(.42, 22, 18), ['#e02b4b', '#ff7a8f'], 0, 0, 0, { sy: 1.16 }); B.add(new T.ConeGeometry(.08, .1, 10), '#e02b4b', 0, -.52, 0); B.add(new T.SphereGeometry(.09, 10, 8), '#ffd9de', -.15, .2, .33, { sy: 1.5, sz: .4 });
      B.add(new T.CylinderGeometry(.012, .012, 1, 5), '#8a5a7a', 0, -1.05, 0);
    } else if (event === 'pancake') {
      B.add(new T.CylinderGeometry(.5, .47, .1, 28), ['#c9853f', '#eab56a'], 0, 0, 0); B.add(new T.CylinderGeometry(.43, .43, .02, 28), '#f6cd86', 0, .055, 0); B.add(QB.softBox(T, .17, .07, .17, .03), '#fff2a8', .04, .1, .03, { ry: .5 });
    } else if (event === 'hide') {
      if (place === 'garden') { [[0, .38, 0, .5], [-.42, .3, .05, .38], [.42, .3, .04, .38], [.1, .62, -.05, .36]].forEach(function (b) { B.add(new T.SphereGeometry(b[3], 16, 12), ['#3f9d4f', '#8bd86a'], b[0], b[1], b[2]); }); ['#ff5fa2', '#ffd23f', '#ffffff'].forEach(function (cc, i) { B.add(new T.SphereGeometry(.07, 8, 6), cc, -.35 + i * .33, .5 + (i % 2) * .18, .42); }); }
      else if (place === 'beach') { B.add(QB.softBox(T, 1.15, .85, .5, .12), ['#ff8a3d', '#ffb25c'], 0, .43, 0); B.add(QB.softBox(T, 1.17, .14, .52, .04), '#ffffff', 0, .42, 0); [-1, 1].forEach(function (s) { B.add(new T.TorusGeometry(.2, .035, 8, 18, Math.PI), '#ffffff', 0, .84, s * .16); }); }
      else if (place === 'moon') { [[0, .34, 0, .56], [-.4, .24, .1, .36], [.42, .22, .06, .34]].forEach(function (b) { B.add(new T.IcosahedronGeometry(b[3], 1), ['#8f88b8', '#cfc9ec'], b[0], b[1], b[2]); }); }
      else if (place === 'kitchen') { B.add(QB.softBox(T, 1.15, .95, .5, .05), ['#e0307e', '#ff7ab0'], 0, .48, 0); B.add(new T.CylinderGeometry(.27, .27, .03, 22), '#d99a55', 0, .5, .25, { rx: Math.PI / 2 }); [[-.08, .06], [.1, .02], [0, -.12], [.05, .15]].forEach(function (d) { B.add(new T.SphereGeometry(.035, 8, 6), '#5b341c', d[0], .5 + d[1], .27); }); }
      else if (place === 'snow') { B.add(new T.SphereGeometry(.6, 22, 16), ['#cfe3f7', '#ffffff'], 0, .46, 0); B.add(new T.SphereGeometry(.28, 16, 12), ['#cfe3f7', '#ffffff'], .55, .2, .12); }
      else { B.add(QB.softBox(T, 1.2, .62, .6, .08), ['#2f8cff', '#6cc6ff'], 0, .32, 0); B.add(QB.softBox(T, 1.26, .14, .66, .06), '#ffd23f', 0, .68, 0); B.add(new T.SphereGeometry(.17, 14, 10), '#ff5f5f', -.35, .84, 0); B.add(QB.softBox(T, .26, .26, .26, .05), '#8bd450', .28, .86, .02, { ry: .5 }); }
    }
    if (!B.count) return g;
    var m = B.mesh({ roughness: .6 }); m.castShadow = true; g.add(m); return g;
  }
  var PILE = {   // [shape, sizes (repeat the last), colours]
    garden: ['box', [.52], ['#ff5fa2', '#ffd23f', '#34d6c4', '#a07bff', '#ff8a3d', '#6cc6ff', '#8bd450']], beach: ['tub', [.62, .56, .5, .42], ['#f2c67a', '#ffd996']],
    moon: ['box', [.5], ['#6cc6ff', '#ffffff', '#a07bff', '#ffd23f']], kitchen: ['cup', [.6, .5, .4, .32], ['#ff5f5f', '#ffd23f', '#34d6c4', '#ff9cc8']],
    snow: ['ball', [.95, .7, .5], ['#ffffff']], bed: ['pillow', [.42], ['#ff9cc8', '#ffffff', '#ffd23f', '#9fd8ff', '#c9b3ff']] };
  function pile(st, place) {
    var T = st.T, def = PILE[place] || PILE.garden, blocks = [], down = [], n = 0;
    function make(i) {
      var s = def[1][Math.min(i, def[1].length - 1)], col = def[2][i % def[2].length], B = QB.builder(T), h = s, k = def[0];
      if (k === 'box') B.add(QB.softBox(T, s, s, s, .06), col, 0, 0, 0);
      else if (k === 'tub') { B.add(new T.CylinderGeometry(s * .46, s * .58, s, 18), [col, '#ffe9bd'], 0, 0, 0); for (var j = 0; j < 5; j++) B.add(new T.BoxGeometry(.1, .1, .1), '#ffe2a6', Math.cos(j * 1.257) * s * .38, s * .5 + .04, Math.sin(j * 1.257) * s * .38); }
      else if (k === 'cup') { B.add(new T.CylinderGeometry(s * .56, s * .46, s, 22), col, 0, 0, 0); B.add(new T.TorusGeometry(s * .24, s * .07, 8, 16), col, s * .6, 0, 0); B.add(new T.CylinderGeometry(s * .57, s * .57, .05, 22), '#ffffff', 0, s * .4, 0); }
      else if (k === 'ball') { B.add(new T.SphereGeometry(s / 2, 24, 18), ['#d7e8fa', '#ffffff'], 0, 0, 0); h = s * .84; if (i % 3 === 2) { eyesOn(T, B, .05, s * .47, .8); B.add(new T.ConeGeometry(.05, .24, 8), '#ff8a3d', 0, .02, s * .58, { rx: Math.PI / 2 }); } }
      else { B.add(QB.softBox(T, 1.05, s * .8, .72, .15), col, 0, 0, 0); h = s * .78; }
      var m = B.mesh({ roughness: .65 }); m.castShadow = m.receiveShadow = true; m.userData.h = h; st.scene.add(m); return m;
    }
    function height() { return blocks.reduce(function (y, b) { return y + b.userData.h; }, 0); }
    return {
      add: function () {
        var b = down.shift() || make(n++), y = height() + b.userData.h / 2, from = b.position.clone(), fresh = !b.userData.used, dx = ((blocks.length * 7) % 3 - 1) * .035;
        b.userData.used = true; blocks.push(b); if (fresh) from.set(dx, y + 2.2, .1);
        var rx = b.rotation.x, rz = b.rotation.z, ry = b.rotation.y;
        st.anim(620, function (p) { var e = p * p; b.position.set(from.x + (dx - from.x) * ease(p), fresh ? from.y + (y - from.y) * e : from.y + (y - from.y) * ease(p) + hump(p) * .5, from.z + (.1 - from.z) * ease(p)); b.rotation.set(rx * (1 - p), ry * (1 - p) + (fresh ? (1 - p) * .8 : 0), rz * (1 - p)); },
          function () { QB.sfx('pop'); blocks.forEach(function (x) { x.scale.set(1.05, .95, 1.05); }); st.anim(160, function (p) { blocks.forEach(function (x) { x.scale.set(1.05 - .05 * p, .95 + .05 * p, 1.05 - .05 * p); }); }); });
        return 760;
      },
      wobble: function () { st.anim(1200, function (p) { var w = Math.sin(p * Math.PI * 5) * .09 * (.4 + p); blocks.forEach(function (b, i) { b.position.x = w * i; b.rotation.z = -w * .6; }); }, function () { blocks.forEach(function (b) { b.rotation.z = 0; b.position.x = 0; }); }); return 1250; },
      fall: function () {
        QB.sfx('bonk');
        blocks.forEach(function (b, i) { var f = b.position.clone(), s = i % 2 ? 1 : -1, tx = s * (.42 + i * .13), tz = .55 + (i % 3) * .24, y = b.userData.h / 2, r = s * (i ? Math.PI / 2 : 0) * (i % 3 ? 1 : 2);
          st.anim(520 + i * 90, function (p) { b.position.set(f.x + (tx - f.x) * p, Math.max(y, f.y + (y - f.y) * p * p), f.z + (tz - f.z) * p); b.rotation.z = -r * p; }, function () { b.rotation.z = 0; st.burst(b.position.clone(), '💨', 1, { up: .5, g: .5, speed: .6, size: .28, life: .6 }); }); });
        down = blocks.slice(); blocks = []; return 1200;
      }
    };
  }

  QBP.story = function (host, data, o) {
    o = o || {}; var stage = null, A = null, B = null, P = null, tower = null, alive = true, run = 0, waiting = -1, hidden = true, scale = 1;
    var py = data.event === 'cloud' ? CLOUD_Y.low : data.event === 'balloon' ? 1.5 : data.event === 'pancake' ? .62 : 0;
    var PROP = {
      show: function () { hidden = false; if (data.event === 'tower') return 100; P.visible = true; if (data.event === 'cloud' || data.event === 'balloon') { var x0 = data.event === 'cloud' ? 3 : -3; stage.anim(1500, function (p) { P.position.x = x0 * (1 - ease(p)); }); } stage.anim(480, function (p) { P.scale.setScalar(scale * (p < .7 ? p / .7 * 1.12 : 1.12 - (p - .7) * .4)); }, function () { P.scale.setScalar(scale); }); QB.sfx('pop'); return data.event === 'cloud' || data.event === 'balloon' ? 1500 : 600; },
      low: function () { return moveP(0, data.event === 'cloud' ? CLOUD_Y.low : data.event === 'balloon' ? 1.5 : .62, 1100); },
      rise: function () { return moveP(P.position.x, P.position.y + (data.event === 'pancake' ? 1.3 : data.event === 'balloon' ? .42 : .75), 1300); },
      drift: function () { return moveP(P.position.x > .1 ? -.75 : .75, P.position.y, 1500); },
      shake: function () { if (P.userData.v !== 1) { var x = P.position.x; stage.anim(750, function (p) { P.rotation.z = Math.sin(p * Math.PI * 6) * .13 * (1 - p); P.position.x = x + Math.sin(p * Math.PI * 6) * .04; }, function () { P.rotation.z = 0; P.position.x = x; }); } return 800; },
      rain: function () { QB.sfx('tuck'); [0, 260, 520, 780].forEach(function (t) { later(t, function () { stage.burst(P.position.clone(), ['💧', '💧', '💙'], 6, { up: .1, g: 2.6, speed: .5, size: .24, spread: 1.4, life: 1.2 }); }); }); return 1300; },
      snow: function () { QB.sfx('sunny'); var n = P.userData.sn = (P.userData.sn || 0) * 9 + 1; stage.burst(P.position.clone(), '❄️', Math.min(24, n), { up: .1, g: .5, speed: .7, size: .38, spread: 1.6, life: 2.4 }); return 1300; },
      grow: function () { return sizeP(scale * 1.32, 800); },
      shrink: function () { return sizeP(scale * .55, 1100); },
      gone: function () { stage.anim(350, function (p) { P.scale.setScalar(scale * (1 - p) + .001); }, function () { P.visible = false; }); return 400; },
      flip: function () { var y = P.position.y, h = 1.5 * (QB.calm() ? .5 : 1); QB.sfx('boing'); stage.anim(1000, function (p) { P.position.y = y + hump(p) * h; P.rotation.x = p * Math.PI * 2; }, function () { P.position.y = y; P.rotation.x = 0; }); return 1050; },
      hat: function () { P.visible = true; P.scale.setScalar(scale); P.position.set(A.root.position.x, 3, A.root.position.z); return moveP(A.root.position.x, A.size + .06, 700, A.root.position.z); },
      add: function () { return tower.add(); }, wobble: function () { return tower.wobble(); }, fall: function () { return tower.fall(); }
    };
    function later(ms, fn) { stage.anim(ms || 1, function () {}, fn); }
    function moveP(x, y, ms, z) { var f = P.position.clone(), tz = z == null ? 0 : z; stage.anim(ms, function (p) { var e = ease(p); P.position.set(f.x + (x - f.x) * e, f.y + (y - f.y) * e, f.z + (tz - f.z) * e); }); return ms; }
    function sizeP(s, ms) { var f = scale; scale = s; stage.anim(ms, function (p) { P.scale.setScalar(f + (s - f) * ease(p)); }); return ms; }
    function play(i) {
      var id = ++run, steps = String(data.beats[i].acts).split('>'), n = 0;
      (function step() {
        if (!alive || id !== run) return;
        if (n >= steps.length) { call(o.onDone, i); return; }
        var ms = 300;
        steps[n++].trim().split(/\s+/).forEach(function (tok) {
          var who = tok.charAt(0), act = tok.slice(2);
          if (who === 'P') { if (PROP[act]) ms = Math.max(ms, PROP[act]()); return; }
          var a = who === 'A' ? A : B; if (a) ms = Math.max(ms, QB.act(stage, a, act, { side: a === A ? -1 : 1 }));
        });
        later(ms + 180, step);
      })();
    }
    var ready = Promise.resolve();
    if (!QB.glOK()) { noGL(host, 'This device can\'t show the 3D cubes, but you can still read the story together.'); setTimeout(function () { call(o.onReady); }, 0); }
    else ready = QB.three().then(function () {
      if (!alive) return;
      stage = new QB.Stage(host, { kind: 'scene', sound: false, dist: .94, lookY: data.event === 'cloud' || data.event === 'balloon' || data.event === 'tower' ? .98 : .8 });
      stage.scenery(data.place);
      A = stage.add(Object.assign({}, data.a, { id: 'A', x: 0, z: 0, orient: QB.START, grown: true })); B = stage.add(Object.assign({}, data.b, { id: 'B', x: 0, z: 0, orient: QB.START, grown: true }));
      [[A, -1.12], [B, 1.12]].forEach(function (p) { p[0].root.position.x = p[1]; p[0].root.position.z = .35; p[0].home = { x: p[1], z: .35 }; });
      P = buildProp(stage, data.event, data.place); P.visible = false; stage.scene.add(P);
      P.position.set(data.event === 'hide' ? -1.45 : 0, py, data.event === 'hide' ? -.45 : 0);
      if (data.event === 'tower') tower = pile(stage, data.place);
      stage.onPick = function (a) { if (a && !a.busy && !a.hid) { a.face(2, 1, 1200); a.sqv += 2; QB.sfx('pop'); stage.burst(top(a), ['💖', '⭐', '🎵'], 2, { up: 1.2, speed: .5, size: .34 }); } };
      call(o.onReady);
      if (waiting >= 0) play(waiting);
    }).catch(failed(host, 'The 3D cubes didn\'t load, but you can still read the story together.'));
    return { ready: ready, beat: function (i) { if (stage) play(i); else waiting = i; }, destroy: function () { alive = false; run++; if (stage) stage.destroy(); } };
  };

  /* ================================================================== 3. new words
     data = the cube that acts. Controller: color(hex), size(key), mood(key), ask([{kind, key, hex}...]) shows three cubes
     (o.onChoose(i) on a tap; right(i) / nearly(i) answer), reset(). */
  var MOOD = { happy: [2, 0, 'happy'], sad: [12, 10, 'nod', '💧'], tired: [14, 11, 'yawn'], surprised: [10, 3, 'wow'], cross: [13, 10, 'flat', '💨'], shy: [14, 12, 'look', '🌸'], proud: [2, 0, 'stretch', '⭐'],
    calm: [11, 12, 'breathe'], silly: [9, 2, 'silly'], curious: [6, 3, 'think'], hungry: [1, 2, 'eat', '🧁'] };
  var SIZE = { big: [1.4, 1.4, 1.4], small: [.62, .62, .62], huge: [1.85, 1.85, 1.85], tiny: [.36, .36, .36], tall: [.8, 1.75, .8], flat: [1.25, .34, 1.25], wide: [1.85, .9, 1], narrow: [.46, 1.1, .9] };
  QBP.words = function (host, cube, o) {
    o = o || {}; var stage = null, me = null, pal = null, alive = true, trio = [], asking = false, todo = null;
    function sizeTo(a, s, ms) {
      var r = a.root, f = r.scale.clone(), h = a.size / 2; a.sz = s;
      stage.anim(ms || 650, function (p) { var e = p < .7 ? ease(p / .7) * 1.08 : 1.08 - (p - .7) / .3 * .08; r.scale.set(f.x + (s[0] - f.x) * e, f.y + (s[1] - f.y) * e, f.z + (s[2] - f.z) * e); r.position.y = h * r.scale.y; });
    }
    function put(a, x, z) { a.root.position.x = x; a.root.position.z = z; a.home = { x: x, z: z }; }
    function wear(a, it, quiet) {
      a.setMood(null); if (!quiet || a.sz) sizeTo(a, it.kind === 'size' ? SIZE[it.key] || [1, 1, 1] : [1, 1, 1]);
      if (it.kind === 'color') { a.setData({ color: it.hex }); if (!quiet) { QB.act(stage, a, 'spin'); QB.sfx('pop'); } }
      if (it.kind === 'mood') { var m = MOOD[it.key]; a.setMood([m[0], m[1]]); if (!quiet) { QB.act(stage, a, m[2]); if (m[3]) stage.burst(top(a), m[3], 3, { up: 1.1, g: .8, speed: .4, size: .36 }); } }
      if (it.kind === 'size' && !quiet) QB.sfx(it.key === 'tiny' || it.key === 'small' ? 'tuck' : 'boing');
    }
    function view(w) { stage.opts.fitW = w; stage.placeCamera(); }   // step back far enough for everybody
    function clearTrio() { trio.forEach(function (a) { stage.remove(a.d.id); }); trio = []; asking = false; }
    var ctl = {
      show: function (it) {
        if (!stage) { todo = function () { ctl.show(it); }; return; }
        clearTrio(); view(1.8); if (!me) me = stage.add(Object.assign({}, cube, { id: 'me', orient: QB.START, grown: true })); put(me, it.kind === 'size' ? -.75 : 0, .2);
        if (it.kind === 'size' && !pal) { pal = stage.add({ id: 'pal', name: 'Pipkins', color: '#ffd23f', eyes: 0, mouth: 0, orient: QB.START, grown: true }); put(pal, 1.15, .1); }
        if (it.kind !== 'size' && pal) { stage.remove('pal'); pal = null; }
        wear(me, it);
      },
      ask: function (items) {
        if (!stage) { todo = function () { ctl.ask(items); }; return; }
        clearTrio(); if (me) { stage.remove('me'); me = null; } if (pal) { stage.remove('pal'); pal = null; }
        var gap = (stage.aspect || 1) < 1.2 ? 1.2 : 1.45, s = 1; view(gap + .62);
        trio = items.map(function (it, i) {
          var a = stage.add(Object.assign({}, cube, { id: 'q' + i, scale: s, orient: QB.START, grown: true, hat: it.kind === 'size' ? '' : cube.hat })); put(a, (i - 1) * gap, .2); wear(a, it, true);
          if (it.kind === 'size') sizeTo(a, SIZE[it.key].map(function (v) { return v * .68; }), 10);
          return a;
        });
        asking = true;
      },
      right: function (i) { var a = trio[i]; asking = false; if (!a) return; QB.act(stage, a, 'jump'); QB.sfx('baby'); stage.burst(top(a), ['⭐', '✨', '💖'], 16, { up: 2.6 }); trio.forEach(function (b, j) { if (j !== i) setTimeout(function () { if (!stage.dead) QB.act(stage, b, 'hop'); }, 500); }); },
      nearly: function (i) { var a = trio[i]; if (!a) return; QB.act(stage, a, 'wave'); QB.sfx('pop'); },
      hint: function (i) { var a = trio[i]; if (a) QB.act(stage, a, 'hop'); },
      destroy: function () { alive = false; if (stage) stage.destroy(); }
    };
    ctl.ready = !QB.glOK() ? (noGL(host, 'This device can\'t show the 3D cubes. The words are below.'), Promise.resolve()) : QB.three().then(function () {
      if (!alive) return;
      stage = new QB.Stage(host, { kind: 'scene', sound: false, dist: .84, lookY: .72, high: .3, fitW: 1.8 });
      stage.scenery('garden');
      stage.onPick = function (a) { if (!a) return; if (asking) { call(o.onChoose, trio.indexOf(a)); return; } a.sqv += 2; QB.sfx('pop'); call(o.onTap); };
      if (todo) todo(); 
    }).catch(failed(host, 'The 3D cubes didn\'t load. The words are below.'));
    return ctl;
  };

  /* ================================================================== 4. real bricks
     data: {name, cube, steps: [[x, y, z, w, h, d, colour]...]} in units of one square block; y = the block's underside.
     Controller: step(n) shows the first n blocks and a see-through one where the next goes; finish(); turn(on). */
  var WOOD = { red: '#f0533f', yellow: '#ffc93a', blue: '#3d8bef', green: '#4fb95b', wood: '#e2b27a' };
  QBP.buildThumb = function (cv, steps, px) {
    px = px || 120; cv.width = cv.height = px * 2; cv.style.width = cv.style.height = px + 'px';
    var g = cv.getContext('2d'), x0 = 1e9, x1 = -1e9, y1 = 0;
    steps.forEach(function (b) { x0 = Math.min(x0, b[0] - b[3] / 2); x1 = Math.max(x1, b[0] + b[3] / 2); y1 = Math.max(y1, b[1] + b[4]); });
    var u = Math.min(px * 1.7 / (x1 - x0), px * 1.7 / y1, px * .5), ox = px - (x0 + x1) / 2 * u, oy = px + y1 / 2 * u;
    g.lineJoin = 'round';
    steps.slice().sort(function (a, b) { return a[2] - b[2]; }).forEach(function (b) { var x = ox + (b[0] - b[3] / 2) * u, y = oy - (b[1] + b[4]) * u, w = b[3] * u, h = b[4] * u; g.fillStyle = WOOD[b[6]]; g.strokeStyle = '#3b2a5a'; g.lineWidth = 5; QB.rrect(g, x + 1.5, y + 1.5, w - 3, h - 3, Math.min(10, h / 4)); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 8, y + 7, w - 16, Math.max(3, h * .12)); });
  };
  /* One block shape for the shopping row: [w, h] seen from the front */
  QBP.blockThumb = function (cv, w, h, color) { QBP.buildThumb(cv, [[0, 0, 0, w, h, 1, color]], 56); };
  QBP.bricks = function (host, data, o) {
    o = o || {}; var stage = null, alive = true, blocks = [], ghost = null, me = null, n = 0, want = 0, over = false, U = 1, yaw = 0, spin = false, done = false, grp = null;
    var x1 = 0, y1 = 0; data.steps.forEach(function (b) { x1 = Math.max(x1, Math.abs(b[0]) + b[3] / 2); y1 = Math.max(y1, b[1] + b[4]); });
    function mesh(b, see) {
      var T = stage.T, B = QB.builder(T); B.add(QB.softBox(T, b[3] * U - .02, b[4] * U - .02, b[5] * U - .02, .05), WOOD[b[6]], 0, 0, 0);
      var m = B.mesh(see ? { transparent: true, opacity: .4, depthWrite: false } : { roughness: .55 }); m.position.set(b[0] * U, (b[1] + b[4] / 2) * U, b[2] * U); if (!see) m.castShadow = m.receiveShadow = true; grp.add(m); return m;
    }
    function drop(m) { grp.remove(m); m.children.forEach(function (c) { c.geometry.dispose(); c.material.dispose(); }); m.geometry.dispose(); m.material.dispose(); }
    function setGhost() { if (ghost) { drop(ghost); ghost = null; } if (n < data.steps.length && !done) { var b = data.steps[n]; ghost = mesh(b, true); ghost.add(new stage.T.LineSegments(new stage.T.EdgesGeometry(new stage.T.BoxGeometry(b[3] * U, b[4] * U, b[5] * U)), new stage.T.LineBasicMaterial({ color: '#3b2a5a' }))); } }
    function to(k) {
      k = Math.max(0, Math.min(data.steps.length, k)); if (!stage) { want = k; return; }
      while (n > k) { drop(blocks.pop()); n--; done = false; }
      while (n < k) {
        (function (b, last) {
          var m = mesh(b), y = m.position.y; blocks.push(m);
          stage.anim(520, function (p) { m.position.y = y + (1 - p * p) * 1.6; m.rotation.y = (1 - ease(p)) * .35; }, function () { m.position.y = y; m.rotation.y = 0; QB.sfx('done'); m.scale.set(1.04, .94, 1.04); stage.anim(180, function (p) { m.scale.set(1.04 - .04 * p, .94 + .06 * p, 1.04 - .04 * p); }); if (last && me) me.face(2, 1, 900); });
        })(data.steps[n], n === k - 1); n++;
      }
      setGhost();
    }
    var ctl = {
      step: to,
      finish: function () {
        if (!stage || done) return; done = true; setGhost(); QB.sfx('baby'); QB.confetti(60);
        QB.act(stage, me, 'jump'); setTimeout(function () { if (alive && stage && !stage.dead) QB.act(stage, me, 'star'); }, 950);
        stage.burst(new stage.T.Vector3(-.4, y1 * U, .4), ['⭐', '✨', '🎉'], 16, { up: 2.6, size: .4 });
      },
      turn: function () { spin = !spin; return spin; },
      destroy: function () { alive = false; if (stage) stage.destroy(); }
    };
    ctl.ready = !QB.glOK() ? (noGL(host, 'This device can\'t show 3D. The picture above shows the finished build.'), Promise.resolve()) : QB.three().then(function () {
      if (!alive) return; var T = window.THREE;
      U = Math.min(.62, 2.5 / y1, 1.75 / Math.max(1, x1));
      stage = new QB.Stage(host, { kind: 'scene', sound: false, dist: .82, lookY: Math.max(.7, y1 * U * .5), high: .2, fitW: x1 * U + 1 });
      stage.sky('day'); stage.el.classList.add('qb-room-rug');
      var F = QB.builder(T); F.add(QB.softBox(T, 13, .3, 9, .05), '#f3d3a4', 0, -.17, 0); for (var i = -6; i < 7; i++) F.add(new T.BoxGeometry(.03, .01, 9), '#e2bb85', i, -.017, 0); F.add(new T.CylinderGeometry(2.6, 2.6, .05, 40), '#7fd3f7', 0, -.02, .1); F.add(new T.CylinderGeometry(2.25, 2.25, .055, 40), '#c5ecfd', 0, -.018, .1);
      var fl = F.soft(); fl.receiveShadow = true; stage.scene.add(fl);
      grp = new T.Group(); grp.position.x = -.4; stage.scene.add(grp);
      me = stage.add(Object.assign({}, data.cube, { id: 'me', x: 0, z: 0, orient: QB.START, grown: true, scale: .8 })); me.home = { x: x1 * U + .3, z: .3 }; me.root.position.x = me.home.x; me.root.position.z = me.home.z;
      stage.onPick = function (a) { if (a && !a.busy) { QB.act(stage, a, 'laugh'); } };
      stage.touchGround = function () { call(o.onTap); };   // a tap anywhere puts the next block down
      stage.onFrame = function (dt) { over = !over; if (ghost) ghost.material.opacity = .5 + Math.sin(stage.time * 3.4) * .2; yaw += ((spin ? Math.sin(stage.time * .8) * .75 : 0) - yaw) * Math.min(1, dt * 3); grp.rotation.y = yaw; stage.dim(QB.drowsy || 0); };
      to(want);
    }).catch(failed(host, 'The 3D blocks didn\'t load. The picture above shows the finished build.'));
    return ctl;
  };

  /* ================================================================== 5. voices that live on this device
     Browsers mix voices from the device with voices that send the text to a server. Only the first kind is used; without
     one QuickyBricks stays quiet and shows the word or the story for the grown-up to say. */
  QBP.voiceFor = function (lang) {
    var list = []; try { list = window.speechSynthesis.getVoices() || []; } catch (e) { return null; }
    var re = new RegExp('^' + lang + '([-_]|$)', 'i'), mine = list.filter(function (v) { return v.localService && re.test(v.lang || ''); });
    var like = { en: /^en[-_](US|GB|CA)/i, fr: /^fr[-_](CA|FR)/i }[lang];
    return (like && mine.filter(function (v) { return like.test(v.lang); })[0]) || mine[0] || null;
  };
  QBP.hasVoice = function (lang) { return !!QBP.voiceFor(lang); };
  QBP.sayLang = function (text, lang, slow, done) {
    var v = QBP.voiceFor(lang || 'en'), syn = window.speechSynthesis; if (!v) return false;
    var clean = String(text || '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ' ').trim(), over = false;
    function end() { if (!over) { over = true; call(done); } }
    try {
      syn.cancel();
      setTimeout(function () { try { var u = new window.SpeechSynthesisUtterance(clean); u.voice = v; u.lang = v.lang; u.rate = slow ? .8 : .92; u.pitch = 1.05; u.onend = end; u.onerror = function () { over = true; }; QBP._u = u; syn.speak(u); } catch (e) { /* quiet */ } }, 70);
    } catch (e) { return false; }
    return true;
  };

  /* ================================================================== 6. the album poster
     data: {title, rows: [{label, cubes: [{color, eyes, mouth, drawing, hat, name}]}]}; one page however many cubes. */
  QBP.album = function (data) {
    var W = 1080, H = 1350, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W; cv.height = H;
    var rows = data.rows.filter(function (r) { return r.cubes.length; }), imgs = []; rows.forEach(function (r) { r.cubes.forEach(function (c) { if (c.drawing) imgs.push(QB.img(c.drawing)); }); });
    function draw() {
      g.fillStyle = '#c9efff'; g.fillRect(0, 0, W, H); g.fillStyle = '#8bd86a'; g.beginPath(); g.ellipse(W / 2, H + 60, W * .85, 330, 0, 0, 7); g.fill();
      g.lineWidth = 14; g.strokeStyle = '#3b2a5a'; QB.rrect(g, 24, 24, W - 48, H - 48, 48); g.stroke();
      g.textAlign = 'center'; g.fillStyle = '#3b2a5a'; var fs = 84; do { g.font = fs + 'px "Lilita One", sans-serif'; fs -= 4; } while (g.measureText(data.title).width > W - 160 && fs > 30); g.fillText(data.title, W / 2, 140);
      var lines = [], px = 190; do { lines = []; px -= 6; rows.forEach(function (r) { var per = Math.max(1, Math.floor((W - 130) / (px + 26))); for (var i = 0; i < r.cubes.length; i += per) lines.push([i ? '' : r.label, r.cubes.slice(i, i + per)]); }); } while (px > 46 && lines.reduce(function (y, l) { return y + px * 1.34 + (l[0] ? 54 : 0); }, 0) > H - 330);
      var y = 185; lines.forEach(function (l) {
        if (l[0]) { g.fillStyle = '#a3164f'; g.font = '36px "Lilita One", sans-serif'; g.fillText(l[0], W / 2, y + 34); y += 54; }
        l[1].forEach(function (c, i) { var x = W / 2 + (i - (l[1].length - 1) / 2) * (px + 26), t = document.createElement('canvas'); t.width = t.height = px * 2; QB.drawThumb(t, c); g.drawImage(t, x - px / 2, y, px, px); g.fillStyle = '#3b2a5a'; var s = Math.max(15, px / 6.4); do { g.font = s + 'px "Lilita One", sans-serif'; s -= 1; } while (g.measureText(c.name).width > px + 18 && s > 10); g.fillText(c.name, x, y + px * 1.17); });
        y += px * 1.34;
      });
      g.fillStyle = '#25461a'; g.font = '600 30px "Baloo 2", sans-serif'; g.fillText('quickybricks.com', W / 2, H - 58);
      var a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = 'cube-album.png'; document.body.appendChild(a); a.click(); a.remove(); UI.toast('🖼️ The album poster is in your downloads.', 'ok');
    }
    var fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('600 30px "Baloo 2"')]).catch(function () {}) : Promise.resolve();
    fonts.then(function () { var left = imgs.filter(function (im) { return im && !im.complete; }), n = left.length; if (!n) { draw(); return; } left.forEach(function (im) { im._wait.push(function () { if (!--n) draw(); }); }); });
  };

  /* ================================================================== 7. play without a connection
     Anvil's own service worker answers from the Cache Storage box "v0" when the network doesn't. On a first visit it isn't in
     charge yet, so nothing would be kept: this copies the page, Anvil's runtime, our files and the fonts into that box.
     Only the game's own files go in: no cube, no name. client_code/offline.py decides when. */
  try { performance.setResourceTimingBufferSize(900); } catch (e) { /* old browser */ }
  var THEME = [], KEEP = /^\/_\/(static|theme|client|runtime|asset|service-worker|manifest|icon|app)|\.(js|css|woff2?|png|svg|jpg|webp|json|wasm|zip)$/i, NEVER = /\/_\/(ws|api|rpc|logout|login|session|lm|media|beacon|log)/i;
  function build() { return [].map.call(document.querySelectorAll('script[src*="_/theme/"], link[href*="_/theme/app.css"]'), function (e) { return (e.src || e.href).split('v=')[1] || ''; }).join('.'); }
  QBP.offline = {
    able: function () { return !!(window.caches && navigator.serviceWorker && window.isSecureContext); },
    ready: function () { var s = UI.store.get('offline', null); return !!(s && s.build === build()); },
    save: function () {
      if (!QBP.offline.able()) return Promise.resolve(false);
      var base = document.baseURI, urls = {}, three = QB.threeURL ? new URL(QB.threeURL, base).href : new URL('_/theme/three.min.js', base).href;
      function add(u) { try { var x = new URL(u, base); if (x.origin === location.origin && !NEVER.test(x.pathname) && KEEP.test(x.pathname)) { x.hash = ''; urls[x.href] = 1; } } catch (e) { /* not an address */ } }
      performance.getEntriesByType('resource').forEach(function (r) { add(r.name); });
      document.querySelectorAll('script[src], link[href], img[src]').forEach(function (e) { add(e.src || e.href); });
      add(three); ['baloo2-latin', 'baloo2-latin-ext', 'lilita-latin', 'lilita-latin-ext'].forEach(function (f) { add('_/theme/' + f + '.woff2'); }); ['icon-192.png', 'icon-512.png'].concat(THEME).forEach(function (f) { add('_/theme/' + f); });
      var pages = {}; pages[location.origin + '/'] = 1; pages[location.origin + location.pathname + location.search] = 1;
      return caches.open('v0').then(function (box) {
        var list = Object.keys(urls), missed = 0, i = 0;
        function one() {
          var u = list[i++]; if (!u) return Promise.resolve();
          return box.match(u).then(function (have) { return have ? null : fetch(u, { credentials: 'same-origin' }).then(function (r) { if (r.ok) return box.put(u, r); missed++; }, function () { missed++; }); }).then(one);
        }
        return Promise.all([one(), one(), one(), one()].concat(Object.keys(pages).map(function (u) {   // the page itself, asked for without cookies: nobody's session is kept
          return fetch(u, { credentials: 'omit', headers: { Accept: 'text/html' } }).then(function (r) { if (r.ok) return box.put(u, r); missed++; }, function () { missed++; });
        }))).then(function () { return box.keys(); }).then(function (keys) {   // older copies of our own files go
          return Promise.all(keys.map(function (k) { var x = new URL(k.url); if (x.pathname.indexOf('/_/theme/') >= 0 && x.search && !urls[k.url] && list.some(function (u) { return new URL(u).pathname === x.pathname; })) return box.delete(k); return null; }));
        }).then(function () { if (missed) return false; UI.store.set('offline', { build: build(), n: list.length, at: Date.now() }); return true; });
      }).catch(function (e) { console.log('offline copy: ' + e); return false; });
    }
  };
})();
