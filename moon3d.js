/* ==========================================================
   LUNARIS — Girişteki 3B Ay (moon3d.js)
   Tek küre, tek gölgelendirici; kütüphane yok.
   - Aydınlanma GERÇEK evre açısından gelir (Astronomy Engine); dolunay
     gerçekte olduğu gibi gölgesizdir, süs için sahte gölge eklenmez.
   - Yüzey yönü gerçek librasyondan; üstüne çok hafif bir salınım biner.
   - Sürükleyince döner, bırakınca Dünya'ya bakan yüzüne geri yaylanır.
   Ölçü: ekran dışında ve gizli sekmede çizim durur; en çok 30 kare/sn;
   cihaz yavaşsa ya da "hareketi azalt" açıksa tek kare çizilir.
   WebGL2 yoksa öğe gizli kalır, sayfanın geri kalanı etkilenmez.
   Doku: scripts/bake-moon.py
   ========================================================== */
(function () {
  'use strict';

  var VERT = '#version 300 es\nin vec2 p;out vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
  var FRAG = [
    '#version 300 es',
    'precision highp float;',
    'in vec2 v; out vec4 o;',
    'uniform sampler2D uAlb, uHgt;',
    'uniform mat3 uRot;',   /* görüş uzayı -> Ay yüzeyi */
    'uniform vec3 uSun;',   /* görüş uzayında Güneş yönü */
    'uniform float uPx;',   /* bir pikselin disk birimindeki boyu */
    'const float PI = 3.14159265;',
    'void main(){',
    '  float r2 = dot(v, v);',
    '  float r = sqrt(r2);',
    '  float a = 1. - smoothstep(1. - 1.5 * uPx, 1., r);',
    '  if (a <= 0.) { o = vec4(0.); return; }',
    '  vec3 n = vec3(v, sqrt(max(1. - r2, 0.)));',
    '  vec3 m = uRot * n;',
    '  vec2 uv = vec2(atan(m.x, m.z) / (2. * PI) + .5, .5 - asin(clamp(m.y, -1., 1.)) / PI);',
    /* 180° dikişinde türev sıçramasın: iki açılımdan küçük türevli olanı al */
    '  vec2 uw = vec2(fract(uv.x + .5) - .5, uv.y);',
    '  vec2 dx = dFdx(uv), dy = dFdy(uv), ex = dFdx(uw), ey = dFdy(uw);',
    '  if (abs(ex.x) + abs(ey.x) < abs(dx.x) + abs(dy.x)) { dx = ex; dy = ey; }',
    '  float alb = textureGrad(uAlb, uv, dx, dy).r;',
    /* Yükseklikten yüzey eğimi: doğu ve kuzey teğetleri boyunca fark */
    '  vec2 e = vec2(1. / 2048., 1. / 1024.) * 1.25;',
    '  float hE = textureGrad(uHgt, uv + vec2(e.x, 0.), dx, dy).r - textureGrad(uHgt, uv - vec2(e.x, 0.), dx, dy).r;',
    '  float hN = textureGrad(uHgt, uv - vec2(0., e.y), dx, dy).r - textureGrad(uHgt, uv + vec2(0., e.y), dx, dy).r;',
    '  float cl = max(sqrt(max(1. - m.y * m.y, 0.)), .12);',
    '  vec3 E = normalize(vec3(m.z, 0., -m.x) + vec3(1e-5, 0., 0.));',
    '  vec3 N = cross(m, E);',
    '  vec3 bm = normalize(m - (E * hE / cl + N * hN) * 1.9);',
    '  vec3 bn = bm * uRot;',   /* devrik ile görüş uzayına */
    '  float g = dot(n, uSun);',
    '  float day = smoothstep(-.05, .09, g);',
    '  float ml = max(dot(bn, uSun), 0.);',
    '  float mv = max(bn.z, .05);',
    /* Ay tozu kenarda kararmaz: Lommel-Seeliger ağırlıklı, az Lambert */
    '  float lit = mix(ml, 2. * ml / (ml + mv + .08), .62) * day;',
    '  vec3 warm = mix(vec3(.74, .71, .80), vec3(1.0, .955, .86), smoothstep(.3, .85, alb));',
    '  vec3 c = warm * pow(alb, 1.35) * lit * 1.12;',
    /* Dünya ışığı: karanlık yüz tamamen kaybolmaz, menekşe tonlu */
    '  c += vec3(.190, .150, .285) * (.18 + alb * .82) * (1. - day * .85) * (.55 + .45 * n.z);',
    '  c += vec3(.42, .32, .58) * pow(1. - n.z, 3.) * (.30 + .10 * day);',
    '  c = c / (1. + max(c - .82, 0.) * .8);',
    '  o = vec4(c * a, a);',
    '}'
  ].join('\n');

  var LIFE = { sway: [4.5, 2.4], point: [9, 6], frameMs: 1000 / 30 };
  var RAD = Math.PI / 180;

  function phaseDegAt(date) {
    try {
      if (window.Astronomy && Astronomy.MoonPhase) return Astronomy.MoonPhase(date);
    } catch (e) { /* aşağıdaki ortalama döngü */ }
    var c = ((date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000 / 29.530588853) % 1;
    return (c < 0 ? c + 1 : c) * 360;
  }
  function librationAt(date) {
    try {
      if (window.Astronomy && Astronomy.Libration) {
        var l = Astronomy.Libration(date);
        return [l.elon, l.elat];
      }
    } catch (e) { /* ortalama yüz */ }
    return [0, 0];
  }
  /* 0° yeni ay (Güneş Ay'ın arkasında), 90° ilk dördün (kuzey yarımkürede sağ
     taraf aydınlık), 180° dolunay. Ekliptik eğimi kadar küçük bir düşey pay var. */
  function sunDir(phaseDeg) {
    var t = phaseDeg * RAD, y = 0.09, k = Math.sqrt(1 - y * y);
    return [Math.sin(t) * k, y, -Math.cos(t) * k];
  }

  function init() {
    var box = document.getElementById('heroMoon');
    var cv = box && box.querySelector('canvas');
    var art = box && box.closest('.hero-art');
    if (!cv || !art) return;

    var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
    var opts = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' };
    var still = false;
    var gl = cv.getContext('webgl2', Object.assign({ failIfMajorPerformanceCaveat: true }, opts));
    if (!gl) { still = true; gl = cv.getContext('webgl2', opts); } /* yazılımla çizim: tek kare */
    if (!gl) return;

    var U, S = {
      ready: false, visible: true, raf: 0, last: 0, t: 0,
      sun: null, lib: [0, 0], lon: 0, lat: 0, drag: null, spin: [0, 0], vel: [0, 0],
      aim: [0, 0], slow: 0
    };

    function build() {
      function sh(type, src) {
        var s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        return s;
      }
      var pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.bindAttribLocation(pr, 0, 'p');
      gl.linkProgram(pr); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      U = {};
      ['uAlb', 'uHgt', 'uRot', 'uSun', 'uPx'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
      gl.uniform1i(U.uAlb, 0); gl.uniform1i(U.uHgt, 1);
    }

    function loadImage(src) {
      return new Promise(function (ok, no) {
        var im = new Image();
        im.decoding = 'async';
        im.onload = function () { ok(im); };
        im.onerror = function () { no(new Error(src)); };
        im.src = src;
      });
    }
    function texture(unit, im) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    function resize() {
      var px = Math.round(cv.clientWidth * Math.min(window.devicePixelRatio || 1, 1.75));
      if (px && cv.width !== px) { cv.width = cv.height = px; }
    }
    function updateSky() {
      var now = new Date();
      S.phase = phaseDegAt(now);
      S.sun = sunDir(S.phase);
      S.lib = librationAt(now);
    }

    function draw() {
      resize();
      if (!cv.width || gl.isContextLost()) return;
      var calm = still || reduceMQ.matches;
      var lon = S.lib[0] + S.lon + S.spin[0], lat = S.lib[1] + S.lat + S.spin[1];
      if (!calm) {
        lon += Math.sin(S.t * 0.26) * LIFE.sway[0];
        lat += Math.sin(S.t * 0.17 + 1.1) * LIFE.sway[1];
      }
      var a = lon * RAD, b = Math.max(-88, Math.min(88, lat)) * RAD;
      var ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      /* sütun öncelikli: görüş (x sağ, y yukarı, z bize) -> yüzey; merkez = (lat, lon) */
      gl.uniformMatrix3fv(U.uRot, false, [ca, 0, -sa, -sb * sa, cb, -sb * ca, cb * sa, sb, cb * ca]);
      gl.uniform3fv(U.uSun, S.sun);
      gl.uniform1f(U.uPx, 2 / cv.width);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function active() { return S.ready && S.visible && !document.hidden; }
    function settled() {
      return !S.drag && Math.abs(S.spin[0]) + Math.abs(S.spin[1]) + Math.abs(S.vel[0]) + Math.abs(S.vel[1]) < 0.02;
    }
    function frame(now) {
      S.raf = 0;
      if (!active()) { S.last = 0; return; }
      var gap = S.last ? now - S.last : LIFE.frameMs;
      if (S.last && gap < LIFE.frameMs - 4 && !S.drag) { S.raf = requestAnimationFrame(frame); return; }
      var dt = Math.min(gap, 60) / 1000;
      /* Art arda yavaş kareler: bu cihazda sürekli çizme */
      if (S.last) { S.slow = gap > 70 ? S.slow + 1 : Math.max(0, S.slow - 0.5); if (S.slow > 24) still = true; }
      S.last = now; S.t += dt;
      if (!S.drag) { /* geri yaylanma: hafif sönümlü yay */
        for (var i = 0; i < 2; i++) {
          S.vel[i] += (-7 * S.spin[i] - 4.6 * S.vel[i]) * dt;
          S.spin[i] += S.vel[i] * dt;
        }
      }
      var k = 1 - Math.exp(-dt * 3.2);
      S.lon += (S.aim[0] - S.lon) * k;
      S.lat += (S.aim[1] - S.lat) * k;
      draw();
      if ((still || reduceMQ.matches) && settled()) { S.last = 0; return; }
      S.raf = requestAnimationFrame(frame);
    }
    function wake() { if (!S.raf && active()) S.raf = requestAnimationFrame(frame); }

    /* İmleç: Ay hafifçe o yöne döner (yalnız fare; dokunmada sahte hover olmaz) */
    art.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || S.drag || still || reduceMQ.matches) return;
      var r = art.getBoundingClientRect();
      S.aim[0] = -((e.clientX - r.left) / r.width * 2 - 1) * LIFE.point[0];
      S.aim[1] = ((e.clientY - r.top) / r.height * 2 - 1) * LIFE.point[1];
    });
    art.addEventListener('pointerleave', function () { S.aim[0] = S.aim[1] = 0; });

    /* Sürükle-döndür. touch-action: pan-y — dikey kaydırma sayfanın olarak kalır */
    cv.addEventListener('pointerdown', function (e) {
      if (!S.ready || S.drag || e.button > 0) return;
      S.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
      S.vel = [0, 0];
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* işaretçi çoktan kalktı */ }
      box.classList.add('is-dragging');
      wake();
    });
    cv.addEventListener('pointermove', function (e) {
      var d = S.drag;
      if (!d || d.id !== e.pointerId) return;
      var k = 110 / Math.max(cv.clientWidth, 1), dt = Math.max(e.timeStamp - d.at, 8) / 1000;
      var dx = -(e.clientX - d.x) * k, dy = (e.clientY - d.y) * k;
      S.spin[0] += dx;
      S.spin[1] = Math.max(-70, Math.min(70, S.spin[1] + dy));
      S.vel = [Math.max(-300, Math.min(300, dx / dt)), Math.max(-200, Math.min(200, dy / dt))];
      d.x = e.clientX; d.y = e.clientY; d.at = e.timeStamp;
    });
    function release(e) {
      if (!S.drag || S.drag.id !== e.pointerId) return;
      if (e.timeStamp - S.drag.at > 90) S.vel = [0, 0];
      /* Tam turlar geri sarılmasın: en kısa yoldan dön */
      S.spin[0] = ((S.spin[0] + 180) % 360 + 360) % 360 - 180;
      S.drag = null;
      box.classList.remove('is-dragging');
      wake();
    }
    cv.addEventListener('pointerup', release);
    cv.addEventListener('pointercancel', release);

    document.addEventListener('visibilitychange', function () { S.last = 0; if (!document.hidden) { updateSky(); wake(); } });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { S.visible = en[en.length - 1].isIntersecting; S.last = 0; wake(); }).observe(cv);
    }
    window.addEventListener('resize', wake);
    if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', wake);
    setInterval(function () { if (active()) { updateSky(); wake(); } }, 600000);

    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); S.ready = false; box.classList.remove('is-ready'); });
    cv.addEventListener('webglcontextrestored', start);

    function start() {
      Promise.all([loadImage('assets/moon/moon-albedo.webp'), loadImage('assets/moon/moon-height.webp')]).then(function (im) {
        if (gl.isContextLost()) return;
        build(); texture(0, im[0]); texture(1, im[1]);
        updateSky();
        S.ready = true; S.last = 0;
        draw();
        box.classList.add('is-ready');
        wake();
      }).catch(function (e) { console.warn('3B Ay yüklenemedi:', e && e.message); });
    }
    start();

    window.LunarisMoon3D = {
      state: function () { return { ready: S.ready, still: still || reduceMQ.matches, running: !!S.raf, phase: S.phase, spin: S.spin.slice() }; }
    };
  }

  /* İlk boyamayı bekletme: sayfa yüklendikten sonra, boşta */
  function boot() { (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(init, { timeout: 1500 }); }
  if (document.readyState === 'complete') boot(); else window.addEventListener('load', boot);
})();
