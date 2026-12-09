/* ══════════════════════════════════════════════════════════════════
   LUNARIS — Gök Mekaniği (canlı efemeris simülasyonu)

   Gezegenlerin gerçek jeosantrik konumları Astronomy Engine ile
   hesaplanır (tarih ekliptiği). İki görünüm:
     • Zodyak Çarkı  — her gezegen kendi izinde, retrolar ve açılar canlı
     • Gezegen Dansı — Dünya merkezli gerçek uzaklıklar; retro ilmekleri
                       ve Venüs'ün 8 yılda çizdiği beş yapraklı gül

   Performans: tek bir GeoVector çağrısı 0,1–4 ms sürüyor (Plüton en
   pahalısı). Bu yüzden her gök cismi sabit adımlı bir zaman ızgarasında
   örneklenip önbelleğe alınır, aradaki anlar kübik (Catmull–Rom)
   aralamayla bulunur — hata yay saniyesi mertebesinde, motorun kendi
   ±1′ doğruluğunun çok altında. İz örnekleri kare başına süre bütçesiyle
   doldurulur; ekran dışında ya da sekme gizliyken hiçbir şey çizilmez.

   Zaman kuralı: motor her zaman gerçek UTC anı alır (Date.UTC tabanlı),
   asla yerel saati UT gibi değil.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var J2000_MS = Date.UTC(2000, 0, 1, 12);
  var DAY_MS = 86400000;
  var MIN_MS = Date.UTC(1900, 0, 1);
  var MAX_MS = Date.UTC(2100, 11, 31);
  var VS = '︎'; /* metin sunumu: Android'de emoji yerine glif */

  var BODIES = [
    { id: 'Sun',     g: '☉', c: '#F0C674', step: 2,   r: 0.80 },
    { id: 'Moon',    g: '☽', c: '#F1E9D8', step: 0.5, r: 0.755 },
    { id: 'Mercury', g: '☿', c: '#B9AEE0', step: 1,   r: 0.71 },
    { id: 'Venus',   g: '♀', c: '#E9A8C4', step: 2,   r: 0.665 },
    { id: 'Mars',    g: '♂', c: '#E8705F', step: 3,   r: 0.62 },
    { id: 'Jupiter', g: '♃', c: '#E2B977', step: 8,   r: 0.575 },
    { id: 'Saturn',  g: '♄', c: '#CDBB92', step: 10,  r: 0.53 },
    { id: 'Uranus',  g: '♅', c: '#86D6DC', step: 15,  r: 0.485 },
    { id: 'Neptune', g: '♆', c: '#7D9BF2', step: 20,  r: 0.44 },
    { id: 'Pluto',   g: '♇', c: '#A98BC6', step: 30,  r: 0.395 }
  ];
  var BY_ID = {};
  BODIES.forEach(function (b) { b.cache = new Map(); BY_ID[b.id] = b; });

  /* Çark görünümünde iz uzunluğu (gün) — Gezegen Dansı'nda ayrı */
  var WHEEL_TRAIL = { Sun: 30, Moon: 3, Mercury: 60, Venus: 90, Mars: 120, Jupiter: 365, Saturn: 365, Uranus: 730, Neptune: 730, Pluto: 900 };
  var LOOP_SET = [
    { id: 'Sun',     days: 365,  short: 365, k: 2 },
    { id: 'Mercury', days: 696,  short: 90,  k: 1 },  /* 6 kavuşum döngüsü */
    { id: 'Venus',   days: 2922, short: 120, k: 2 },  /* 8 yıl = 5 kavuşum döngüsü → gül */
    { id: 'Mars',    days: 3120, short: 180, k: 1 }   /* 4 kavuşum döngüsü */
  ];
  var LOOP_MAX_AU = 2.75;

  var SIGN_G = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
  /* Ateş, Toprak, Hava, Su döngüsü */
  var ELEM_FILL = ['rgba(232,112,95,0.10)', 'rgba(95,168,138,0.10)', 'rgba(134,214,220,0.08)', 'rgba(139,95,191,0.12)'];

  var ASPECTS = [
    { k: 'conj', a: 0,   orb: 8, g: '☌', c: '240,198,116' },
    { k: 'sext', a: 60,  orb: 4, g: '⚹', c: '56,189,248' },
    { k: 'sq',   a: 90,  orb: 6, g: '□', c: '244,63,94' },
    { k: 'tri',  a: 120, orb: 6, g: '△', c: '56,189,248' },
    { k: 'opp',  a: 180, orb: 8, g: '☍', c: '244,63,94' }
  ];

  var T = {
    tr: {
      bodies: { Sun: 'Güneş', Moon: 'Ay', Mercury: 'Merkür', Venus: 'Venüs', Mars: 'Mars', Jupiter: 'Jüpiter', Saturn: 'Satürn', Uranus: 'Uranüs', Neptune: 'Neptün', Pluto: 'Plüton' },
      signs: ['Koç', 'Boğa', 'İkizler', 'Yengeç', 'Aslan', 'Başak', 'Terazi', 'Akrep', 'Yay', 'Oğlak', 'Kova', 'Balık'],
      aspects: { conj: 'Kavuşum', sext: 'Sekstil', sq: 'Kare', tri: 'Üçgen', opp: 'Karşıt' },
      phases: ['Yeni Ay', 'Büyüyen Hilal', 'İlk Dördün', 'Büyüyen Şişkin Ay', 'Dolunay', 'Küçülen Şişkin Ay', 'Son Dördün', 'Küçülen Hilal'],
      lit: 'aydınlık', noRetro: 'Retro gezegen yok — hepsi ileri yönde', noAspect: 'Sıkı açı yok',
      play: 'Oynat', pause: 'Duraklat', reverse: 'Zaman yönünü çevir', forward: 'İleri akış', backward: 'Geri akış',
      speeds: ['1 saat / sn', '1 gün / sn', '1 hafta / sn', '1 ay / sn', '1 yıl / sn'],
      captionWheel: 'Dış halka zodyak, iç halkalar gezegen izleri. Pembe iz retro hareketi, merkezdeki çizgiler açıları gösterir. Sürükleyerek zamanı kaydır.',
      captionLoops: "Dünya merkezde. Gezegenler gerçek uzaklıklarıyla: retro ilmekleri buradan doğar. Venüs 8 yılda beş yapraklı bir gül çizer (8 Dünya yılı ≈ 13 Venüs yılı). Uzun izini görmek için bir gezegene dokun.",
      au: 'AB', birthNeed: 'Doğum anını görmek için önce Derin Analiz bölümünde doğum bilgilerini gir.',
      birthBadge: 'Doğum anın', canvasLabel: 'Gökyüzü simülasyonu', rangeLabel: 'Zaman çizelgesi (1900–2100)',
      jumped: 'Gökyüzü şu ana ayarlandı: ', retroWord: 'retro', utc: 'UTC', focusOn: 'Uzun iz: '
    },
    en: {
      bodies: { Sun: 'Sun', Moon: 'Moon', Mercury: 'Mercury', Venus: 'Venus', Mars: 'Mars', Jupiter: 'Jupiter', Saturn: 'Saturn', Uranus: 'Uranus', Neptune: 'Neptune', Pluto: 'Pluto' },
      signs: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'],
      aspects: { conj: 'Conjunction', sext: 'Sextile', sq: 'Square', tri: 'Trine', opp: 'Opposition' },
      phases: ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'],
      lit: 'illuminated', noRetro: 'No retrograde planets — all moving direct', noAspect: 'No tight aspects',
      play: 'Play', pause: 'Pause', reverse: 'Reverse time direction', forward: 'Forward', backward: 'Backward',
      speeds: ['1 hour / s', '1 day / s', '1 week / s', '1 month / s', '1 year / s'],
      captionWheel: 'Outer ring: the zodiac. Inner rings: planet trails. Pink trails mark retrograde motion; lines in the centre are aspects. Drag to scrub time.',
      captionLoops: 'Earth at the centre, planets at their true distances: this is where retrograde loops come from. Venus draws a five-petalled rose every 8 years (8 Earth years ≈ 13 Venus years). Tap a planet to follow its long trail.',
      au: 'AU', birthNeed: 'Enter your birth details in the Deep Reading section first to see your birth sky.',
      birthBadge: 'Your birth moment', canvasLabel: 'Sky simulation', rangeLabel: 'Timeline (1900–2100)',
      jumped: 'Sky set to: ', retroWord: 'retrograde', utc: 'UTC', focusOn: 'Long trail: '
    },
    ru: {
      bodies: { Sun: 'Солнце', Moon: 'Луна', Mercury: 'Меркурий', Venus: 'Венера', Mars: 'Марс', Jupiter: 'Юпитер', Saturn: 'Сатурн', Uranus: 'Уран', Neptune: 'Нептун', Pluto: 'Плутон' },
      signs: ['Овен', 'Телец', 'Близнецы', 'Рак', 'Лев', 'Дева', 'Весы', 'Скорпион', 'Стрелец', 'Козерог', 'Водолей', 'Рыбы'],
      aspects: { conj: 'Соединение', sext: 'Секстиль', sq: 'Квадрат', tri: 'Тригон', opp: 'Оппозиция' },
      phases: ['Новолуние', 'Растущий серп', 'Первая четверть', 'Растущая луна', 'Полнолуние', 'Убывающая луна', 'Последняя четверть', 'Убывающий серп'],
      lit: 'освещено', noRetro: 'Ретроградных планет нет — все движутся прямо', noAspect: 'Точных аспектов нет',
      play: 'Пуск', pause: 'Пауза', reverse: 'Сменить направление времени', forward: 'Вперёд', backward: 'Назад',
      speeds: ['1 час / с', '1 день / с', '1 неделя / с', '1 месяц / с', '1 год / с'],
      captionWheel: 'Внешнее кольцо — зодиак, внутренние — следы планет. Розовый след — ретроградное движение, линии в центре — аспекты. Перетащите, чтобы сдвинуть время.',
      captionLoops: 'Земля в центре, планеты на истинных расстояниях — отсюда ретроградные петли. Венера за 8 лет рисует пятилепестковую розу (8 земных лет ≈ 13 лет Венеры). Нажмите на планету, чтобы увидеть её длинный след.',
      au: 'а.е.', birthNeed: 'Сначала введите данные рождения в разделе «Глубокий анализ».',
      birthBadge: 'Момент вашего рождения', canvasLabel: 'Симуляция неба', rangeLabel: 'Шкала времени (1900–2100)',
      jumped: 'Небо установлено на: ', retroWord: 'ретро', utc: 'UTC', focusOn: 'Длинный след: '
    }
  };
  var LOCALE = { tr: 'tr-TR', en: 'en-GB', ru: 'ru-RU' };
  var SPEEDS = [1 / 24, 1, 7, 30.4375, 365.25]; /* gün / saniye */

  /* ── durum ── */
  var S = {
    ready: false, lang: 'tr', view: 'wheel', t: Date.now(), playing: false, dir: 1, speedIdx: 1,
    onScreen: false, raf: 0, lastFrame: 0, lastReadout: 0, pending: false,
    hover: null, drag: null, focus: 'Venus', birth: false, dpr: 1, size: 0, drawn: []
  };
  var el = {};
  var ctx = null;
  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function L() { return T[S.lang] || T.tr; }
  function norm(d) { d %= 360; return d < 0 ? d + 360 : d; }
  function wrap(d) { d = norm(d); return d > 180 ? d - 360 : d; }
  function utOf(ms) { return (ms - J2000_MS) / DAY_MS; }

  /* ── efemeris: önbellekli örnek + kübik aralama ── */
  function computeSample(b, n) {
    var ut = n * b.step, lon, dist;
    if (b.id === 'Moon') {
      var m = window.Astronomy.EclipticGeoMoon(ut);
      lon = m.lon; dist = m.dist;
    } else {
      var v = window.Astronomy.GeoVector(b.id, ut, true);
      lon = window.Astronomy.Ecliptic(v).elon; dist = v.Length();
    }
    var s = [lon, dist];
    b.cache.set(n, s);
    if (b.cache.size > 9000) { /* en eski girdileri at (Map ekleme sırası) */
      var it = b.cache.keys();
      for (var i = 0; i < 2000; i++) b.cache.delete(it.next().value);
    }
    return s;
  }
  function sample(b, n) { return b.cache.get(n) || computeSample(b, n); }

  function cr(p0, p1, p2, p3, f) {
    return 0.5 * ((2 * p1) + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f);
  }
  function crD(p0, p1, p2, p3, f) {
    return 0.5 * ((-p0 + p2) + 2 * (2 * p0 - 5 * p1 + 4 * p2 - p3) * f + 3 * (-p0 + 3 * p1 - 3 * p2 + p3) * f * f);
  }
  function bodyAt(b, ms) {
    var x = utOf(ms) / b.step, n = Math.floor(x), f = x - n;
    var s0 = sample(b, n - 1), s1 = sample(b, n), s2 = sample(b, n + 1), s3 = sample(b, n + 2);
    var l1 = s1[0], l0 = l1 + wrap(s0[0] - l1), l2 = l1 + wrap(s2[0] - l1), l3 = l2 + wrap(s3[0] - s2[0]);
    return {
      b: b,
      lon: norm(cr(l0, l1, l2, l3, f)),
      speed: crD(l0, l1, l2, l3, f) / b.step, /* derece / gün */
      dist: cr(s0[1], s1[1], s2[1], s3[1], f)
    };
  }
  function skyAt(ms) {
    var out = {};
    for (var i = 0; i < BODIES.length; i++) out[BODIES[i].id] = bodyAt(BODIES[i], ms);
    return out;
  }

  /* İz örnek indeksleri: en yeniden eskiye */
  function trailSpec(b, days, k) {
    var nNow = Math.floor(utOf(S.t) / b.step);
    var base = Math.floor(nNow / k) * k;
    var count = Math.max(2, Math.floor(days / (b.step * k)));
    return { base: base, k: k, count: count };
  }
  function activeTrails() {
    var list = [];
    if (S.view === 'wheel') {
      BODIES.forEach(function (b) {
        var days = WHEEL_TRAIL[b.id];
        var k = Math.max(1, Math.round(days / b.step / 90));
        list.push({ b: b, spec: trailSpec(b, days, k) });
      });
    } else {
      LOOP_SET.forEach(function (o) {
        var b = BY_ID[o.id], focused = o.id === S.focus;
        list.push({ b: b, focused: focused, spec: trailSpec(b, focused ? o.days : o.short, focused ? o.k : 1) });
      });
    }
    return list;
  }
  /* Eksik iz örneklerini süre bütçesi içinde doldur; hepsi bittiyse true */
  function fillTrails(trails, budgetMs) {
    var t0 = performance.now(), done = true, maxCount = 0;
    trails.forEach(function (tr) { if (tr.spec.count > maxCount) maxCount = tr.spec.count; });
    for (var j = 0; j <= maxCount; j++) {
      for (var i = 0; i < trails.length; i++) {
        var sp = trails[i].spec;
        if (j > sp.count) continue;
        var n = sp.base - j * sp.k;
        if (!trails[i].b.cache.has(n)) {
          if (performance.now() - t0 > budgetMs) return false;
          computeSample(trails[i].b, n);
        }
      }
    }
    return done;
  }

  /* ── çizim yardımcıları ── */
  function angOf(lon) { return Math.PI + lon * Math.PI / 180; } /* 0° Koç solda, saat yönünün tersine */
  function px(cx, r, lon) { return cx + r * Math.cos(angOf(lon)); }
  function py(cy, r, lon) { return cy - r * Math.sin(angOf(lon)); }
  var GLYPH_FONT = '"Segoe UI Symbol","Noto Sans Symbols 2","Noto Sans Symbols","Apple Symbols","DejaVu Sans",serif';

  function drawMoonDisc(cx, cy, r, phaseDeg) {
    var lit = '#F1E9D8', dark = 'rgba(11,7,20,0.92)';
    var k = Math.cos(phaseDeg * Math.PI / 180);
    var waxing = phaseDeg < 180;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = dark; ctx.fill();
    ctx.strokeStyle = 'rgba(241,233,216,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    /* aydınlık yarım: büyürken sağ, küçülürken sol (kuzey yarıküre görünümü) */
    ctx.beginPath();
    if (waxing) ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, false);
    else ctx.arc(cx, cy, r, Math.PI / 2, -Math.PI / 2, false);
    ctx.closePath(); ctx.fillStyle = lit; ctx.fill();
    /* sonlandırıcı elips: hilalde karanlık, şişkinde aydınlık */
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(0.01, r * Math.abs(k)), r, 0, 0, Math.PI * 2);
    ctx.fillStyle = k > 0 ? dark : lit; ctx.fill();
    ctx.restore();
  }

  function drawBackdrop(cx, cy, R) {
    var g = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, R * 1.05);
    g.addColorStop(0, 'rgba(41,23,63,0.95)');
    g.addColorStop(0.7, 'rgba(29,16,51,0.9)');
    g.addColorStop(1, 'rgba(11,7,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.04, 0, Math.PI * 2); ctx.fill();
  }

  function drawZodiacRing(cx, cy, rOut, rIn, glyphSize) {
    for (var s = 0; s < 12; s++) {
      var a0 = angOf(s * 30), a1 = angOf(s * 30 + 30);
      ctx.beginPath();
      ctx.arc(cx, cy, rOut, -a0, -a1, true);
      ctx.arc(cx, cy, rIn, -a1, -a0, false);
      ctx.closePath();
      ctx.fillStyle = ELEM_FILL[s % 4]; ctx.fill();
      ctx.strokeStyle = 'rgba(212,175,106,0.28)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px(cx, rIn, s * 30), py(cy, rIn, s * 30)); ctx.lineTo(px(cx, rOut, s * 30), py(cy, rOut, s * 30)); ctx.stroke();
      var mid = s * 30 + 15, rm = (rOut + rIn) / 2;
      ctx.fillStyle = 'rgba(240,198,116,0.92)';
      ctx.font = glyphSize + 'px ' + GLYPH_FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(SIGN_G[s] + VS, px(cx, rm, mid), py(cy, rm, mid));
    }
    ctx.strokeStyle = 'rgba(212,175,106,0.45)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, rOut, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, rIn, 0, Math.PI * 2); ctx.stroke();
    /* derece çentikleri */
    ctx.strokeStyle = 'rgba(212,175,106,0.38)';
    ctx.beginPath();
    for (var d = 0; d < 360; d += 5) {
      var len = d % 10 === 0 ? (rOut - rIn) * 0.22 : (rOut - rIn) * 0.12;
      ctx.moveTo(px(cx, rIn, d), py(cy, rIn, d));
      ctx.lineTo(px(cx, rIn + len, d), py(cy, rIn + len, d));
    }
    ctx.stroke();
  }

  function drawPlanetMarker(x, y, b, retro, size) {
    var glow = ctx.createRadialGradient(x, y, 0, x, y, size * 1.25);
    glow.addColorStop(0, hexA(b.c, 0.55)); glow.addColorStop(1, hexA(b.c, 0));
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, size * 1.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(11,7,20,0.88)'; ctx.beginPath(); ctx.arc(x, y, size * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = retro ? 'rgba(244,63,94,0.95)' : hexA(b.c, 0.9); ctx.lineWidth = retro ? 1.6 : 1.1;
    ctx.stroke();
    ctx.fillStyle = b.c; ctx.font = Math.round(size * 0.82) + 'px ' + GLYPH_FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.g + VS, x, y + 0.5);
    if (retro) {
      ctx.fillStyle = '#F43F5E'; ctx.font = 'bold ' + Math.round(size * 0.5) + 'px ' + GLYPH_FONT;
      ctx.fillText('℞', x + size * 0.72, y - size * 0.6);
    }
  }

  function hexA(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function aspectsOf(sky) {
    var list = [];
    for (var i = 0; i < BODIES.length; i++) {
      for (var j = i + 1; j < BODIES.length; j++) {
        var p = sky[BODIES[i].id], q = sky[BODIES[j].id];
        var sep = Math.abs(wrap(p.lon - q.lon));
        for (var a = 0; a < ASPECTS.length; a++) {
          var off = Math.abs(sep - ASPECTS[a].a);
          if (off <= ASPECTS[a].orb) { list.push({ p: p, q: q, asp: ASPECTS[a], off: off, tight: 1 - off / ASPECTS[a].orb }); break; }
        }
      }
    }
    list.sort(function (x, y) { return x.off - y.off; });
    return list;
  }

  function drawWheel(sky, aspects, W) {
    var cx = W / 2, cy = W / 2, R = W / 2 - 4;
    var small = W < 420;
    drawBackdrop(cx, cy, R);
    drawZodiacRing(cx, cy, R, R * 0.86, Math.round(R * (small ? 0.085 : 0.075)));

    /* gezegen izleri (halkalar) */
    BODIES.forEach(function (b) {
      ctx.strokeStyle = 'rgba(167,155,196,0.10)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, R * b.r, 0, Math.PI * 2); ctx.stroke();
    });
    activeTrails().forEach(function (tr) {
      var b = tr.b, sp = tr.spec, r = R * b.r;
      var prev = sky[b.id].lon, prevOk = true;
      for (var j = 0; j <= sp.count; j++) {
        var s = b.cache.get(sp.base - j * sp.k);
        if (!s) { prevOk = false; continue; }
        var lon = s[0];
        if (prevOk) {
          var back = wrap(prev - lon) < 0; /* zaman ileri giderken boylam azalmış → retro */
          var age = j / sp.count;
          ctx.strokeStyle = back && b.id !== 'Sun' && b.id !== 'Moon' ? 'rgba(244,63,94,' + (0.75 * (1 - age) + 0.08) + ')' : hexA(b.c, 0.6 * (1 - age) + 0.05);
          ctx.lineWidth = small ? 2 : 2.6;
          ctx.beginPath();
          /* kısa yay: iki boylam arasında */
          var a0 = -angOf(prev), a1 = -angOf(lon);
          ctx.arc(cx, cy, r, a0, a1, wrap(lon - prev) > 0);
          ctx.stroke();
        }
        prev = lon; prevOk = true;
      }
    });

    /* açılar: merkez göbeğinde */
    var hub = R * 0.33;
    ctx.strokeStyle = 'rgba(212,175,106,0.22)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, hub, 0, Math.PI * 2); ctx.stroke();
    aspects.forEach(function (x) {
      if (x.asp.k === 'conj') return; /* kavuşum aynı noktada; işaretçiyle belirtilir */
      ctx.strokeStyle = 'rgba(' + x.asp.c + ',' + (0.15 + 0.6 * x.tight) + ')';
      ctx.lineWidth = 0.8 + 1.4 * x.tight;
      ctx.beginPath();
      ctx.moveTo(px(cx, hub, x.p.lon), py(cy, hub, x.p.lon));
      ctx.lineTo(px(cx, hub, x.q.lon), py(cy, hub, x.q.lon));
      ctx.stroke();
    });
    BODIES.forEach(function (b) {
      var lon = sky[b.id].lon;
      ctx.fillStyle = hexA(b.c, 0.9);
      ctx.beginPath(); ctx.arc(px(cx, hub, lon), py(cy, hub, lon), 2.2, 0, Math.PI * 2); ctx.fill();
      /* halka ile göbek arasında ince işaret çizgisi */
      ctx.strokeStyle = hexA(b.c, 0.18); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px(cx, hub, lon), py(cy, hub, lon)); ctx.lineTo(px(cx, R * b.r, lon), py(cy, R * b.r, lon)); ctx.stroke();
    });

    /* merkez: Ay evresi */
    var ph = norm(sky.Moon.lon - sky.Sun.lon);
    drawMoonDisc(cx, cy, R * 0.085, ph);

    /* gezegenler */
    S.drawn = [];
    var size = Math.max(15, R * (small ? 0.075 : 0.062));
    BODIES.forEach(function (b) {
      var st = sky[b.id], x = px(cx, R * b.r, st.lon), y = py(cy, R * b.r, st.lon);
      var retro = st.speed < 0 && b.id !== 'Sun' && b.id !== 'Moon';
      drawPlanetMarker(x, y, b, retro, size);
      S.drawn.push({ st: st, x: x, y: y, retro: retro });
    });
  }

  function drawLoops(sky, W) {
    var cx = W / 2, cy = W / 2, R = W / 2 - 4;
    var small = W < 420;
    drawBackdrop(cx, cy, R);
    drawZodiacRing(cx, cy, R, R * 0.92, Math.round(R * (small ? 0.06 : 0.05)));
    var scale = (R * 0.88) / LOOP_MAX_AU;
    /* uzaklık halkaları */
    ctx.font = Math.round(R * 0.032 + 6) + 'px ' + GLYPH_FONT;
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    for (var au = 0.5; au <= 2.5; au += 0.5) {
      ctx.strokeStyle = au % 1 === 0 ? 'rgba(167,155,196,0.20)' : 'rgba(167,155,196,0.09)';
      ctx.setLineDash(au % 1 === 0 ? [] : [2, 5]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, au * scale, 0, Math.PI * 2); ctx.stroke();
      if (au % 1 === 0) { ctx.fillStyle = 'rgba(167,155,196,0.6)'; ctx.fillText(au + ' ' + L().au, cx + 4, cy - au * scale - 2); }
    }
    ctx.setLineDash([]);
    function xy(lon, dist) { return [px(cx, dist * scale, lon), py(cy, dist * scale, lon)]; }

    activeTrails().forEach(function (tr) {
      var b = tr.b, sp = tr.spec;
      var cur = sky[b.id], prev = xy(cur.lon, cur.dist), prevOk = true;
      var peak = tr.focused ? 0.85 : (b.id === 'Sun' ? 0.22 : 0.5);
      ctx.lineWidth = tr.focused ? 1.6 : 1.2;
      for (var j = 0; j <= sp.count; j++) {
        var s = b.cache.get(sp.base - j * sp.k);
        if (!s) { prevOk = false; continue; }
        var p = xy(s[0], s[1]);
        if (prevOk) {
          var age = j / sp.count;
          ctx.strokeStyle = hexA(b.c, tr.focused ? peak * (1 - 0.75 * age) : peak * (1 - age) + 0.04);
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
        }
        prev = p; prevOk = true;
      }
    });

    /* Dünya */
    var eg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 14);
    eg.addColorStop(0, 'rgba(95,168,220,0.9)'); eg.addColorStop(1, 'rgba(95,168,220,0)');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9fd0f0'; ctx.font = '15px ' + GLYPH_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('⊕' + VS, cx, cy + 0.5);

    S.drawn = [];
    var size = Math.max(15, R * (small ? 0.07 : 0.055));
    LOOP_SET.forEach(function (o) {
      var st = sky[o.id], p = xy(st.lon, st.dist);
      var retro = st.speed < 0 && o.id !== 'Sun';
      drawPlanetMarker(p[0], p[1], BY_ID[o.id], retro, size);
      S.drawn.push({ st: st, x: p[0], y: p[1], retro: retro });
    });
  }

  function lonText(lon) {
    var s = Math.floor(lon / 30), d = lon - s * 30, deg = Math.floor(d), min = Math.floor((d - deg) * 60);
    return deg + '°' + (min < 10 ? '0' : '') + min + '′ ' + L().signs[s];
  }

  function drawTooltip(W) {
    if (!S.hover) return;
    var h = S.hover, st = h.st, t = L();
    var line = st.b.g + VS + ' ' + t.bodies[st.b.id] + ' · ' + lonText(st.lon) + (h.retro ? ' ℞' : '') +
      (S.view === 'loops' ? ' · ' + st.dist.toFixed(2) + ' ' + t.au : '');
    ctx.font = '13px ' + GLYPH_FONT;
    var w = ctx.measureText(line).width + 18, hgt = 26;
    var x = Math.min(Math.max(4, h.x - w / 2), W - w - 4), y = h.y - 38;
    if (y < 4) y = h.y + 22;
    ctx.fillStyle = 'rgba(11,7,20,0.92)'; ctx.strokeStyle = 'rgba(212,175,106,0.55)'; ctx.lineWidth = 1;
    roundRect(x, y, w, hgt, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F1E9D8'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(line, x + 9, y + hgt / 2 + 0.5);
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* ── yazılı okuma (görsel olmayan eşdeğer) ── */
  function fmtDate(ms) {
    var loc = LOCALE[S.lang] || 'tr-TR';
    try {
      return new Date(ms).toLocaleString(loc, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return new Date(ms).toISOString().slice(0, 16).replace('T', ' '); }
  }
  function fmtUtc(ms) { return new Date(ms).toISOString().slice(11, 16) + ' ' + L().utc; }

  function phaseIndex(ph) { return Math.floor(((ph + 22.5) % 360) / 45); }

  function updateReadout(sky, aspects) {
    var t = L();
    el.date.textContent = '';
    var main = document.createElement('span'); main.textContent = fmtDate(S.t);
    var sub = document.createElement('small'); sub.textContent = ' · ' + fmtUtc(S.t);
    el.date.appendChild(main); el.date.appendChild(sub);
    if (S.birth) { var bd = document.createElement('em'); bd.className = 'sky-sim-badge'; bd.textContent = t.birthBadge; el.date.appendChild(bd); }

    var ph = norm(sky.Moon.lon - sky.Sun.lon);
    var illum = Math.round((1 - Math.cos(ph * Math.PI / 180)) / 2 * 100);
    var ms = Math.floor(sky.Moon.lon / 30);
    el.moon.textContent = SIGN_G[ms] + VS + ' ' + t.signs[ms] + ' · ' + t.phases[phaseIndex(ph)] + ' · %' + illum + ' ' + t.lit;
    if (S.lang !== 'tr') el.moon.textContent = SIGN_G[ms] + VS + ' ' + t.signs[ms] + ' · ' + t.phases[phaseIndex(ph)] + ' · ' + illum + '% ' + t.lit;

    var retro = BODIES.filter(function (b) { return b.id !== 'Sun' && b.id !== 'Moon' && sky[b.id].speed < 0; });
    el.retro.textContent = retro.length ? retro.map(function (b) { return b.g + VS + ' ' + t.bodies[b.id]; }).join(', ') : t.noRetro;
    el.retro.classList.toggle('is-retro', retro.length > 0);

    el.aspects.textContent = '';
    var top = aspects.slice(0, 4);
    if (!top.length) { var li0 = document.createElement('li'); li0.textContent = t.noAspect; el.aspects.appendChild(li0); }
    top.forEach(function (x) {
      var li = document.createElement('li');
      var sw = document.createElement('span'); sw.className = 'sky-sim-swatch'; sw.style.background = 'rgb(' + x.asp.c + ')';
      li.appendChild(sw);
      li.appendChild(document.createTextNode(x.p.b.g + VS + ' ' + t.bodies[x.p.b.id] + ' ' + x.asp.g + VS + ' ' + x.q.b.g + VS + ' ' + t.bodies[x.q.b.id] + ' — ' + t.aspects[x.asp.k] + ' (' + x.off.toFixed(1) + '°)'));
      el.aspects.appendChild(li);
    });

    el.range.value = String(Math.round(utOf(S.t)));
    el.range.setAttribute('aria-valuetext', fmtDate(S.t));
    try { el.dateInput.value = new Date(S.t - new Date(S.t).getTimezoneOffset() * 60000).toISOString().slice(0, 10); } catch (e) {}

    el.canvas.setAttribute('aria-label', t.canvasLabel + ': ' + fmtDate(S.t) + '. ' +
      BODIES.map(function (b) { return t.bodies[b.id] + ' ' + lonText(sky[b.id].lon) + (sky[b.id].speed < 0 && b.id !== 'Sun' && b.id !== 'Moon' ? ' ' + t.retroWord : ''); }).join('; ') + '.');
  }

  /* ── döngü ── */
  function frame(now) {
    S.raf = 0;
    if (!S.ready || !S.onScreen || document.hidden) return;
    var dt = S.lastFrame ? Math.min(0.1, (now - S.lastFrame) / 1000) : 0;
    S.lastFrame = now;
    if (S.playing && !S.drag && dt > 0) {
      S.t += S.dir * SPEEDS[S.speedIdx] * dt * DAY_MS;
      if (S.t > MAX_MS) { S.t = MAX_MS; setPlaying(false); }
      if (S.t < MIN_MS) { S.t = MIN_MS; setPlaying(false); }
      S.birth = false;
    }
    var trailsDone = fillTrails(activeTrails(), S.playing ? 5 : 9);
    var sky = skyAt(S.t);
    var aspects = aspectsOf(sky);
    var W = S.size;
    ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    ctx.clearRect(0, 0, W, W);
    if (S.view === 'wheel') drawWheel(sky, aspects, W); else drawLoops(sky, W);
    if (S.hover) { /* hover nesnesini güncel konuma taşı */
      var id = S.hover.st.b.id;
      S.drawn.forEach(function (d) { if (d.st.b.id === id) S.hover = d; });
      drawTooltip(W);
    }
    if (!S.playing || now - S.lastReadout > 120) { updateReadout(sky, aspects); S.lastReadout = now; }
    if (S.playing || !trailsDone || S.pending) { S.pending = false; schedule(); }
    else S.lastFrame = 0;
  }
  function schedule() {
    if (S.raf || !S.ready || !S.onScreen || document.hidden) return;
    S.raf = requestAnimationFrame(frame);
  }
  function redraw() { S.pending = true; schedule(); }
  /* Yazılı okumayı kare beklemeden güncelle (gizli sekme / ekran okuyucu) */
  function refreshText() { if (!S.ready) return; var sky = skyAt(S.t); updateReadout(sky, aspectsOf(sky)); }

  function setPlaying(on) {
    S.playing = !!on;
    S.lastFrame = 0;
    var t = L();
    el.play.setAttribute('aria-pressed', S.playing ? 'true' : 'false');
    el.playLabel.textContent = S.playing ? t.pause : t.play;
    el.playIcon.textContent = S.playing ? '❚❚' : '▶';
    if (S.playing) schedule(); else redraw();
  }
  function jump(ms, announce) {
    /* Görünürlük gözlemcisi henüz tetiklenmeden gelen etkileşimde de motor hazır olsun */
    if (!S.ready && el.root) { S.onScreen = true; start(false); }
    S.t = Math.min(MAX_MS, Math.max(MIN_MS, ms));
    S.hover = null;
    refreshText();
    redraw();
    if (announce) el.live.textContent = L().jumped + fmtDate(S.t);
  }

  /* Derin Analiz'deki doğum bilgisinden gerçek UTC anı */
  function birthInstant() {
    var d;
    try { d = (typeof lastDeepReadingData !== 'undefined') ? lastDeepReadingData : null; } catch (e) { d = null; }
    if (!d || !d.birthDate) return null;
    var bd = d.birthDate instanceof Date ? d.birthDate : new Date(d.birthDate);
    if (isNaN(bd.getTime())) return null;
    var h = 12, raw = d.birthHour;
    if (typeof raw === 'number' && isFinite(raw)) h = raw;
    else if (typeof raw === 'string' && raw.trim()) {
      var m = raw.trim().match(/^(\d{1,2})(?:[:.](\d{1,2}))?/);
      if (m) h = Math.min(23, +m[1]) + (m[2] ? Math.min(59, +m[2]) / 60 : 0);
    }
    var tz = (d.birthPlace && typeof d.birthPlace.timezoneOffset === 'number') ? d.birthPlace.timezoneOffset : -bd.getTimezoneOffset() / 60;
    return Date.UTC(bd.getFullYear(), bd.getMonth(), bd.getDate()) + (h - tz) * 3600000;
  }

  function setView(v) {
    S.view = v === 'loops' ? 'loops' : 'wheel';
    el.views.forEach(function (b) {
      var on = b.getAttribute('data-view') === S.view;
      b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    el.caption.textContent = S.view === 'wheel' ? L().captionWheel : L().captionLoops;
    /* Gezegen Dansı yavaş akışta anlamsız: en az 1 hafta/sn */
    if (S.view === 'loops' && S.speedIdx < 2) { S.speedIdx = 3; el.speed.value = '3'; }
    S.hover = null;
    redraw();
  }

  function applyLang(lang) {
    S.lang = T[lang] ? lang : 'tr';
    var t = L();
    Array.prototype.forEach.call(el.speed.options, function (o, i) { o.textContent = t.speeds[i]; });
    el.dir.setAttribute('aria-label', t.reverse);
    el.dir.setAttribute('title', S.dir > 0 ? t.forward : t.backward);
    el.range.setAttribute('aria-label', t.rangeLabel);
    el.canvas.setAttribute('aria-roledescription', t.canvasLabel);
    el.caption.textContent = S.view === 'wheel' ? t.captionWheel : t.captionLoops;
    el.playLabel.textContent = S.playing ? t.pause : t.play;
    if (S.ready) { refreshText(); redraw(); }
  }

  function resize() {
    var box = el.stage.getBoundingClientRect();
    var W = Math.max(160, Math.min(640, Math.floor(box.width)));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (W === S.size && dpr === S.dpr) return;
    S.size = W; S.dpr = dpr;
    el.canvas.width = Math.round(W * dpr); el.canvas.height = Math.round(W * dpr);
    el.canvas.style.width = W + 'px'; el.canvas.style.height = W + 'px';
    redraw();
  }

  function pointerPos(e) {
    var r = el.canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  function hitTest(x, y) {
    var best = null, bd = 18 * 18;
    S.drawn.forEach(function (d) { var dd = (d.x - x) * (d.x - x) + (d.y - y) * (d.y - y); if (dd < bd) { bd = dd; best = d; } });
    return best;
  }

  function bind() {
    el.play.addEventListener('click', function () { setPlaying(!S.playing); });
    el.dir.addEventListener('click', function () {
      S.dir = -S.dir;
      el.dir.classList.toggle('is-back', S.dir < 0);
      el.dir.setAttribute('aria-pressed', S.dir < 0 ? 'true' : 'false');
      el.dir.setAttribute('title', S.dir > 0 ? L().forward : L().backward);
      if (!S.playing) setPlaying(true);
    });
    el.speed.addEventListener('change', function () { S.speedIdx = Math.max(0, Math.min(SPEEDS.length - 1, +el.speed.value || 0)); });
    el.range.addEventListener('input', function () { S.birth = false; jump(J2000_MS + (+el.range.value) * DAY_MS, false); });
    el.now.addEventListener('click', function () { S.birth = false; jump(Date.now(), true); });
    el.dateInput.addEventListener('change', function () {
      var v = el.dateInput.value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
      var p = v.split('-');
      S.birth = false;
      jump(new Date(+p[0], +p[1] - 1, +p[2], 12, 0, 0).getTime(), true);
    });
    el.birth.addEventListener('click', function () {
      var ms = birthInstant();
      if (ms === null) {
        el.live.textContent = L().birthNeed;
        el.note.textContent = L().birthNeed; el.note.hidden = false;
        var dr = document.getElementById('deepreading');
        if (dr) dr.scrollIntoView({ behavior: reduceMQ && reduceMQ.matches ? 'auto' : 'smooth', block: 'start' });
        return;
      }
      el.note.hidden = true;
      setPlaying(false);
      S.birth = true;
      jump(ms, true);
    });
    el.views.forEach(function (b) { b.addEventListener('click', function () { setView(b.getAttribute('data-view')); }); });

    /* sürükleyerek zaman kaydırma (yatay); dikey kaydırma sayfaya kalır */
    el.canvas.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      S.drag = { x: e.clientX, wasPlaying: S.playing, moved: false };
      try { el.canvas.setPointerCapture(e.pointerId); } catch (err) {}
    });
    el.canvas.addEventListener('pointermove', function (e) {
      if (S.drag) {
        var dx = e.clientX - S.drag.x;
        if (Math.abs(dx) > 0) {
          S.drag.x = e.clientX; S.drag.moved = true; S.birth = false;
          var perPx = S.view === 'wheel' ? 0.5 : 6; /* gün / piksel */
          jump(S.t + dx * perPx * DAY_MS, false);
        }
        return;
      }
      var p = pointerPos(e), h = hitTest(p[0], p[1]);
      if ((h && h.st.b.id) !== (S.hover && S.hover.st.b.id)) { S.hover = h; el.canvas.style.cursor = h ? 'help' : 'grab'; redraw(); }
    });
    function endDrag(e) {
      if (!S.drag) return;
      var moved = S.drag.moved;
      S.drag = null; S.lastFrame = 0;
      if (!moved && S.view === 'loops' && e && e.type === 'pointerup') {
        var p = pointerPos(e), h = hitTest(p[0], p[1]);
        if (h && h.st.b.id !== 'Sun' && h.st.b.id !== S.focus) {
          S.focus = h.st.b.id;
          el.live.textContent = L().focusOn + L().bodies[S.focus];
        }
      }
      redraw();
    }
    el.canvas.addEventListener('pointerup', endDrag);
    el.canvas.addEventListener('pointercancel', endDrag);
    el.canvas.addEventListener('pointerleave', function () { if (!S.drag && S.hover) { S.hover = null; redraw(); } });

    /* klavye: boşluk oynat/duraklat, oklar ±1 gün (Shift: ±30 gün), Home şimdi */
    el.canvas.addEventListener('keydown', function (e) {
      var k = e.key, step = e.shiftKey ? 30 : 1;
      if (k === ' ' || k === 'Enter') { e.preventDefault(); setPlaying(!S.playing); }
      else if (k === 'ArrowRight' || k === 'ArrowUp') { e.preventDefault(); S.birth = false; jump(S.t + step * DAY_MS, false); }
      else if (k === 'ArrowLeft' || k === 'ArrowDown') { e.preventDefault(); S.birth = false; jump(S.t - step * DAY_MS, false); }
      else if (k === 'Home') { e.preventDefault(); S.birth = false; jump(Date.now(), true); }
    });

    if (window.ResizeObserver) new ResizeObserver(resize).observe(el.stage);
    else window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', function () { S.lastFrame = 0; if (!document.hidden) redraw(); });
    if (reduceMQ && reduceMQ.addEventListener) reduceMQ.addEventListener('change', function (e) { if (e.matches) setPlaying(false); });
  }

  function start(autoplay) {
    if (S.ready) return;
    if (!window.Astronomy || !window.Astronomy.GeoVector) {
      el.note.textContent = 'Astronomy Engine yüklenemedi.'; el.note.hidden = false; return;
    }
    ctx = el.canvas.getContext('2d');
    if (!ctx) return;
    S.ready = true;
    resize();
    setPlaying(autoplay !== false && !(reduceMQ && reduceMQ.matches));
    redraw();
  }

  function init() {
    var root = document.getElementById('gokmekanigi');
    if (!root) return;
    el = {
      root: root,
      stage: root.querySelector('.sky-sim-stage'),
      canvas: document.getElementById('skySimCanvas'),
      caption: document.getElementById('skySimCaption'),
      date: document.getElementById('skySimDate'),
      moon: document.getElementById('skySimMoon'),
      retro: document.getElementById('skySimRetro'),
      aspects: document.getElementById('skySimAspects'),
      play: document.getElementById('skySimPlay'),
      playLabel: root.querySelector('#skySimPlay .sky-sim-play-label'),
      playIcon: root.querySelector('#skySimPlay .sky-sim-play-icon'),
      dir: document.getElementById('skySimDir'),
      speed: document.getElementById('skySimSpeed'),
      range: document.getElementById('skySimRange'),
      now: document.getElementById('skySimNow'),
      birth: document.getElementById('skySimBirth'),
      dateInput: document.getElementById('skySimDateInput'),
      note: document.getElementById('skySimNote'),
      live: document.getElementById('skySimLive'),
      views: Array.prototype.slice.call(root.querySelectorAll('.sky-sim-view'))
    };
    el.range.min = String(Math.ceil(utOf(MIN_MS)));
    el.range.max = String(Math.floor(utOf(MAX_MS)));
    el.range.step = '1';
    var lang = 'tr';
    try { if (typeof state !== 'undefined' && state && state.lang) lang = state.lang; else lang = document.documentElement.lang || 'tr'; } catch (e) {}
    applyLang(lang);
    setView('wheel');
    bind();

    /* Tembel başlatma: bölüm görünüme yaklaşınca hesapla; ekrandan çıkınca dur */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          S.onScreen = en.isIntersecting;
          if (S.onScreen) { if (!S.ready) start(); S.lastFrame = 0; redraw(); }
        });
      }, { rootMargin: '150px 0px' }).observe(root);
    } else { S.onScreen = true; start(); }
  }

  window.LunarisSim = {
    setLang: function (lang) { if (el.root) applyLang(lang); },
    jumpTo: function (ms) { if (el.root) { S.birth = false; jump(+ms, true); } },
    /* test ve hata ayıklama için: kübik aralamasız tam hesap */
    exactLongitude: function (bodyId, ms) {
      var b = BY_ID[bodyId]; if (!b) return null;
      if (bodyId === 'Moon') return window.Astronomy.EclipticGeoMoon(utOf(ms)).lon;
      return window.Astronomy.Ecliptic(window.Astronomy.GeoVector(bodyId, utOf(ms), true)).elon;
    },
    interpolatedLongitude: function (bodyId, ms) { var b = BY_ID[bodyId]; return b ? bodyAt(b, ms).lon : null; },
    _state: S
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
