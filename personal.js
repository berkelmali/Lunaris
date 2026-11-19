/* All user content is rendered as text, never as HTML. */
(function () {
  'use strict';
  const C = window.LunarisPersonal;
  const $ = id => document.getElementById(id);

  let data, locked = false, source = '', pendingImport = null;
  const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const today = () => C.dayInZone(new Date(), browserZone);
  const status = message => { $('status').textContent = message; };

  function node(tag, text, cls) {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }

  function svgEl(tag, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, String(v));
      }
    }
    return el;
  }

  function button(text, fn) {
    const n = node('button', text);
    n.type = 'button';
    n.addEventListener('click', fn);
    return n;
  }

  function persist(next) {
    if (locked) {
      status('Veriler okunamadığı için kayıt kapalı. Önce yedek indir veya geçerli bir yedek geri yükle.');
      return false;
    }
    try {
      C.save(localStorage, next);
      data = next;
      return true;
    } catch (e) {
      status('Kaydedilemedi. Depolama dolu veya erişim kapalı olabilir. Mevcut kayıtların korundu.');
      return false;
    }
  }

  try {
    data = C.read(localStorage);
  } catch (e) {
    data = C.empty();
    locked = true;
    status('Kayıtlar okunamadı; üzerine yazılmayacak. Günlük > Yedekleme bölümünden ham yedeği indir.');
  }

  function tab(id) {
    if (!['today', 'calendar', 'journal'].includes(id)) id = 'today';
    for (const k of ['today', 'calendar', 'journal']) $(k).hidden = k !== id;
    document.querySelectorAll('[data-tab]').forEach(b => {
      if (b.dataset.tab === id) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    history.replaceState(null, '', '#' + id);
  }

  document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => tab(b.dataset.tab)));

  function setSource(text) {
    source = text;
    $('entry-source').textContent = text;
    $('source-wrap').hidden = !text;
    $('source-wrap').open = !!text;
  }

  function reset() {
    $('entry-form').reset();
    $('entry-id').value = '';
    $('entry-date').value = today();
    $('save-entry').textContent = 'Kaydet';
    setSource('');
  }

  function draft(text, linked) {
    reset();
    $('note').value = text || '';
    setSource(linked || '');
    tab('journal');
    $('note').focus();
  }

  $('quick-note').onclick = () => draft('');
  $('evening-note').onclick = () => draft('Sabah düşündüklerimden değişen şey: ');
  $('cancel-edit').onclick = reset;
  $('clear-source').onclick = () => setSource('');

  /* ==========================================================
     CANLI GÖKYÜZÜ & AY EVRESİ SİMÜLASYONU (#today)
     ========================================================== */
  const SIGNS_TR = ['Koç', 'Boğa', 'İkizler', 'Yengeç', 'Aslan', 'Başak', 'Terazi', 'Akrep', 'Yay', 'Oğlak', 'Kova', 'Balık'];
  const SIGN_ICONS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];

  function signOf(lon) {
    const norm = ((lon % 360) + 360) % 360;
    const idx = Math.floor(norm / 30) % 12;
    return { idx, name: SIGNS_TR[idx], icon: SIGN_ICONS[idx], deg: Math.floor(norm % 30) };
  }

  function moonPhaseMeta(angle) {
    const a = ((angle % 360) + 360) % 360;
    if (a < 22.5 || a >= 337.5) {
      return {
        name: 'Yeni Ay',
        whisper: 'Temiz bir sayfa ve sessiz niyetler zamanı. Kalbinden geçen en sade dileği fısılda.'
      };
    }
    if (a < 67.5) {
      return {
        name: 'Büyüyen Hilal',
        whisper: 'Yeni filizlenen fikirler besleniyor. Bugün küçük ama umutlu bir adım atmak için ferah bir gün.'
      };
    }
    if (a < 112.5) {
      return {
        name: 'İlk Dördün',
        whisper: 'Kararlılık ve hareket kapıda. Karşına çıkan pürüzleri ertelemeden netleştir.'
      };
    }
    if (a < 157.5) {
      return {
        name: 'Büyüyen Ay',
        whisper: 'Başlattığın işler olgunlaşıyor; ritmini koru ve detaylara şefkatle özen göster.'
      };
    }
    if (a < 202.5) {
      return {
        name: 'Dolunay',
        whisper: 'Duygular ve farkındalıklar en parlak halinde. Kalbini dinle, gereksiz yükleri serbest bırak.'
      };
    }
    if (a < 247.5) {
      return {
        name: 'Küçülen Ay',
        whisper: 'Öğrendiklerini sindirme ve paylaşma vakti. Seni yoran fazlalıklardan yavaşça sadeleş.'
      };
    }
    if (a < 292.5) {
      return {
        name: 'Son Dördün',
        whisper: 'Eski kalıplarla vedalaşma zamanı. Kendine karşı dürüst ol ve iç huzurunu önceliklendir.'
      };
    }
    return {
      name: 'Balsamik Ay',
      whisper: 'Dinlenme, şifa ve içe dönüş. Yeni döngüden önce ruhuna sessiz bir nefes alanı tanı.'
    };
  }

  function renderMoonSvg(svg, phaseAngle, illumFraction) {
    if (!svg) return;
    svg.replaceChildren();
    const cx = 60, cy = 60, r = 42;
    const defs = svgEl('defs');
    const grad = svgEl('radialGradient', { id: 'moonObsLitGrad', cx: '38%', cy: '34%', r: '68%' });
    grad.append(
      svgEl('stop', { offset: '0%', 'stop-color': '#FFF9E8' }),
      svgEl('stop', { offset: '55%', 'stop-color': '#F0C674' }),
      svgEl('stop', { offset: '100%', 'stop-color': '#C59A4B' })
    );
    const clip = svgEl('clipPath', { id: 'moonObsClip' });
    clip.append(svgEl('circle', { cx, cy, r }));
    defs.append(grad, clip);
    svg.append(defs);

    // Subtle outer halo & dark disc
    svg.append(
      svgEl('circle', { cx, cy, r: r + 8, fill: 'none', stroke: 'rgba(212,175,106,0.22)', 'stroke-width': 1, 'stroke-dasharray': '2 4' }),
      svgEl('circle', { cx, cy, r, fill: '#150E24', stroke: 'rgba(212,175,106,0.45)', 'stroke-width': 1.2 })
    );

    const litGroup = svgEl('g', { 'clip-path': 'url(#moonObsClip)' });
    if (illumFraction >= 0.985) {
      litGroup.append(svgEl('circle', { cx, cy, r, fill: 'url(#moonObsLitGrad)' }));
    } else if (illumFraction > 0.015) {
      const a = ((phaseAngle % 360) + 360) % 360;
      const cosP = Math.cos((a * Math.PI) / 180);
      const rx = Math.max(0.5, Math.abs(cosP) * r);
      const waxing = a <= 180;
      const outerSweep = waxing ? 1 : 0;
      const innerSweep = waxing ? (cosP >= 0 ? 0 : 1) : (cosP < 0 ? 0 : 1);
      const d = `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${outerSweep} ${cx} ${cy + r} A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} ${cx} ${cy - r} Z`;
      litGroup.append(svgEl('path', { d, fill: 'url(#moonObsLitGrad)' }));
    }

    // Subtle mare texture spots on lit area
    litGroup.append(
      svgEl('circle', { cx: 48, cy: 48, r: 9, fill: 'rgba(42,24,68,0.13)' }),
      svgEl('circle', { cx: 70, cy: 66, r: 12, fill: 'rgba(42,24,68,0.11)' }),
      svgEl('circle', { cx: 56, cy: 78, r: 7, fill: 'rgba(42,24,68,0.10)' })
    );
    svg.append(litGroup);
  }

  function renderOrrerySvg(svg, pos) {
    if (!svg || !pos) return;
    svg.replaceChildren();
    const cx = 110, cy = 110;
    const defs = svgEl('defs');
    const centerGlow = svgEl('radialGradient', { id: 'orreryCenterGlow', cx: '50%', cy: '50%', r: '50%' });
    centerGlow.append(
      svgEl('stop', { offset: '0%', 'stop-color': '#CBB2FF', 'stop-opacity': '0.95' }),
      svgEl('stop', { offset: '55%', 'stop-color': '#8B5FBF', 'stop-opacity': '0.45' }),
      svgEl('stop', { offset: '100%', 'stop-color': '#8B5FBF', 'stop-opacity': '0' })
    );
    defs.append(centerGlow);
    svg.append(defs);

    // Outer zodiac ring & 12 house/sign division ticks
    svg.append(
      svgEl('circle', { cx, cy, r: 100, fill: 'rgba(11,7,20,0.5)', stroke: 'rgba(212,175,106,0.34)', 'stroke-width': 1 }),
      svgEl('circle', { cx, cy, r: 94, fill: 'none', stroke: 'rgba(139,95,191,0.22)', 'stroke-width': 0.8 })
    );

    for (let i = 0; i < 12; i++) {
      const ang = ((i * 30 - 90) * Math.PI) / 180;
      const x1 = cx + 94 * Math.cos(ang), y1 = cy + 94 * Math.sin(ang);
      const x2 = cx + 100 * Math.cos(ang), y2 = cy + 100 * Math.sin(ang);
      svg.append(svgEl('line', {
        x1: x1.toFixed(1), y1: y1.toFixed(1),
        x2: x2.toFixed(1), y2: y2.toFixed(1),
        stroke: 'rgba(240,198,116,0.45)', 'stroke-width': 1
      }));
    }

    // Center Earth reference point
    svg.append(
      svgEl('circle', { cx, cy, r: 14, fill: 'url(#orreryCenterGlow)' }),
      svgEl('circle', { cx, cy, r: 3.5, fill: '#E9DCFF' })
    );

    const bodies = [
      { key: 'moon', r: 26, size: 3.2, color: '#F5EFE0' },
      { key: 'mercury', r: 36, size: 2.8, color: '#C6B8E8' },
      { key: 'venus', r: 46, size: 3.6, color: '#F3B8CE' },
      { key: 'sun', r: 57, size: 5.2, color: '#F0C674', glow: true },
      { key: 'mars', r: 68, size: 3.3, color: '#FF7D66' },
      { key: 'jupiter', r: 79, size: 4.3, color: '#E9C797' },
      { key: 'saturn', r: 89, size: 3.9, color: '#D4AF6A', ring: true }
    ];

    for (const b of bodies) {
      svg.append(svgEl('circle', {
        cx, cy, r: b.r, fill: 'none',
        stroke: b.glow ? 'rgba(240,198,116,0.28)' : 'rgba(167,155,196,0.16)',
        'stroke-width': 0.85,
        'stroke-dasharray': b.glow ? 'none' : '2 3'
      }));
      const lon = pos[b.key];
      if (!Number.isFinite(lon)) continue;
      const rad = ((lon - 90) * Math.PI) / 180;
      const px = cx + b.r * Math.cos(rad);
      const py = cy + b.r * Math.sin(rad);
      if (b.glow) {
        svg.append(svgEl('circle', { cx: px.toFixed(1), cy: py.toFixed(1), r: b.size + 3.5, fill: 'rgba(240,198,116,0.28)' }));
      }
      if (b.ring) {
        svg.append(svgEl('ellipse', {
          cx: px.toFixed(1), cy: py.toFixed(1), rx: b.size + 3, ry: 1.8,
          fill: 'none', stroke: 'rgba(240,198,116,0.7)', 'stroke-width': 0.9,
          transform: `rotate(-22 ${px.toFixed(1)} ${py.toFixed(1)})`
        }));
      }
      svg.append(svgEl('circle', {
        cx: px.toFixed(1), cy: py.toFixed(1), r: b.size,
        fill: b.color, stroke: '#0B0714', 'stroke-width': 0.8
      }));
    }
  }

  function renderObservatory() {
    const A = window.Astronomy;
    if (!A) return;
    try {
      const now = new Date();
      const pos = typeof C.positions === 'function'
        ? C.positions(now)
        : (() => {
            const out = { moon: A.EclipticGeoMoon(now).lon };
            for (const k of ['Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']) {
              out[k.toLowerCase()] = A.Ecliptic(A.GeoVector(A.Body[k], now, true)).elon;
            }
            return out;
          })();

      const phaseAngle = typeof A.MoonPhase === 'function'
        ? A.MoonPhase(now)
        : (((pos.moon - pos.sun) % 360) + 360) % 360;
      const illumFraction = (1 - Math.cos((phaseAngle * Math.PI) / 180)) / 2;
      const illumPct = Math.round(illumFraction * 100);
      const meta = moonPhaseMeta(phaseAngle);
      const moonSign = signOf(pos.moon);

      if ($('liveMoonIllum')) $('liveMoonIllum').textContent = '%' + illumPct + ' Aydınlık';
      if ($('liveMoonPhaseName')) $('liveMoonPhaseName').textContent = meta.name;
      if ($('liveMoonSignBadge')) $('liveMoonSignBadge').textContent = moonSign.icon + ' Ay şu an ' + moonSign.name + ' burcunda (' + moonSign.deg + '°)';
      if ($('liveMoonWhisper')) $('liveMoonWhisper').textContent = meta.whisper;
      renderMoonSvg($('liveMoonSvg'), phaseAngle, illumFraction);
      renderOrrerySvg($('liveOrrerySvg'), pos);

      const pillsWrap = $('livePlanetPills');
      if (pillsWrap) {
        pillsWrap.replaceChildren();
        const labels = [
          ['sun', '☉ Güneş'],
          ['moon', '☽ Ay'],
          ['mercury', '☿ Merkür'],
          ['venus', '♀ Venüs'],
          ['mars', '♂ Mars'],
          ['jupiter', '♃ Jüpiter'],
          ['saturn', '♄ Satürn']
        ];
        for (const [key, title] of labels) {
          const s = signOf(pos[key]);
          const pill = node('div', undefined, 'planet-pill');
          pill.append(
            node('span', title, 'planet-pill-name'),
            node('span', s.icon + ' ' + s.name, 'planet-pill-sign')
          );
          pillsWrap.append(pill);
        }
      }
    } catch (e) {
      // Keep page resilient if ephemeris lookup is unavailable
    }
  }

  function initCosmicSimulation() {
    const canvas = $('cosmicSimCanvas');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const starPalette = ['#FFFFFF', '#DDE8FF', '#F8E3B4', '#D7C4FF', '#FFCFA8'];
    let w = 0, h = 0, dpr = 1, rafId = 0, lastT = 0;

    const stars = Array.from({ length: 85 }, (_, i) => ({
      x: ((i * 73) % 1000) / 1000,
      y: ((i * 197 + 31) % 1000) / 1000,
      r: 0.65 + (i % 4) * 0.42,
      alpha: 0.25 + (i % 5) * 0.14,
      speed: 0.4 + (i % 7) * 0.22,
      drift: 0.002 + (i % 3) * 0.0012,
      phase: i * 0.7,
      color: starPalette[i % starPalette.length]
    }));

    const meteors = [];
    let meteorCooldown = 3.2;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawFrame(timeSec, dt) {
      ctx.clearRect(0, 0, w, h);

      // Slow celestial astrolabe / orbital background rings
      const cx = w * 0.5;
      const cy = h * 0.44;
      const baseR = Math.min(w, h) * 0.42;
      if (baseR > 80) {
        ctx.save();
        ctx.translate(cx, cy);

        ctx.save();
        ctx.rotate(timeSec * 0.014);
        ctx.strokeStyle = 'rgba(212, 175, 106, 0.075)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, baseR, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (baseR - 6), Math.sin(a) * (baseR - 6));
          ctx.lineTo(Math.cos(a) * (baseR + 6), Math.sin(a) * (baseR + 6));
          ctx.stroke();
        }
        ctx.restore();

        ctx.save();
        ctx.rotate(-timeSec * 0.02);
        ctx.strokeStyle = 'rgba(139, 95, 191, 0.08)';
        ctx.setLineDash([4, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        const nx = Math.cos(0.9) * baseR * 0.72;
        const ny = Math.sin(0.9) * baseR * 0.72;
        ctx.fillStyle = 'rgba(240, 198, 116, 0.32)';
        ctx.beginPath();
        ctx.arc(nx, ny, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.restore();
      }

      // Spectral stars with twinkle & gentle drift
      for (const s of stars) {
        if (!reducedMotion && dt > 0) {
          s.y -= (s.drift * dt) / 10;
          if (s.y < -0.02) s.y = 1.02;
        }
        const tw = 0.5 + 0.5 * Math.sin(timeSec * s.speed + s.phase);
        ctx.globalAlpha = s.alpha * (0.45 + 0.55 * tw);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Occasional subtle shooting stars
      if (!reducedMotion && dt > 0) {
        meteorCooldown -= dt;
        if (meteorCooldown <= 0) {
          meteorCooldown = 5.5 + Math.random() * 6.5;
          meteors.push({
            x: w * (0.2 + Math.random() * 0.65),
            y: h * (0.05 + Math.random() * 0.3),
            vx: -280 - Math.random() * 140,
            vy: 150 + Math.random() * 90,
            life: 0,
            maxLife: 0.75 + Math.random() * 0.35
          });
        }
        for (let i = meteors.length - 1; i >= 0; i--) {
          const m = meteors[i];
          m.life += dt;
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          if (m.life >= m.maxLife) {
            meteors.splice(i, 1);
            continue;
          }
          const fade = Math.sin((m.life / m.maxLife) * Math.PI);
          const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 0.22, m.y - m.vy * 0.22);
          grad.addColorStop(0, `rgba(255, 244, 214, ${0.85 * fade})`);
          grad.addColorStop(1, 'rgba(212, 175, 106, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(m.x - m.vx * 0.22, m.y - m.vy * 0.22);
          ctx.stroke();
        }
      }
    }

    resize();
    window.addEventListener('resize', resize);

    if (reducedMotion) {
      drawFrame(0, 0);
      return;
    }

    function loop(nowMs) {
      if (document.hidden) {
        rafId = 0;
        lastT = 0;
        return;
      }
      const nowSec = nowMs * 0.001;
      const dt = lastT ? Math.min(0.05, nowSec - lastT) : 0.016;
      lastT = nowSec;
      drawFrame(nowSec, dt);
      rafId = requestAnimationFrame(loop);
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !rafId) {
        rafId = requestAnimationFrame(loop);
      }
    });

    rafId = requestAnimationFrame(loop);
  }

  /* ==========================================================
     GÜNLÜK & TAKVİM İŞLEVLERİ
     ========================================================== */
  function renderEntries() {
    const search = $('search').value.toLocaleLowerCase('tr').trim();
    const date = $('filter-date').value;
    const list = data.entries
      .filter(e => (!date || e.date === date) && (!search || (e.note + ' ' + e.tags.join(' ')).toLocaleLowerCase('tr').includes(search)))
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

    $('entries').replaceChildren();
    if (!list.length) {
      $('entries').append(node('p', 'Henüz bu görünümde kayıt yok. İlk notunu yukarıdan ekleyebilirsin.'));
    }

    for (const e of list) {
      const card = node('article');
      const time = node('time', e.date);
      time.dateTime = e.date;
      card.append(time, node('p', e.mood + (e.tags.length ? ' · ' + e.tags.join(' · ') : ''), 'meta'), node('p', e.note));
      if (e.source) {
        const d = node('details');
        d.append(node('summary', 'Bağlantılı yorum'), node('p', e.source));
        card.append(d);
      }
      const actions = node('div', undefined, 'actions');
      actions.append(
        button('Düzenle', () => {
          $('entry-id').value = e.id;
          $('entry-date').value = e.date;
          $('mood').value = e.mood;
          $('note').value = e.note;
          $('tags').value = e.tags.join(', ');
          setSource(e.source);
          $('save-entry').textContent = 'Değişiklikleri kaydet';
          $('note').focus();
        }),
        button('Sil', () => {
          if (confirm('Bu not silinsin mi?')) {
            if (persist({ ...data, entries: data.entries.filter(x => x.id !== e.id) })) {
              if ($('entry-id').value === e.id) reset();
              render();
              status('Not silindi.');
            }
          }
        })
      );
      card.append(actions);
      $('entries').append(card);
    }
  }

  function summary() {
    const start = C.addDays(today(), -6);
    const items = data.entries.filter(e => e.date >= start && e.date <= today());
    const counts = {};
    items.forEach(e => { counts[e.mood] = (counts[e.mood] || 0) + 1; });

    $('summary').textContent = items.length
      ? 'Son yedi günde ' + items.length + ' kayıt ekledin. Duygu seçimlerin: ' + Object.entries(counts).map(([k, v]) => k + ' (' + v + ')').join(', ') + '. Bu özet yalnızca kendi kayıtlarına dayanır.'
      : 'Son yedi gün için henüz not yok. Küçük bir gözlemle başlayabilirsin.';

    if (items.length) {
      const tags = {};
      items.forEach(e => e.tags.forEach(t => { tags[t] = (tags[t] || 0) + 1; }));
      const top = Object.entries(tags).sort((a, b) => b[1] - a[1]).slice(0, 3);
      if (top.length) $('summary').append(node('span', ' Sık kullandığın etiketler: ' + top.map(([k, v]) => k + ' (' + v + ')').join(', ') + '.'));
      const recent = [...items].sort((a, b) => b.date.localeCompare(a.date))[0];
      $('summary').append(node('span', ' Son notundan: “' + recent.note.slice(0, 160) + (recent.note.length > 160 ? '…' : '') + '”'));
    }

    const barsWrap = $('mood-bars');
    if (barsWrap) {
      barsWrap.replaceChildren();
      if (items.length) {
        const sortedMoods = Object.entries(counts).sort((a, b) => b[1] - a[1]);
        for (const [mName, mCount] of sortedMoods) {
          const row = node('div', undefined, 'mood-bar-item');
          const track = node('div', undefined, 'mood-bar-track');
          const fill = node('div', undefined, 'mood-bar-fill');
          fill.style.width = Math.round((mCount / items.length) * 100) + '%';
          track.append(fill);
          row.append(
            node('span', mName, 'mood-bar-label'),
            track,
            node('span', String(mCount), 'mood-bar-count')
          );
          barsWrap.append(row);
        }
      }
    }
  }

  function render() {
    renderEntries();
    summary();
  }

  $('entry-form').onsubmit = e => {
    e.preventDefault();
    const note = $('note').value.trim();
    const tags = [...new Set($('tags').value.split(',').map(t => t.trim()).filter(Boolean))];
    if (!note || tags.length > 8 || tags.some(t => t.length > 30)) {
      status('Not yaz; en fazla 8 etiket ve etiket başına 30 karakter kullan.');
      return;
    }
    const entry = {
      id: $('entry-id').value || crypto.randomUUID(),
      date: $('entry-date').value,
      mood: $('mood').value,
      note,
      tags,
      source
    };
    const next = { ...data, entries: [...data.entries.filter(x => x.id !== entry.id), entry] };
    if (persist(next)) {
      reset();
      render();
      status('Notun bu cihaza kaydedildi.');
    }
  };

  $('search').oninput = renderEntries;
  $('filter-date').oninput = renderEntries;

  function download(content, name, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = node('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  $('export').onclick = () => {
    try {
      download(
        locked ? (localStorage.getItem(C.KEY) || '') : JSON.stringify(data, null, 2),
        'lunaris-gunluk-' + today() + '.json',
        'application/json'
      );
    } catch (e) {
      status('Depolamaya erişilemedi; yedek alınamadı.');
    }
  };

  $('import').onchange = async () => {
    const file = $('import').files[0];
    if (!file) return;
    try {
      if (file.size > 15000000) throw Error('Dosya en fazla 15 MB olabilir.');
      pendingImport = C.validate(JSON.parse(await file.text()));
      if (confirm(pendingImport.entries.length + ' kayıt içeren yedek mevcut günlük ve profilinin yerini alsın mı?')) {
        C.save(localStorage, pendingImport);
        data = pendingImport;
        locked = false;
        reset();
        fillProfile();
        render();
        calculate();
        status('Yedek geri yüklendi.');
      }
    } catch (e) {
      status('İçe aktarılamadı: ' + e.message);
    } finally {
      pendingImport = null;
      $('import').value = '';
    }
  };

  $('delete-all').onclick = () => {
    if (!confirm('Bu alandaki tüm notlar ve doğum profili silinsin mi? Önce yedek indirebilirsin.')) return;
    try {
      localStorage.removeItem(C.KEY);
      data = C.empty();
      locked = false;
      reset();
      fillProfile();
      render();
      calculate();
      status('Bu alandaki notlar ve profil silindi.');
    } catch (e) {
      status('Veriler silinemedi; depolamaya erişilemiyor.');
    }
  };

  $('unknown-time').onchange = () => {
    $('birth-time').disabled = $('unknown-time').checked;
    $('birth-time').required = !$('unknown-time').checked;
  };

  function fillProfile() {
    $('profile-form').reset();
    if (data.profile) {
      const p = data.profile;
      $('birth-date').value = p.date;
      $('birth-time').value = p.time;
      $('unknown-time').checked = p.unknown;
      if (![...$('birth-zone').options].some(o => o.value === p.zone)) {
        $('birth-zone').add(new Option(p.zone, p.zone));
      }
      $('birth-zone').value = p.zone;
    }
    $('unknown-time').onchange();
  }

  $('birth-date').max = today();

  $('profile-form').onsubmit = e => {
    e.preventDefault();
    try {
      const p = {
        date: $('birth-date').value,
        time: $('birth-time').value,
        zone: $('birth-zone').value,
        unknown: $('unknown-time').checked
      };
      if (p.date > today() || p.date < '1900-01-01') throw Error('Doğum tarihi 1900 ile bugün arasında olmalı.');
      C.localInstant(p.date, p.unknown ? '12:00' : p.time, p.zone);
      if (persist({ ...data, profile: p })) {
        $('profile-details').open = false;
        calculate();
        status('Profil kaydedildi. Takvim doğum yerinin saat dilimini kullanıyor.');
      }
    } catch (e) {
      status(e.message);
    }
  };

  function eventCard(e) {
    const card = node('article');
    const time = node('time', e.date + ' · ' + e.topic);
    time.dateTime = e.date;
    card.append(
      time,
      node('h3', e.title),
      node('p', e.text),
      node('p', e.question, 'event-question')
    );
    const detail = node('details');
    detail.append(
      node('summary', 'Bu yorum neden çıktı?'),
      node('p', C.describe(e) + ' Günlük 12:00 örneklemesi. ' + data.profile.zone + ' saat dilimi kullanıldı.')
    );
    card.append(detail);
    const actions = node('div', undefined, 'actions');
    actions.append(
      button('Günlüğüme ekle', () => draft('', e.date + ' — ' + e.title + '\n' + C.describe(e) + '\n' + e.text + '\n' + e.question)),
      button('Takvimime aktar', () => download(C.ics(e), 'lunaris-' + e.id + '.ics', 'text/calendar;charset=utf-8'))
    );
    card.append(actions);
    return card;
  }

  function showEvents(id, events) {
    $(id).replaceChildren();
    if (!events.length) {
      $(id).append(node('p', 'Bu aralıkta seçilen ölçüte uyan yakın açı yok. İstersen bağımsız bir günlük notu bırak.'));
    }
    events.forEach(e => $(id).append(eventCard(e)));
  }

  function calculate() {
    if (!data.profile) {
      for (const id of ['today-events', 'calendar-events']) {
        const box = node('div', undefined, 'empty-profile-card');
        box.append(
          node('p', 'Kişisel takvim için doğum bilgilerini ekle.'),
          button('Doğum bilgilerimi ekle', () => {
            tab('calendar');
            $('profile-details').open = true;
            $('birth-date').focus();
          })
        );
        $(id).replaceChildren(box);
      }
      return;
    }
    try {
      const start = $('calendar-start').value;
      const days = +$('calendar-days').value;
      const topic = $('topic').value;
      const current = C.dayInZone(new Date(), data.profile.zone);
      $('today-date').textContent = current + ' · ' + data.profile.zone;
      const events = C.transits(data.profile, start, days);
      showEvents('calendar-events', events.filter(e => !topic || e.topic === topic));
      const now = current === start ? events.filter(e => e.date === current) : C.transits(data.profile, current, 7).filter(e => e.date === current);
      showEvents('today-events', now.slice(0, 3));
    } catch (e) {
      status(e.message);
      $('calendar-events').replaceChildren();
      $('today-events').replaceChildren();
    }
  }

  for (const id of ['calendar-start', 'calendar-days', 'topic']) $(id).onchange = calculate;
  $('calendar-start').value = today();
  $('today-date').textContent = today();

  function initPersonalNav() {
    const toggle = $('personalNavToggle');
    const nav = $('siteNav');
    if (!toggle || !nav) return;
    const setOpen = function (open) {
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(!nav.classList.contains('open'));
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('open') && !nav.contains(e.target) && e.target !== toggle) {
        setOpen(false);
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) setOpen(false);
    });
  }

  function renderMainSiteBridge() {
    const slot = $('lastTarotBridge');
    if (!slot) return;
    slot.textContent = '';

    let saved = null;
    try {
      const raw = localStorage.getItem('lunaris_last_tarot');
      if (raw) saved = JSON.parse(raw);
    } catch (e) { saved = null; }

    if (saved && Array.isArray(saved.cards) && saved.cards.length) {
      const card = node('div', undefined, 'bridge-tarot-card');
      const meta = node('div', undefined, 'bridge-tarot-meta');
      meta.appendChild(node('span', '🃏 Son Çektiğin Tarot Açılımı', 'card-kicker'));
      const intentLabels = {
        general: 'Genel Rehberlik',
        love: 'Aşk & İlişkiler',
        career: 'İş & Kariyer',
        health: 'İç Huzur & Şifa',
        money: 'Bolluk & Kısmet'
      };
      const metaText = (saved.date ? saved.date + ' · ' : '') + (intentLabels[saved.intent] || 'Tarot');
      meta.appendChild(node('span', metaText, 'bridge-tarot-date'));
      card.appendChild(meta);

      const strip = node('div', undefined, 'bridge-tarot-cards');
      saved.cards.slice(0, 3).forEach(function (c) {
        const label = ((c.icon ? c.icon + ' ' : '') + (c.name || c.key || 'Kart')).trim();
        strip.appendChild(node('span', label, 'bridge-mini-card'));
      });
      card.appendChild(strip);

      if (saved.whisper) {
        card.appendChild(node('p', '“' + saved.whisper + '”', 'bridge-tarot-whisper'));
      }
      if (saved.conclusion) {
        card.appendChild(node('p', saved.conclusion, 'bridge-tarot-conclusion'));
      }

      const actions = node('div', undefined, 'bridge-tarot-actions');
      const saveBtn = button('Açılımı Günlüğe Aktar', function () {
        const cardLine = saved.cards.slice(0, 3).map(function (c) { return c.name || c.key || ''; }).join(' · ');
        const noteText = (saved.whisper ? saved.whisper + '\n\n' : '') + (saved.conclusion || '');
        const sourceSummary = 'Tarot Açılımı (' + (saved.date || today()) + '): ' + cardLine;
        draft(noteText.trim(), sourceSummary);
      });
      actions.appendChild(saveBtn);

      const drawLink = node('a', 'Yeni Kart Çek →', 'bridge-action-link');
      drawLink.href = 'index.html#tarot';
      actions.appendChild(drawLink);

      card.appendChild(actions);
      slot.appendChild(card);
    } else {
      const empty = node('div', undefined, 'bridge-tarot-card bridge-tarot-empty');
      empty.appendChild(node('span', '🃏 Tarot & Kişisel Alan Köprüsü', 'card-kicker'));
      empty.appendChild(node(
        'p',
        'Ana sayfada niyetini seçip üç kartını çektiğinde son açılımın otomatik olarak burada görünür ve tek dokunuşla günlüğüne aktarabilirsin.',
        'bridge-tarot-conclusion'
      ));
      const actions = node('div', undefined, 'bridge-tarot-actions');
      const goLink = node('a', 'Kartlarını Çekmeye Git →', 'bridge-action-link');
      goLink.href = 'index.html#tarot';
      actions.appendChild(goLink);
      empty.appendChild(actions);
      slot.appendChild(empty);
    }
  }

  reset();
  fillProfile();
  render();
  calculate();
  renderObservatory();
  initCosmicSimulation();
  initPersonalNav();
  renderMainSiteBridge();
  tab(location.hash.slice(1));

  try {
    const pending = sessionStorage.getItem('lunaris_journal_draft');
    if (pending) {
      const d = JSON.parse(pending);
      if (typeof d.text === 'string') draft('', d.text.slice(0, 4000));
      sessionStorage.removeItem('lunaris_journal_draft');
    }
  } catch (e) {
    status('Bağlantılı yorum okunamadı; bağımsız not ekleyebilirsin.');
  }

  window.addEventListener('storage', e => {
    if (e.key === C.KEY || e.key === null) {
      try {
        data = C.read(localStorage);
        locked = false;
        render();
        fillProfile();
        calculate();
        status('Kayıtlar diğer sekmeden güncellendi.');
      } catch (err) {
        locked = true;
        status('Diğer sekmedeki veriler okunamadı; kayıt geçici olarak kapatıldı.');
      }
    }
  });

  const native = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
  if (!native && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
