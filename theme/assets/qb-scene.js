/* qb-scene.js: the little landscape around the cubes (after qb.js; same three.js copy, few draw calls).

   QB.builder(T)              collects simple shapes with a colour and makes ONE mesh of them (vertex colours)
   QB.bakeGroup(T, group)     the same for a finished group (hats, props): plain parts become one mesh, moving and
                              textured parts (group.userData, maps, glow) stay as they are
   QB.blob(T)                 the painted soft shadow under a cube
   QB.picture(stage, actor, event, reward)   something to SEE for every sound, so each joke works in silence
   stage.nature(o)            a tiny round planet with trees, houses, clouds and a sun or moon. It follows the clock
                              (dawn, day, dusk, night) and the months (snow, blossom, leaves), and everything answers a tap
   stage.scenery(name)        the six places of Cube story time: garden, beach, moon, kitchen, snow, bed
   stage.dim(z)               evening falls while the cubes get sleepy (0 .. 1) */
(function () {
  'use strict';
  var QB = window.QB, S = QB.Stage.prototype, PI2 = Math.PI * 2;

  /* ------------------------------------------------------------------ many shapes, one mesh */
  QB.builder = function (T) {
    var pos = [], nor = [], col = [], idx = [], base = null, m = new T.Matrix4(), n3 = new T.Matrix3(), v = new T.Vector3(), c = new T.Color();
    var B = {
      count: 0,
      at: function (matrix) { base = matrix || null; return B; },
      raw: function (geo, color, matrix) {
        var p = geo.attributes.position, n = geo.attributes.normal, i, off = pos.length / 3, own = Array.isArray(color);
        n3.getNormalMatrix(matrix); c.set(own ? color[0] : color); var c2 = own ? new T.Color(color[1]) : null, box = null;
        if (own) { geo.computeBoundingBox(); box = geo.boundingBox; }
        for (i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i); var k = own ? (v.y - box.min.y) / ((box.max.y - box.min.y) || 1) : 0;
          v.applyMatrix4(matrix); pos.push(v.x, v.y, v.z);
          v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z);
          if (own) col.push(c.r + (c2.r - c.r) * k, c.g + (c2.g - c.g) * k, c.b + (c2.b - c.b) * k); else col.push(c.r, c.g, c.b);
        }
        if (geo.index) for (i = 0; i < geo.index.count; i++) idx.push(off + geo.index.getX(i)); else for (i = 0; i < p.count; i++) idx.push(off + i);
        B.count++; return B;
      },
      /* color: one, or [bottom, top]. o: {rx, ry, rz, s | sx, sy, sz} */
      add: function (geo, color, x, y, z, o) {
        o = o || {};
        m.compose(new T.Vector3(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)),
          new T.Vector3(o.sx || o.s || 1, o.sy || o.s || 1, o.sz || o.s || 1));
        if (base) m.premultiply(base);
        B.raw(geo, color, m); geo.dispose(); return B;
      },
      geometry: function () {
        var g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        g.setIndex(idx); g.computeBoundingSphere(); return g;
      },
      soft: function () { return new T.Mesh(B.geometry(), new T.MeshLambertMaterial({ vertexColors: true })); },   // scenery: cheaper light
      mesh: function (o) { return new T.Mesh(B.geometry(), new T.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .75, metalness: 0 }, o || {}))); }
    };
    return B;
  };
  function ball(T, r, o) { o = o || {}; return new T.SphereGeometry(r, o.w || 14, o.h || 10, 0, PI2, 0, o.half ? Math.PI / 2 : Math.PI); }
  function cyl(T, a, b, h, n) { return new T.CylinderGeometry(a, b, h, n || 14); }
  function cone(T, r, h, n) { return new T.ConeGeometry(r, h, n || 14); }
  /* A box with soft edges (toy blocks, houses, furniture). */
  function box(T, w, h, d, r) {
    r = Math.min(r == null ? .08 : r, w / 2, h / 2, d / 2);
    var s = new T.Shape(), x = -w / 2 + r, y = -h / 2 + r, a = w - 2 * r, b = h - 2 * r, k = r * .55;
    s.moveTo(x, y - r + k); s.moveTo(x, -h / 2 + r * .5); var X = w / 2 - r * .5, Y = h / 2 - r * .5, q = r * .5;
    s = new T.Shape(); s.moveTo(-X + q, -Y); s.lineTo(X - q, -Y); s.quadraticCurveTo(X, -Y, X, -Y + q); s.lineTo(X, Y - q); s.quadraticCurveTo(X, Y, X - q, Y);
    s.lineTo(-X + q, Y); s.quadraticCurveTo(-X, Y, -X, Y - q); s.lineTo(-X, -Y + q); s.quadraticCurveTo(-X, -Y, -X + q, -Y);
    var g = new T.ExtrudeGeometry(s, { depth: Math.max(.001, d - r), bevelEnabled: true, bevelThickness: r / 2, bevelSize: r / 2, bevelSegments: 3, curveSegments: 4, steps: 1 });
    g.translate(0, 0, -(d - r) / 2);
    return a + b ? g : g;
  }
  QB.softBox = box;

  QB.bakeGroup = function (T, g) {
    var keep = [], B = QB.builder(T), gone = [];
    Object.keys(g.userData).forEach(function (k) { if (g.userData[k] && g.userData[k].isObject3D) keep.push(g.userData[k]); });
    function plain(m) { return m && !Array.isArray(m) && !m.map && !m.transparent && !(m.metalness > .5) && m.side === T.FrontSide && !m.flatShading && !(m.emissive && m.emissive.getHex()); }
    (function walk(o, mat) {
      o.children.forEach(function (ch) {
        if (keep.indexOf(ch) >= 0 || ch.isSprite) return;
        ch.updateMatrix(); var w = mat.clone().multiply(ch.matrix);
        if (ch.isMesh && plain(ch.material)) { B.raw(ch.geometry, '#' + ch.material.color.getHexString(), w); gone.push(ch); }
        else if (!ch.isMesh) walk(ch, w);
      });
    })(g, new T.Matrix4());
    if (B.count < 2) return g;
    gone.forEach(function (ch) { ch.parent.remove(ch); ch.geometry.dispose(); ch.material.dispose(); });
    var me = B.mesh({ roughness: .5 }); me.castShadow = true; me.receiveShadow = true; g.add(me);
    return g;
  };

  var BLOB = null;
  QB.blob = function (T) {
    if (!BLOB) {
      var cv = document.createElement('canvas'); cv.width = cv.height = 128; var c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 6, 64, 64, 62);
      g.addColorStop(0, 'rgba(59,42,90,.95)'); g.addColorStop(.45, 'rgba(59,42,90,.55)'); g.addColorStop(1, 'rgba(59,42,90,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
      BLOB = { tex: new T.CanvasTexture(cv), geo: new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2) }; BLOB.geo._shared = true;
    }
    var m = new T.Mesh(BLOB.geo, new T.MeshBasicMaterial({ map: BLOB.tex, transparent: true, depthWrite: false, opacity: .42 })); m.renderOrder = 1; return m;
  };

  /* ------------------------------------------------------------------ every sound has a picture */
  QB.picture = function (st, a, ev, reward) {
    var T = st.T, p = a.root.position, h = a.size / 2, B, me;
    function gone() { st.scene.remove(me); me.geometry.dispose(); me.material.dispose(); }
    if (ev === 'boing') {   // a real spring stretches under the cube
      var pts = []; for (var i = 0; i <= 60; i++) { var w = i / 60 * PI2 * 5; pts.push(new T.Vector3(Math.cos(w) * .26, i / 60, Math.sin(w) * .26)); }
      me = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 90, .045, 6), QB.mat(T, '#ffd23f', { roughness: .3 })); st.scene.add(me);
      st.anim(1000, function () { var y = a.squash.position.y; me.visible = y > .06; me.position.set(p.x, 0, p.z); me.scale.set(1, Math.max(.01, y), 1); }, gone);
    } else if (ev === 'sunny' || ev === 'disco') {   // sunbeams, or a dance floor
      B = QB.builder(T); var cols = ['#ff5fa2', '#ffd23f', '#34d6c4', '#6cc6ff', '#a07bff', '#ff8a3d'];
      for (var j = 0; j < 12; j++) {
        var an = j / 12 * PI2;
        if (ev === 'sunny') B.add(cone(T, .13, .7, 3), j % 2 ? '#ffd23f' : '#ffb347', Math.cos(an) * (h + .75), .035, Math.sin(an) * (h + .75), { rz: -Math.PI / 2, ry: -an, sx: .2 });
        else B.add(cyl(T, .19, .19, .03, 18), cols[j % 6], Math.cos(an) * (j % 2 ? .95 : 1.35), .03, Math.sin(an) * (j % 2 ? .95 : 1.35));
      }
      me = new T.Mesh(B.geometry(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true })); st.scene.add(me);
      st.anim(ev === 'sunny' ? 1200 : 1400, function (q) {
        me.position.set(p.x, 0, p.z); var s = Math.min(1, q * 5); me.scale.set(s, 1, s); me.rotation.y = q * (ev === 'sunny' ? .9 : -3.4); me.material.opacity = q > .75 ? (1 - q) * 4 : 1;
      }, gone);
    }
    if (reward && reward.golden) st.burst(p.clone(), '🌟', 6, { up: 3 });
  };

  /* ------------------------------------------------------------------ the sky and the light */
  var LIGHT = {
    day: ['#fff7ea', '#c7a6ff', 1.25, '#ffffff', 2.1, .55], dawn: ['#fff0e6', '#d9b0ff', 1.2, '#ffe0b8', 2, .6],
    dusk: ['#ffdccb', '#9d86e6', 1.15, '#ffc18a', 1.9, .8], night: ['#b9c1ff', '#6d5cae', 1.15, '#d7ddff', 1.25, .9]
  };
  S.sky = function (part) {
    var l = LIGHT[part] || LIGHT.day, el = this.el;
    ['day', 'dawn', 'dusk', 'night'].forEach(function (k) { el.classList.toggle('qb-sky-' + k, k === part); });
    el.classList.add('qb-sky'); this.part = part;
    this.hemi.color.set(l[0]); this.hemi.groundColor.set(l[1]); this.hemi.intensity = l[2];
    this.sun.color.set(l[3]); this.sun.intensity = l[4]; this.rim.intensity = l[5];
    this._l = [l[2], l[4], l[5]];
  };
  S.dim = function (z) {
    if (!this._l || this._z === z) return;
    this._z = z; this.hemi.intensity = this._l[0] * (1 - .3 * z); this.sun.intensity = this._l[1] * (1 - .6 * z); this.el.style.setProperty('--qb-z', z);
  };
  function chain(st, fn) { var prev = st.onFrame; st.onFrame = function (dt) { if (prev) prev(dt); fn(dt); }; }

  /* Falling snow, blossom or leaves: one draw call, whatever the number. */
  S.falling = function (ch, n, R, H) {
    var T = this.T, g = new T.BufferGeometry(), a = new Float32Array(n * 3), sp = [], self = this;
    for (var i = 0; i < n; i++) { a[i * 3] = (Math.random() - .5) * R * 2; a[i * 3 + 1] = Math.random() * H; a[i * 3 + 2] = (Math.random() - .5) * R * 2; sp.push(.35 + Math.random() * .5); }
    g.setAttribute('position', new T.BufferAttribute(a, 3));
    var cv = document.createElement('canvas'); cv.width = cv.height = 64; var c = cv.getContext('2d'); c.font = '50px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, 32, 36);
    var t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace;
    var pt = new T.Points(g, new T.PointsMaterial({ map: t, size: ch === '❄️' ? .42 : .4, transparent: true, alphaTest: .2, depthWrite: false })); pt.frustumCulled = false; this.scene.add(pt);
    if (!QB.calm()) chain(this, function (dt) {
      for (var i = 0; i < n; i++) { a[i * 3 + 1] -= dt * sp[i]; a[i * 3] += Math.sin(self.time * .8 + i) * dt * .25; if (a[i * 3 + 1] < -.6) a[i * 3 + 1] = H; }
      g.attributes.position.needsUpdate = true;
    });
  };
  S.stars = function (n, R) {
    var T = this.T, pts = []; for (var i = 0; i < n; i++) { var a = Math.random() * PI2, e = Math.random() * 1.1; pts.push(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R - 2, -Math.abs(Math.sin(a)) * Math.cos(e) * R); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    this.scene.add(new T.Points(g, new T.PointsMaterial({ color: '#fff6d8', size: 2.4, sizeAttenuation: false })));
  };
  function spriteOf(st, ch, size) { var T = st.T, cv = document.createElement('canvas'); cv.width = cv.height = 128; var c = cv.getContext('2d'); c.font = '96px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, 64, 72);
    var t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; var s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.setScalar(size); return s; }
  QB.spriteOf = spriteOf;
  /* The sun or the moon, and three clouds. Tap the sun: it spins. Tap a cloud: it rains a little. */
  S.skyThings = function (x, y, z, k, noClouds) {
    var T = this.T, st = this, night = this.part === 'night', disc = spriteOf(this, night ? '🌙' : '🌞', 1.5 * k); disc.position.set(x, y, z); this.scene.add(disc);
    this.touchables.push({ r: 46, pos: function () { return disc.position; }, touch: function () {
      QB.sfx(night ? 'tuck' : 'sunny'); st.anim(900, function (p) { disc.material.rotation = Math.sin(p * Math.PI * 3) * .35; disc.scale.setScalar(1.5 * k * (1 + Math.sin(p * Math.PI) * .35)); });
      st.burst(disc.position.clone(), night ? '⭐' : '✨', 5, { up: .8, g: .6, speed: 1.2, size: .4 * k }); } });
    if (noClouds) return;
    var spots = [[-x * .9, y + .1, z - .5, .8], [x * .15, y + .75 * k, z - 1.5, .62], [-x * .3, y - .55 * k, z - 2.5, .55]], B = QB.builder(T), tint = { day: '#ffffff', dawn: '#fff0ee', dusk: '#ffd9d9', night: '#8f8bd0' }[this.part];
    spots.forEach(function (s) { [[-.62, 0, .34], [-.18, .16, .46], [.34, .06, .4], [.75, -.04, .27]].forEach(function (b) { B.add(ball(T, b[2]), tint, s[0] + b[0] * s[3] * k, s[1] + b[1] * s[3] * k, s[2], { s: s[3] * k, sz: s[3] * k * .6 }); }); });
    var cl = B.soft(); this.scene.add(cl);
    if (!QB.calm()) chain(this, function () { cl.position.x = Math.sin(st.time * .07) * .7 * k; });
    spots.forEach(function (s) { var v = new T.Vector3(); st.touchables.push({ r: 48, pos: function () { return v.set(s[0] + cl.position.x, s[1], s[2]); }, touch: function () {
      QB.sfx('tuck'); st.burst(v.clone(), ['💧', '💧', '💙'], 9, { up: .1, g: 2.4, speed: .3, size: .24 * k, spread: 1.1 * k, life: 1.3 });
      st.anim(700, function (p) { cl.scale.y = 1 - Math.sin(p * Math.PI) * .1; }); } }); });
  };

  /* ------------------------------------------------------------------ trees for each season, as instances of one shape */
  var GREEN = { spring: ['#a8e6a1', '#7fcf8a'], summer: ['#8fdc8a', '#5cc27a'], autumn: ['#e6d98a', '#cbb765'], winter: ['#ffffff', '#dfeaff'] };
  function treeGeo(T, season) {
    var B = QB.builder(T); B.add(cyl(T, .07, .11, .6, 8), '#9a6a4a', 0, .25, 0);
    if (season === 'winter') [[.58, .7, .62], [.45, .6, .98], [.3, .5, 1.32]].forEach(function (c) { B.add(cone(T, c[0], c[1], 12), ['#3fae8c', '#e9fbff'], 0, c[2], 0); });
    else {
      var a = { spring: ['#ff9cc8', '#ffd3e6'], summer: ['#3fbf7a', '#8be28d'], autumn: ['#ff7a3d', '#ffc14d'] }[season];
      [[0, .95, 0, .5], [-.33, .8, .08, .32], [.34, .82, -.05, .34], [.02, 1.32, 0, .34]].forEach(function (c) { B.add(ball(T, c[3]), a, c[0], c[1], c[2]); });
      if (season === 'summer') [[.2, 1.05, .42], [-.25, .8, .38], [.42, .75, .2]].forEach(function (c) { B.add(ball(T, .075, { w: 8, h: 6 }), '#ff4d5e', c[0], c[1], c[2]); });
    }
    return B.geometry();
  }
  S.trees = function (list, season) {   // list = [[Matrix4, size]]
    var T = this.T, st = this, m = new T.InstancedMesh(treeGeo(T, season), new T.MeshLambertMaterial({ vertexColors: true }), list.length), q = new T.Matrix4();
    list.forEach(function (t, i) { m.setMatrixAt(i, t[0]); }); m.frustumCulled = false; this.scene.add(m);
    var drop = { winter: ['❄️'], spring: ['🌸'], summer: ['🍎', '🍃'], autumn: ['🍂', '🍁'] }[season];
    list.forEach(function (t, i) {
      var top = new T.Vector3(0, .95, 0).applyMatrix4(t[0]);
      st.touchables.push({ r: 44, pos: function () { return top; }, touch: function () {
        QB.sfx('roll'); st.burst(top.clone(), drop, 6, { up: .8, g: 2, speed: .7, size: .28, life: 1.5 });
        st.anim(800, function (p) { q.makeRotationZ(Math.sin(p * Math.PI * 5) * .16 * (1 - p)); m.setMatrixAt(i, t[0].clone().multiply(q)); m.instanceMatrix.needsUpdate = true; });
      } });
    });
  };

  /* ------------------------------------------------------------------ the small round planet */
  S.nature = function (o) {
    o = o || {};
    var T = this.T, st = this, season = o.season || QB.nature(), R = o.R || 12, y0 = o.y == null ? -.3 : o.y, B = QB.builder(T), L = QB.builder(T), up = new T.Vector3(0, 1, 0), k = o.k || 1;
    this.sky(o.part || QB.daypart());
    var lit = this.part === 'night' || this.part === 'dusk';
    function on(az, arc, ry, s) {   // a spot on the planet: az 0 = behind the cube, arc = distance along the ground
      var th = arc / R, n = new T.Vector3(Math.sin(th) * Math.sin(az), Math.cos(th), -Math.sin(th) * Math.cos(az)), q = new T.Quaternion().setFromUnitVectors(up, n);
      q.multiply(new T.Quaternion().setFromAxisAngle(up, ry || 0));
      return new T.Matrix4().compose(n.clone().multiplyScalar(R).add(new T.Vector3(0, y0 - R, 0)), q, new T.Vector3(s || 1, s || 1, s || 1));
    }
    var g = GREEN[season];
    B.add(new T.SphereGeometry(R, 56, 28, 0, PI2, 0, 1.15), [g[1], g[0]], 0, y0 - R, 0);
    var r0 = o.clear || 3.4;
    for (var i = 0; i < 16; i++) { B.at(on(i * 2.4, r0 + 1 + (i * 37 % 50) / 9, 0)); B.add(ball(T, .9 + (i % 3) * .3, { half: true }), g[i % 2], 0, -.04, 0, { sy: .16 }); }   // soft bumps
    // three cube houses with a roof; their windows glow in the evening
    [[-.62, 3.1, '#ff9cc8', '#a07bff'], [.72, 3.6, '#ffe08a', '#ff5fa2'], [.18, 5.4, '#9fe3da', '#ff8a3d']].forEach(function (h, i) {
      var m = on(h[0], r0 + h[1], -h[0] * .8, k * (i === 2 ? .8 : 1)); B.at(m); L.at(m);
      B.add(box(T, 1, .95, .9, .16), h[2], 0, .44, 0); B.add(cone(T, .86, .62, 4), season === 'winter' ? ['#ffffff', '#ffffff'] : h[3], 0, 1.2, 0, { ry: Math.PI / 4 });
      B.add(box(T, .26, .46, .06, .05), h[3], .2, .26, .46); B.add(box(T, .14, .4, .14, .03), '#ffffff', .3, 1.42, 0);
      L.add(box(T, .24, .24, .05, .04), lit ? '#ffe27a' : '#7ec8ee', -.22, .55, .46);
    });
    // flowers, mushrooms, a snowman, pumpkins: what the season brings
    var n = season === 'winter' ? 0 : 26, petals = { spring: ['#ff6fb0', '#ffd23f', '#b48bff'], summer: ['#ffd23f', '#ffffff', '#ff6f6f'], autumn: ['#ff9a3d', '#e35d4f', '#ffd23f'] }[season];
    for (var f = 0; f < n; f++) {
      B.at(on(f * 2.399, r0 - .1 + (f * 53 % 40) / 13, f, k)); B.add(cyl(T, .018, .022, .2, 5), '#5cb86a', 0, .1, 0);
      B.add(ball(T, .085, { w: 8, h: 6 }), petals[f % 3], 0, .22, 0, { sy: .55 }); B.add(ball(T, .035, { w: 6, h: 5 }), '#fff3b0', 0, .265, 0);
    }
    if (season === 'winter') {
      B.at(on(-1.15, r0 + .9, .6, k)); B.add(ball(T, .42), '#ffffff', 0, .34, 0); B.add(ball(T, .3), '#ffffff', 0, .88, 0); B.add(cone(T, .05, .24, 8), '#ff8a3d', 0, .9, .36, { rx: Math.PI / 2 });
      B.add(ball(T, .035, { w: 6, h: 5 }), '#3b2a5a', -.1, .97, .27); B.add(ball(T, .035, { w: 6, h: 5 }), '#3b2a5a', .1, .97, .27); B.add(new T.TorusGeometry(.24, .06, 8, 18), '#ff5fa2', 0, .66, 0, { rx: Math.PI / 2 }); B.add(cyl(T, .17, .19, .22, 12), '#a07bff', 0, 1.2, 0);
      var sm = new T.Vector3(0, .8, 0).applyMatrix4(on(-1.15, r0 + .9, .6, k));
      this.touchables.push({ r: 44, pos: function () { return sm; }, touch: function () { QB.sfx('love'); st.burst(sm.clone(), ['❄️', '💙'], 7, { up: 1.4, size: .3 }); } });
      for (var pr = 0; pr < 4; pr++) { B.at(on(1.05 + pr * .14, r0 + .5 + pr % 2 * .5, pr, k)); B.add(box(T, .42, .36, .42, .06), ['#ff5fa2', '#34d6c4', '#ffd23f', '#a07bff'][pr], 0, .16, 0); B.add(box(T, .1, .38, .44, .02), '#ffffff', 0, .16, 0); B.add(box(T, .44, .38, .1, .02), '#ffffff', 0, .16, 0); }
    }
    if (season === 'autumn') for (var pk = 0; pk < 6; pk++) { B.at(on((pk % 2 ? 1 : -1) * (1 + pk * .13), r0 + .3 + pk % 3 * .35, pk, k * (pk % 3 ? .7 : 1))); for (var s2 = 0; s2 < 6; s2++) B.add(ball(T, .2, { w: 10, h: 8 }), '#ff8a1f', Math.cos(s2 / 6 * PI2) * .12, .17, Math.sin(s2 / 6 * PI2) * .12, { sx: .8, sz: .8 }); B.add(cyl(T, .025, .04, .14, 6), '#4c8a2a', 0, .4, 0); }
    var me = B.at(null).soft(); me.receiveShadow = true; this.scene.add(me);
    this.scene.add(new T.Mesh(L.geometry(), new T.MeshBasicMaterial({ vertexColors: true })));
    var tr = []; [[-.3, 3.3, 1.15], [.42, 2.6, 1], [-1.02, 2.9, 1.2], [1.08, 2.6, 1.1], [-.02, 6, 1.3], [-1.5, 2.2, .95], [1.5, 2.6, 1], [.95, 5.2, 1.3], [-.85, 5.6, 1.3]].forEach(function (t, i) { tr.push([on(t[0], r0 + t[1], i, t[2] * k)]); });
    this.trees(tr, season);
    this.skyThings(o.sx || 3.1, o.sy || 1.15, o.sz || -9, o.sk || 1);
    if (this.part === 'night') this.stars(150, 40);
    var ch = { winter: '❄️', spring: '🌸', autumn: '🍂' }[season];
    if (ch) this.falling(ch, season === 'winter' ? 70 : 22, 6 * k, 6); else if (!QB.calm()) this.butterflies(3, 3 * k);
    chain(this, function () { st.dim(QB.drowsy || 0); });
  };
  S.butterflies = function (n, R) {
    var st = this, list = []; for (var i = 0; i < n; i++) { var s = spriteOf(this, '🦋', .42); s.userData.a = i * 2.1; this.scene.add(s); list.push(s); }
    chain(this, function (dt) { list.forEach(function (s, i) { s.userData.a += dt * (.35 + i * .08); s.position.set(Math.cos(s.userData.a) * R, 1.3 + Math.sin(st.time * 2 + i) * .3, Math.sin(s.userData.a) * R * .6 - 1); s.scale.x = .42 * (.55 + .45 * Math.abs(Math.sin(st.time * 9 + i))); }); });
  };

  /* ------------------------------------------------------------------ the six places of Cube story time (floor at y = 0) */
  S.scenery = function (name) {
    var T = this.T, B = QB.builder(T), st = this, i, L = QB.builder(T);
    if (name === 'garden' || name === 'snow') {
      this.nature({ season: name === 'snow' ? 'winter' : QB.nature() === 'winter' ? 'spring' : QB.nature(), part: 'day', R: 11, y: 0, clear: 2.1, sx: 3.4, sy: 3.3, sz: -9, k: .95 });
      return;
    }
    if (name === 'beach') {
      this.sky('day');
      B.add(new T.SphereGeometry(11, 48, 24, 0, PI2, 0, 1.1), ['#ffd58a', '#ffeabf'], 0, -11, 0);
      B.add(new T.SphereGeometry(11.12, 48, 20, Math.PI * 1.06, Math.PI * .88, .28, .8), ['#3fb7e8', '#8fe0f5'], 0, -11.05, 0);
      [[-2.5, -1.9, 1], [2.9, -1.5, 1.15]].forEach(function (p) {
        for (var s = 0; s < 6; s++) B.add(cyl(T, .1, .12, .36, 8), s % 2 ? '#b98253' : '#c99462', p[0] + s * s * .018 * (p[0] < 0 ? 1 : -1), .1 + s * .33, p[1], { s: p[2] });
        var tx = p[0] + 25 * .018 * (p[0] < 0 ? 1 : -1); for (var l = 0; l < 7; l++) { var a = l / 7 * PI2; B.add(ball(T, .5, { w: 10, h: 6 }), ['#2fa866', '#7ddb7a'], tx + Math.cos(a) * .5, 1.98 * p[2] - .08, p[1] + Math.sin(a) * .5, { sx: 1.25, sy: .16, sz: .36, ry: -a, rz: -.28 }); }
      });
      for (i = 0; i < 8; i++) { var u = i / 8 * PI2; B.add(new T.ConeGeometry(.95, .4, 3, 1, false, u, PI2 / 8), i % 2 ? '#ff5fa2' : '#ffffff', 1.45, 1.75, -1.7); } B.add(cyl(T, .035, .035, 1.8, 8), '#ffffff', 1.45, .85, -1.7);
      [[-1.5, 1.1, '#ff8a3d'], [2.3, .9, '#ff6f91'], [-2.7, .5, '#ffd23f']].forEach(function (p) { for (var q = 0; q < 5; q++) B.add(ball(T, .13, { w: 8, h: 6 }), p[2], p[0] + Math.cos(q / 5 * PI2) * .11, .02, p[1] + Math.sin(q / 5 * PI2) * .11, { sx: 1.3, sy: .4, sz: .6, ry: -q / 5 * PI2 }); });
      B.add(cyl(T, .22, .16, .34, 14), '#34d6c4', -.1, .13, -1.6); B.add(cone(T, .3, .4, 12), '#ffdf9e', .55, .14, -1.75);
      this.skyThings(3.4, 3.2, -9, 1);
    } else if (name === 'moon') {
      this.sky('night'); this.el.classList.add('qb-sky-space');
      B.add(new T.SphereGeometry(9, 48, 26, 0, PI2, 0, 1.2), ['#b9b3d9', '#e9e4ff'], 0, -9, 0);
      for (i = 0; i < 13; i++) { var az = i * 2.4, arc = (2.3 + i * .33) / 9, nx = Math.sin(arc) * Math.sin(az), nz = -Math.sin(arc) * Math.cos(az), ny = Math.cos(arc), r = .24 + (i % 4) * .13; B.add(new T.TorusGeometry(r, .07, 7, 20), '#cfc8ee', nx * 9, ny * 9 - 9 + .01, nz * 9, { rx: Math.PI / 2 + nz, ry: nx }); B.add(cyl(T, r, r, .02, 18), '#aba4d0', nx * 9, ny * 9 - 9, nz * 9, { rx: nz, rz: -nx }); }
      // a little rocket waits behind them
      B.add(cyl(T, .32, .36, .9, 18), '#ffffff', -2.1, .72, -1.7); B.add(cone(T, .33, .55, 18), '#ff5fa2', -2.1, 1.44, -1.7); B.add(ball(T, .13), '#6cc6ff', -2.1, .9, -1.39, { sz: .4 }); B.add(new T.TorusGeometry(.14, .035, 8, 18), '#ffd23f', -2.1, .9, -1.36);
      [0, 1, 2].forEach(function (f) { var a = f / 3 * PI2 + .5; B.add(box(T, .08, .5, .34, .03), '#ff8a3d', -2.1 + Math.cos(a) * .4, .28, -1.7 + Math.sin(a) * .4, { ry: -a + Math.PI / 2 }); });
      B.add(cyl(T, .02, .02, 1.1, 6), '#ffffff', 2.2, .5, -1.2); B.add(box(T, .55, .34, .03, .02), '#34d6c4', 2.47, .88, -1.2);
      this.stars(220, 40);
      var earth = QB.builder(T); earth.add(ball(T, .85, { w: 24, h: 18 }), ['#3f8fe8', '#7cc4ff'], 0, 0, 0); [[-.4, .3, .62, .35], [.35, -.1, .7, .3], [.05, .62, .45, .28], [-.2, -.5, .6, .24]].forEach(function (c) { earth.add(ball(T, c[3]), '#6fd08c', c[0], c[1], c[2], { sz: .5 }); });
      var em = earth.mesh(); em.position.set(3, 3.1, -8); this.scene.add(em); chain(this, function (dt) { if (!QB.calm()) em.rotation.y += dt * .12; });
      this.touchables.push({ r: 50, pos: function () { return em.position; }, touch: function () { QB.sfx('love'); st.burst(em.position.clone(), '💙', 6, { up: 1, g: .2, size: .5 }); } });
    } else if (name === 'kitchen' || name === 'bed') {
      var kit = name === 'kitchen'; this.sky(kit ? 'day' : 'night');
      this.el.classList.add(kit ? 'qb-room-kitchen' : 'qb-room-bed');
      B.add(box(T, 11, .3, 7, .05), kit ? '#ffe6c4' : '#cdb9ff', 0, -.15, 0); B.add(box(T, 11, 5.4, .2, .05), kit ? ['#fff3d9', '#ffdfe9'] : ['#8f7be0', '#5d4bb0'], 0, 2.5, -2.7);
      if (kit) for (i = 0; i < 44; i++) { var cx = i % 11, cz = Math.floor(i / 11); if ((cx + cz) % 2) B.add(new T.BoxGeometry(1, .012, 1), '#ffd3a1', cx - 5, .003, cz - 1.7); }
      else { B.add(cyl(T, 2.3, 2.3, .05, 36), '#ff9cc8', 0, .02, .2); B.add(cyl(T, 1.8, 1.8, .06, 36), '#ffd9ea', 0, .025, .2); }
      // a window with the sky in it
      L.add(new T.PlaneGeometry(1.5, 1.3), kit ? ['#d8f4ff', '#8fd8ff'] : ['#3b3f96', '#1f1d5a'], kit ? 0 : 1.75, 2.45, -2.58); B.add(box(T, 1.75, .13, .16, .04), '#ffffff', kit ? 0 : 1.75, 1.76, -2.54); B.add(box(T, 1.75, .13, .16, .04), '#ffffff', kit ? 0 : 1.75, 3.14, -2.54);
      [-.8, 0, .8].forEach(function (x) { B.add(box(T, .1, 1.4, .13, .03), '#ffffff', (kit ? 0 : 1.75) + x, 2.45, -2.54); });
      if (kit) {
        B.add(box(T, 3, 1.15, 1, .1), '#34d6c4', -3.1, .56, -2); B.add(box(T, 3.1, .13, 1.1, .05), '#ffffff', -3.1, 1.18, -2); B.add(box(T, 2.2, 1.15, 1, .1), '#ff9cc8', 2.9, .56, -2); B.add(box(T, 2.3, .13, 1.1, .05), '#ffffff', 2.9, 1.18, -2);
        [[-3.9], [-2.4], [2.4], [3.4]].forEach(function (p) { B.add(ball(T, .07, { w: 8, h: 6 }), '#ffd23f', p[0], .75, -1.47); });
        B.add(cyl(T, .36, .32, .42, 20), '#ff5f5f', 2.6, 1.45, -1.9); B.add(ball(T, .37, { half: true }), '#ff8f8f', 2.6, 1.66, -1.9, { sy: .4 }); B.add(ball(T, .06, { w: 8, h: 6 }), '#ffd23f', 2.6, 1.84, -1.9);
        B.add(cyl(T, .24, .15, .3, 16), '#ffd23f', -2.6, 1.4, -1.9); [['#ff5f5f', -2.72], ['#ff8a3d', -2.52], ['#8bd450', -2.6]].forEach(function (a, j) { B.add(ball(T, .13), a[0], a[1], 1.6 + j % 2 * .05, -1.85 - j * .06); });
        B.add(box(T, .9, 1.7, .9, .12), '#ffffff', -4.9, .9, -1.9);
      } else {
        B.add(box(T, 2.5, .5, 1.5, .12), '#ffffff', -2.3, .3, -1.8); B.add(box(T, 2.4, .28, 1.4, .12), '#ffd23f', -2.2, .62, -1.75); B.add(box(T, .18, 1.35, 1.6, .08), '#ff5fa2', -3.55, .66, -1.8); B.add(box(T, .55, .24, .95, .12), '#fff6fb', -3.1, .83, -1.75);
        B.add(cyl(T, .32, .32, .6, 18), '#34d6c4', 2.9, .3, -1.9); B.add(cyl(T, .05, .05, .4, 8), '#ffffff', 2.9, .8, -1.9); L.add(cyl(T, .2, .36, .4, 18), '#ffe9a0', 2.9, 1.15, -1.9);
        B.add(box(T, .9, .55, .6, .1), '#ff8a3d', .4, .27, -2.1); B.add(ball(T, .24), '#6cc6ff', .2, .66, -2.1); B.add(box(T, .3, .3, .3, .06), '#ff5fa2', .58, .66, -2.1, { ry: .4 });
        for (i = 0; i < 9; i++) L.add(ball(T, .035, { w: 6, h: 5 }), '#fff2b0', -3.6 + i * .5, 3.2 + (i * 7 % 4) * .22, -2.56);
        var mo = spriteOf(this, '🌙', .7); mo.position.set(2.05, 2.6, -2.5); this.scene.add(mo);
      }
    }
    var me = B.soft(); me.receiveShadow = true; this.scene.add(me);
    if (L.count) this.scene.add(new T.Mesh(L.geometry(), new T.MeshBasicMaterial({ vertexColors: true })));
    chain(this, function () { st.dim(QB.drowsy || 0); });
  };

  /* Seasonal ring on the World's sand (it was 16 pictures and 60 snowflakes, each its own draw call). */
  S.decorate = function (season) {
    if (this.kind !== 'world' || !season) return;
    var T = this.T, n = 16, R = Math.max(this.W, this.D) * .62, list = [], s = { halloween: 'autumn', winter: 'winter', spring: 'spring', summer: 'summer' }[season];
    for (var i = 0; i < n; i++) { var a = i / n * PI2 + .2; list.push([new T.Matrix4().compose(new T.Vector3(Math.cos(a) * R, -.17, Math.sin(a) * R), new T.Quaternion(), new T.Vector3().setScalar(1.25 + i % 3 * .2))]); }
    this.trees(list, s);
    if (s === 'winter') this.falling('❄️', 90, this.W * .6, 9); else if (s !== 'summer') this.falling(s === 'spring' ? '🌸' : '🍂', 26, this.W * .6, 8);
  };
})();
