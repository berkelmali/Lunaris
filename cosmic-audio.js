/* ==========================================================
   LUNARIS — Cosmic Frequency Sound Sanctuary (Web Audio API)
   (cosmic-audio.js — v2.0 World-Class Sound Sanctuary Engine)
   - Multi-layer warm pad & Tibetan singing bowl breathing synthesizer
   - True stereo binaural beats (Delta 2.5Hz, Theta 5Hz, Alpha 10Hz)
   - Procedural ambient noise engine (Cosmic Space, Night Rain, Deep Ocean)
   - Intention-first Solfeggio & Hans Cousto Cosmic Octave planetary cards
   - Smart daily cosmic frequency prescription engine (Live Ephemeris & Transits)
   - Synchronized visual breathing guide (4s Inhale, 4s Hold, 6s Exhale)
   - Session sleep timer with smooth 10s auto fade-out
   - 2-second click-free exponential fade-in / fade-out lifecycle
   - 100% Free / Serverless Web Audio API (0 KB audio downloads)
   ========================================================== */

(function(global) {
  'use strict';

  // 16 Intention-First Cosmic Frequencies (8 Solfeggio + 8 Hans Cousto Planetary Octave)
  var FREQUENCIES = {
    // ---- 8 SOLFEGGIO FREQUENCIES (EMOTIONAL INTENTION-FIRST) ----
    solfeggio_396: {
      key: 'solfeggio_396',
      glyph: '🕊️',
      name: {
        tr: '396 Hz — Zihni Sustur & Kaygıyı Çöz',
        en: '396 Hz — Quiet the Mind & Release Anxiety',
        ru: '396 Гц — Покой ума и снятие тревоги'
      },
      intention: {
        tr: 'Zihni Sustur & Kaygıyı Çöz',
        en: 'Quiet the Mind & Release Anxiety',
        ru: 'Покой ума и снятие тревоги'
      },
      benefit: {
        tr: 'Korku ve stres yükünü hafifletir, düşünceleri yatıştırır.',
        en: 'Relieves the burden of fear and tension, grounding your thoughts.',
        ru: 'Освобождает от страха и напряжения, даря глубокое умиротворение.'
      },
      desc: {
        tr: 'Kök çakra rezonansı ile endişe ve suçluluk tortularını arındırır.',
        en: 'Root chakra resonance to release heavy subconscious worry.',
        ru: 'Резонанс корневой чакры для освобождения от подсознательного беспокойства.'
      },
      freq: 396.00,
      octave: null,
      color: '#E06D53',
      category: 'solfeggio'
    },
    solfeggio_417: {
      key: 'solfeggio_417',
      glyph: '🌊',
      name: {
        tr: '417 Hz — Eski Enerjiyi Temizle',
        en: '417 Hz — Clear Old Energy',
        ru: '417 Гц — Очищение прошлой энергии'
      },
      intention: {
        tr: 'Eski Enerjiyi Temizle',
        en: 'Clear Old Energy',
        ru: 'Очищение прошлой энергии'
      },
      benefit: {
        tr: 'Kırgınlıkları ve tıkanıklıkları dönüştürür, yeni kapılar açar.',
        en: 'Transforms stagnation and past regrets, welcoming fresh beginnings.',
        ru: 'Трансформирует старые обиды и эмоциональные застои.'
      },
      desc: {
        tr: 'Sakral çakra frekansı; geçmiş döngüleri kırarak değişimi kolaylaştırır.',
        en: 'Sacral chakra frequency that facilitates life transitions and emotional release.',
        ru: 'Частота сакральной чакры, помогающая легко отпускать прошлое.'
      },
      freq: 417.00,
      octave: null,
      color: '#E69C24',
      category: 'solfeggio'
    },
    solfeggio_432: {
      key: 'solfeggio_432',
      glyph: '🌿',
      name: {
        tr: '432 Hz — Evrensel Huzur & Kalp Dengesi',
        en: '432 Hz — Universal Peace & Heart Alignment',
        ru: '432 Гц — Вселенский покой и гармония сердца'
      },
      intention: {
        tr: 'Evrensel Huzur & Kalp Dengesi',
        en: 'Universal Peace & Heart Alignment',
        ru: 'Вселенский покой и гармония сердца'
      },
      benefit: {
        tr: 'Ruhunu doğanın ritmiyle hizalar, sinir sistemini gevşetir.',
        en: 'Harmonizes your soul with nature\'s rhythm and calms the nervous system.',
        ru: 'Настраивает душу на ритм природы и гармонизирует сердце.'
      },
      desc: {
        tr: 'Altın oran Pisagor akordu; biyolojik ritmi yatıştırıp derin dinginlik sağlar.',
        en: 'Pythagorean golden ratio tuning that deeply relaxes the brain and heart.',
        ru: 'Природный золотой строй, приносящий глубокое душевное спокойствие.'
      },
      freq: 432.00,
      octave: null,
      color: '#43B97F',
      category: 'solfeggio'
    },
    solfeggio_528: {
      key: 'solfeggio_528',
      glyph: '🧬',
      name: {
        tr: '528 Hz — Yaşam Enerjisi & Yenilenme',
        en: '528 Hz — Vitality & Deep Renewal',
        ru: '528 Гц — Жизненная энергия и обновление'
      },
      intention: {
        tr: 'Yaşam Enerjisi & Yenilenme',
        en: 'Vitality & Deep Renewal',
        ru: 'Жизненная энергия и обновление'
      },
      benefit: {
        tr: 'İçsel şifa, pozitif dönüşüm ve mucizevi yenilenme frekansı.',
        en: 'Frequency of cellular healing, positive transformation and revitalization.',
        ru: 'Частота глубинного исцеления и позитивного обновления.'
      },
      desc: {
        tr: 'Mucize tonu (Mi); biyolojik enerjiyi tazeleyen ve sevgiyi yeşerten titreşim.',
        en: 'The miracle tone (Mi); activates heart resonance and revitalizes vitality.',
        ru: 'Тон чудес; активирует сердечный резонанс и обновляет жизненные силы.'
      },
      freq: 528.00,
      octave: null,
      color: '#9B51E0',
      category: 'solfeggio'
    },
    solfeggio_639: {
      key: 'solfeggio_639',
      glyph: '💖',
      name: {
        tr: '639 Hz — Aşk & İlişki Uyumu',
        en: '639 Hz — Love & Relationship Harmony',
        ru: '639 Гц — Любовь и гармония отношений'
      },
      intention: {
        tr: 'Aşk & İlişki Uyumu',
        en: 'Love & Relationship Harmony',
        ru: 'Любовь и гармония отношений'
      },
      benefit: {
        tr: 'Kalp bağlarını güçlendirir, empatiyi artırır ve iletişimi yumuşatır.',
        en: 'Strengthens heart bonds, enhances empathy and softens communication.',
        ru: 'Укрепляет сердечные узы и взаимопонимание.'
      },
      desc: {
        tr: 'Kalp çakrası bağlantısı; ikili ilişkilerde anlayış, şefkat ve bağı pekiştirir.',
        en: 'Heart chakra bridge that fosters compassion and mutual understanding.',
        ru: 'Связь сердечной чакры; углубляет нежность, прощение и теплоту.'
      },
      freq: 639.00,
      octave: null,
      color: '#EB5757',
      category: 'solfeggio'
    },
    solfeggio_741: {
      key: 'solfeggio_741',
      glyph: '💎',
      name: {
        tr: '741 Hz — Zihinsel Berraklık & Arınma',
        en: '741 Hz — Mental Clarity & Detox',
        ru: '741 Гц — Ясность ума и очищение'
      },
      intention: {
        tr: 'Zihinsel Berraklık & Arınma',
        en: 'Mental Clarity & Detox',
        ru: 'Ясность ума и очищение'
      },
      benefit: {
        tr: 'Kafa karışıklığını dağıtır, sezgileri ve zihinsel odağı açar.',
        en: 'Dissolves cognitive fog, clears mental toxins and restores intuitive focus.',
        ru: 'Рассеивает туман мыслей и дарит кристальный фокус.'
      },
      desc: {
        tr: 'Boğaz çakrası frekansı; sezgisel ifadeyi ve zihinsel arınmayı destekler.',
        en: 'Throat chakra vibration; unlocks authentic expression and clears overthinking.',
        ru: 'Вибрация горловой чакры; раскрывает ясность самовыражения.'
      },
      freq: 741.00,
      octave: null,
      color: '#2F80ED',
      category: 'solfeggio'
    },
    solfeggio_852: {
      key: 'solfeggio_852',
      glyph: '👁️',
      name: {
        tr: '852 Hz — Üçüncü Göz & Sezgi Gücü',
        en: '852 Hz — Third Eye & Intuition',
        ru: '852 Гц — Третий глаз и сила интуиции'
      },
      intention: {
        tr: 'Üçüncü Göz & Sezgi Gücü',
        en: 'Third Eye & Intuition',
        ru: 'Третий глаз и сила интуиции'
      },
      benefit: {
        tr: 'İç sesini, yüksek sezgilerini ve rüyalarını berraklaştırır.',
        en: 'Amplifies inner wisdom, higher spiritual intuition and lucid perception.',
        ru: 'Усиливает внутренний голос и ясность сновидений.'
      },
      desc: {
        tr: 'Üçüncü göz çakrası; illüzyon perdesini aralayarak derin içgörü kazandırır.',
        en: 'Third eye frequency that dissolves mental illusions and awakens vision.',
        ru: 'Частота третьего глаза; помогает видеть суть вещей за пределами сомнений.'
      },
      freq: 852.00,
      octave: null,
      color: '#56CCF2',
      category: 'solfeggio'
    },
    solfeggio_963: {
      key: 'solfeggio_963',
      glyph: '✨',
      name: {
        tr: '963 Hz — Saf Ruhsal Uyanış',
        en: '963 Hz — Pure Spiritual Awakening',
        ru: '963 Гц — Чистое духовное пробуждение'
      },
      intention: {
        tr: 'Saf Ruhsal Uyanış',
        en: 'Pure Spiritual Awakening',
        ru: 'Чистое духовное пробуждение'
      },
      benefit: {
        tr: 'Taç çakra uyumu, evrensel birlik ve içsel bütünlük hissi.',
        en: 'Crown chakra activation, cosmic oneness and pure transcendent peace.',
        ru: 'Активация коронной чакры и вселенское единство.'
      },
      desc: {
        tr: 'Taç çakra tonu; evrensel kozmik bilinçle saf ve kesintisiz bağlantı kurar.',
        en: 'Pineal gland and crown chakra resonance, connecting with divine harmony.',
        ru: 'Резонанс коронной чакры; ощущение вселенской гармонии и чистоты.'
      },
      freq: 963.00,
      octave: null,
      color: '#F2C94C',
      category: 'solfeggio'
    },

    // ---- 8 HANS COUSTO PLANETARY FREQUENCIES (COSMIC OCTAVE) ----
    sun: {
      key: 'sun',
      glyph: '☉',
      name: {
        tr: 'Güneş (126.22 Hz) — Yaşam Gücü & Canlılık',
        en: 'Sun (126.22 Hz) — Life Force & Vitality',
        ru: 'Солнце (126.22 Гц) — Жизнь и Сила'
      },
      intention: {
        tr: 'Güneş: Yaşam Gücü & Canlılık',
        en: 'Sun: Life Force & Vitality',
        ru: 'Солнце: Жизнь и Сила'
      },
      benefit: {
        tr: 'Özgüven, aydınlanma ve içsel canlılığı yükseltir.',
        en: 'Elevates confidence, clarity and radiant vitality.',
        ru: 'Повышает уверенность и жизненную силу.'
      },
      desc: {
        tr: 'Hans Cousto güneş yılı oktavı; solar pleksus çakrasını ve iradeyi parlatır.',
        en: 'Hans Cousto tropical solar year octave; energizes the solar plexus.',
        ru: 'Октава тропического года Ханса Кусто; питает уверенность и силу духа.'
      },
      freq: 126.22,
      octave: 32,
      color: '#F2D07A',
      category: 'planet'
    },
    moon: {
      key: 'moon',
      glyph: '☽',
      name: {
        tr: 'Ay (210.42 Hz) — Duygusal Huzur & Sezgi',
        en: 'Moon (210.42 Hz) — Emotional Peace & Intuition',
        ru: 'Луна (210.42 Гц) — Интуиция и Эмоции'
      },
      intention: {
        tr: 'Ay: Duygusal Huzur & Sezgi',
        en: 'Moon: Emotional Peace & Intuition',
        ru: 'Луна: Интуиция и Эмоции'
      },
      benefit: {
        tr: 'Bilinçaltı arınması, sezgisel akış ve duygusal denge.',
        en: 'Subconscious soothing, emotional flow and lucid dream awareness.',
        ru: 'Очищение подсознания и интуитивный поток.'
      },
      desc: {
        tr: 'Sinodik ay döngüsü oktavı; su elementi rezonansıyla hisleri dengeler.',
        en: 'Synodic lunar cycle octave; balances fluid emotions and feminine intuition.',
        ru: 'Октава синодического месяца; гармонизирует эмоции и интуицию.'
      },
      freq: 210.42,
      octave: 29,
      color: '#A79CB8',
      category: 'planet'
    },
    venus: {
      key: 'venus',
      glyph: '♀',
      name: {
        tr: 'Venüs (221.23 Hz) — Sevgi & Çekim',
        en: 'Venus (221.23 Hz) — Love & Attraction',
        ru: 'Венера (221.23 Гц) — Любовь и Гармония'
      },
      intention: {
        tr: 'Venüs: Sevgi & Çekim',
        en: 'Venus: Love & Attraction',
        ru: 'Венера: Любовь и Гармония'
      },
      benefit: {
        tr: 'Koşulsuz sevgi, manyetizma, estetik ahenk ve kalp ferahlığı.',
        en: 'Unconditional love, magnetism, aesthetic harmony and openheartedness.',
        ru: 'Безусловная любовь, магнетизм и эстетическое вдохновение.'
      },
      desc: {
        tr: 'Venüs yörünge periyodu oktavı; çekim gücünü ve estetik ahengi besler.',
        en: 'Venus orbital period octave; enhances romantic harmony and self-love.',
        ru: 'Октава орбиты Венеры; наполняет теплом, любовью к себе и притяжением.'
      },
      freq: 221.23,
      octave: 32,
      color: '#E57399',
      category: 'planet'
    },
    mercury: {
      key: 'mercury',
      glyph: '☿',
      name: {
        tr: 'Merkür (141.27 Hz) — Zihin Açıklığı & İfade',
        en: 'Mercury (141.27 Hz) — Mental Clarity & Voice',
        ru: 'Меркурий (141.27 Гц) — Разум и Связь'
      },
      intention: {
        tr: 'Merkür: Zihin Açıklığı & İfade',
        en: 'Mercury: Mental Clarity & Voice',
        ru: 'Меркурий: Разум и Связь'
      },
      benefit: {
        tr: 'Zihinsel netlik, analitik güç ve açık akıcı ifade.',
        en: 'Sharp intellect, quick comprehension and articulate communication.',
        ru: 'Ясность ума и аналитическая концентрация.'
      },
      desc: {
        tr: 'Merkür yörünge oktavı; özellikle retro dönemlerinde zihni sakinleştirir.',
        en: 'Mercury orbital octave; grounds perception and dissolves mental clutter.',
        ru: 'Октава Меркурия; проясняет мысли и помогает точно формулировать идеи.'
      },
      freq: 141.27,
      octave: 30,
      color: '#65C2D9',
      category: 'planet'
    },
    jupiter: {
      key: 'jupiter',
      glyph: '♃',
      name: {
        tr: 'Jüpiter (183.58 Hz) — Bolluk & Şans',
        en: 'Jupiter (183.58 Hz) — Abundance & Good Fortune',
        ru: 'Юпитер (183.58 Гц) — Изобилие и Удача'
      },
      intention: {
        tr: 'Jüpiter: Bolluk & Şans',
        en: 'Jupiter: Abundance & Good Fortune',
        ru: 'Юпитер: Изобилие и Удача'
      },
      benefit: {
        tr: 'Bolluk bilinci, yüksek felsefe ve şans kapılarını aralama.',
        en: 'Abundance mindset, expansion, generous luck and optimistic vision.',
        ru: 'Сознание изобилия, высшее видение и удача.'
      },
      desc: {
        tr: 'Jüpiter yörünge oktavı; ruhsal büyümeyi ve fırsatları kendine çeker.',
        en: 'Jupiter orbital octave; expands horizon, generosity and fortunate synchronicities.',
        ru: 'Октава Юпитера; открывает двери возможностям и оптимизму.'
      },
      freq: 183.58,
      octave: 36,
      color: '#D4AF6A',
      category: 'planet'
    },
    earth_om: {
      key: 'earth_om',
      glyph: '🌍',
      name: {
        tr: 'Dünya / OM (136.10 Hz) — Kutsal Köklenme',
        en: 'Earth Year / OM (136.10 Hz) — Sacred Grounding',
        ru: 'Земля / ОМ (136.10 Гц) — Внутренний покой'
      },
      intention: {
        tr: 'Dünya OM: Kutsal Köklenme',
        en: 'Earth Year OM: Sacred Grounding',
        ru: 'Земля ОМ: Внутренний покой'
      },
      benefit: {
        tr: 'Kalp çakrası rezonansı, derin meditatif huzur ve köklenme.',
        en: 'Heart chakra resonance, primordial calm and grounded balance.',
        ru: 'Резонанс сердечной чакры и глубокий заземленный покой.'
      },
      desc: {
        tr: 'Dünya yılı periyodunun 32. oktavı; kadim Hint geleneğindeki kutsal OM tonu.',
        en: '32nd octave of the Earth year; the primordial cosmic OM tone.',
        ru: '32-я октава земного года; священный тон ОМ для глубокого расслабления.'
      },
      freq: 136.10,
      octave: 32,
      color: '#43B97F',
      category: 'planet'
    },
    mars: {
      key: 'mars',
      glyph: '♂',
      name: {
        tr: 'Mars (144.72 Hz) — Cesaret & İrade',
        en: 'Mars (144.72 Hz) — Courage & Will',
        ru: 'Марс (144.72 Гц) — Воля и Действие'
      },
      intention: {
        tr: 'Mars: Cesaret & İrade',
        en: 'Mars: Courage & Will',
        ru: 'Марс: Воля и Действие'
      },
      benefit: {
        tr: 'Cesaret, motivasyon ve kararlı aksiyon enerjisi.',
        en: 'Courage, decisive motivation and steadfast inner fire.',
        ru: 'Мужество, мотивация и решительные действия.'
      },
      desc: {
        tr: 'Mars yörünge oktavı; ertelemeyi kırar, odaklı eylem gücü aşılar.',
        en: 'Mars orbital octave; overcomes hesitation and fuels focused drive.',
        ru: 'Октава Марса; преодолевает прокрастинацию и дает импульс к действию.'
      },
      freq: 144.72,
      octave: 33,
      color: '#FF6B6B',
      category: 'planet'
    },
    saturn: {
      key: 'saturn',
      glyph: '♄',
      name: {
        tr: 'Satürn (147.85 Hz) — Sabır & Odak',
        en: 'Saturn (147.85 Hz) — Patience & Focus',
        ru: 'Сатурн (147.85 Гц) — Фокус и Заземление'
      },
      intention: {
        tr: 'Satürn: Sabır & Odak',
        en: 'Saturn: Patience & Focus',
        ru: 'Сатурн: Фокус и Заземление'
      },
      benefit: {
        tr: 'Derin konsantrasyon, kriz aşma ve sabır.',
        en: 'Deep concentration, discipline, perseverance and solid grounding.',
        ru: 'Глубокая концентрация, дисциплина и заземление.'
      },
      desc: {
        tr: 'Satürn yörünge oktavı; zihni sakin bir çalışma ve sabır disiplinine sokar.',
        en: 'Saturn orbital octave; promotes steadfast responsibility and inner stillness.',
        ru: 'Октава Сатурна; стабилизирует внимание для глубокой работы.'
      },
      freq: 147.85,
      octave: 37,
      color: '#8A6B9E',
      category: 'planet'
    }
  };

  // State Management
  var audioCtx = null;
  var isPlaying = false;
  var currentKey = 'solfeggio_528';
  var binauralMode = 'theta'; // 'none', 'delta' (+2.5Hz), 'theta' (+5Hz), 'alpha' (+10Hz)
  var headphoneMode = false;   // true = full stereo separation (-1.0 / +1.0), false = gentle (-0.35 / +0.35)
  var ambientMode = 'cosmic';  // 'none', 'cosmic', 'rain', 'ocean'
  var masterVolume = 0.45;
  var timerMinutes = null;     // null, 5, 15, 30
  var timerRemainingSeconds = 0;
  var timerInterval = null;

  // Active voice & buffer cache
  var activeVoice = null;
  var analyserNode = null;
  var cachedPinkBuffer = null;
  var cachedBrownBuffer = null;

  function getAudioContext() {
    if (!audioCtx) {
      var AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function(){});
    }
    return audioCtx;
  }

  function getAnalyser(ctx) {
    if (!analyserNode) {
      analyserNode = ctx.createAnalyser();
      analyserNode.fftSize = 64;
      analyserNode.smoothingTimeConstant = 0.85;
      analyserNode.connect(ctx.destination);
    }
    return analyserNode;
  }

  // Procedural Noise Buffers (Brown & Pink Noise)
  function getBrownNoiseBuffer(ctx) {
    if (cachedBrownBuffer) return cachedBrownBuffer;
    var bufferSize = ctx.sampleRate * 4;
    var buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    var output = buffer.getChannelData(0);
    var lastOut = 0.0;
    for (var i = 0; i < bufferSize; i++) {
      var white = Math.random() * 2 - 1;
      output[i] = (lastOut + (0.02 * white)) / 1.02;
      lastOut = output[i];
      output[i] *= 3.6; // gain normalization
    }
    cachedBrownBuffer = buffer;
    return buffer;
  }

  function getPinkNoiseBuffer(ctx) {
    if (cachedPinkBuffer) return cachedPinkBuffer;
    var bufferSize = ctx.sampleRate * 4;
    var buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    var output = buffer.getChannelData(0);
    var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (var i = 0; i < bufferSize; i++) {
      var white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
    cachedPinkBuffer = buffer;
    return buffer;
  }

  function stopVoice(voice, instant) {
    if (!voice) return;
    var ctx = voice.ctx;
    if (!ctx) return;
    var now = ctx.currentTime;
    var fadeDuration = instant ? 0.04 : 2.0; // Smooth 2s exponential fade-out

    try {
      if (voice.gain && voice.gain.gain) {
        voice.gain.gain.cancelScheduledValues(now);
        var curVal = Math.max(0.0001, voice.gain.gain.value);
        voice.gain.gain.setValueAtTime(curVal, now);
        if (voice.gain.gain.exponentialRampToValueAtTime) {
          voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeDuration);
        } else {
          voice.gain.gain.linearRampToValueAtTime(0.0001, now + fadeDuration);
        }
      }
    } catch(e) {}

    setTimeout(function() {
      try { if (voice.oscLeft) { voice.oscLeft.stop(); voice.oscLeft.disconnect(); } } catch(e) {}
      try { if (voice.oscRight) { voice.oscRight.stop(); voice.oscRight.disconnect(); } } catch(e) {}
      try { if (voice.oscSub) { voice.oscSub.stop(); voice.oscSub.disconnect(); } } catch(e) {}
      try { if (voice.oscHarmonic) { voice.oscHarmonic.stop(); voice.oscHarmonic.disconnect(); } } catch(e) {}
      try { if (voice.lfoOsc) { voice.lfoOsc.stop(); voice.lfoOsc.disconnect(); } } catch(e) {}
      try { if (voice.oceanLfo) { voice.oceanLfo.stop(); voice.oceanLfo.disconnect(); } } catch(e) {}
      try { if (voice.noiseNode) { voice.noiseNode.stop(); voice.noiseNode.disconnect(); } } catch(e) {}
      try { if (voice.gain) { voice.gain.disconnect(); } } catch(e) {}
    }, (fadeDuration + 0.08) * 1000);
  }

  var LunarisAudio = {
    FREQUENCIES: FREQUENCIES,

    getState: function() {
      var f = FREQUENCIES[currentKey] || FREQUENCIES.solfeggio_528;
      return {
        isPlaying: isPlaying,
        currentKey: currentKey,
        currentFreq: f ? f.freq : 528.00,
        binauralMode: binauralMode,
        headphoneMode: headphoneMode,
        ambientMode: ambientMode,
        volume: masterVolume,
        timerMinutes: timerMinutes,
        timerRemainingSeconds: timerRemainingSeconds
      };
    },

    /**
     * Start playing the selected frequency with multi-layer singing bowl & ambient noise
     */
    play: function(key) {
      var ctx = getAudioContext();
      if (!ctx) return false;

      if (ctx.state === 'suspended') {
        ctx.resume().catch(function(){});
      }

      if (key && FREQUENCIES[key]) {
        currentKey = key;
      }

      var preset = FREQUENCIES[currentKey] || FREQUENCIES.solfeggio_528;
      var baseFreq = preset.freq;

      // Binaural brainwave offsets
      var binauralDelta = 0;
      if (binauralMode === 'delta') binauralDelta = 2.5;       // Deep sleep & restoration
      else if (binauralMode === 'theta') binauralDelta = 5.0;  // Deep meditation & intuition
      else if (binauralMode === 'alpha') binauralDelta = 10.0; // Calm focus & relaxation

      // Stop previous voice with soft transition
      if (activeVoice) {
        stopVoice(activeVoice, true);
        activeVoice = null;
      }

      var now = ctx.currentTime;
      var analyser = getAnalyser(ctx);

      // Voice Master Gain with 2-second smooth exponential fade-in
      var voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(0.0001, now);
      if (voiceGain.gain.exponentialRampToValueAtTime) {
        voiceGain.gain.exponentialRampToValueAtTime(Math.max(0.0001, masterVolume), now + 2.0);
      } else {
        voiceGain.gain.linearRampToValueAtTime(masterVolume, now + 2.0);
      }

      // Warm Singing Bowl Filter with slow breathing LFO (0.12 Hz)
      var filterNode = ctx.createBiquadFilter();
      filterNode.type = 'lowpass';
      var baseCutoff = Math.min(2200, Math.max(480, baseFreq * 2.2));
      filterNode.frequency.setValueAtTime(baseCutoff, now);
      filterNode.Q.setValueAtTime(1.8, now);

      // LFO (Tibetan singing bowl breath cycle)
      var lfoOsc = ctx.createOscillator();
      lfoOsc.type = 'sine';
      lfoOsc.frequency.setValueAtTime(0.12, now); // ~8.3 sec breath period
      var lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(Math.min(240, baseFreq * 0.35 + 80), now);
      lfoOsc.connect(lfoGain);
      lfoGain.connect(filterNode.frequency);
      lfoOsc.start(now);

      // Left Channel Oscillator (Carrier)
      var oscLeft = ctx.createOscillator();
      oscLeft.type = 'sine';
      oscLeft.frequency.setValueAtTime(baseFreq, now);

      // Right Channel Oscillator (Carrier + Binaural Delta)
      var oscRight = ctx.createOscillator();
      oscRight.type = 'sine';
      oscRight.frequency.setValueAtTime(baseFreq + binauralDelta, now);

      // Sub-harmonic oscillator (one octave lower for warm presence)
      var oscSub = ctx.createOscillator();
      oscSub.type = 'triangle';
      oscSub.frequency.setValueAtTime(baseFreq * 0.5, now);
      var subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.22, now);
      oscSub.connect(subGain);
      subGain.connect(filterNode);

      // Warm Fifth / Overtone harmonic (perfect 5th singing bowl resonance)
      var oscHarmonic = ctx.createOscillator();
      oscHarmonic.type = 'sine';
      oscHarmonic.frequency.setValueAtTime(baseFreq * 1.5, now);
      var harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(0.12, now);
      oscHarmonic.connect(harmGain);
      harmGain.connect(filterNode);

      // Stereo Panning for True Binaural Separation
      var panAmt = headphoneMode ? 1.0 : 0.40;
      if (ctx.createStereoPanner) {
        var pannerLeft = ctx.createStereoPanner();
        pannerLeft.pan.setValueAtTime(-panAmt, now);
        var pannerRight = ctx.createStereoPanner();
        pannerRight.pan.setValueAtTime(panAmt, now);

        oscLeft.connect(pannerLeft);
        pannerLeft.connect(filterNode);

        oscRight.connect(pannerRight);
        pannerRight.connect(filterNode);
      } else {
        oscLeft.connect(filterNode);
        oscRight.connect(filterNode);
      }

      // Procedural Ambient Background Texture
      var noiseNode = null;
      var oceanLfo = null;
      if (ambientMode !== 'none') {
        try {
          noiseNode = ctx.createBufferSource();
          var isBrown = (ambientMode === 'cosmic' || ambientMode === 'ocean');
          noiseNode.buffer = isBrown ? getBrownNoiseBuffer(ctx) : getPinkNoiseBuffer(ctx);
          noiseNode.loop = true;

          var noiseFilter = ctx.createBiquadFilter();
          var noiseGain = ctx.createGain();

          if (ambientMode === 'cosmic') {
            // 🌌 Kozmik Boşluk: Deep lowpass brown noise
            noiseFilter.type = 'lowpass';
            noiseFilter.frequency.setValueAtTime(220, now);
            noiseFilter.Q.setValueAtTime(1.4, now);
            noiseGain.gain.setValueAtTime(0.12, now);
          } else if (ambientMode === 'rain') {
            // 🌧️ Gece Yağmuru: Bandpass filtered gentle rainfall
            noiseFilter.type = 'bandpass';
            noiseFilter.frequency.setValueAtTime(850, now);
            noiseFilter.Q.setValueAtTime(0.8, now);
            noiseGain.gain.setValueAtTime(0.10, now);
          } else if (ambientMode === 'ocean') {
            // 🌊 Derin Okyanus: Surging wave LFO sweep
            noiseFilter.type = 'lowpass';
            noiseFilter.frequency.setValueAtTime(260, now);
            noiseFilter.Q.setValueAtTime(1.6, now);
            noiseGain.gain.setValueAtTime(0.14, now);

            oceanLfo = ctx.createOscillator();
            oceanLfo.type = 'sine';
            oceanLfo.frequency.setValueAtTime(0.075, now); // ~13 sec surging wave
            var oceanLfoGain = ctx.createGain();
            oceanLfoGain.gain.setValueAtTime(220, now);
            oceanLfo.connect(oceanLfoGain);
            oceanLfoGain.connect(noiseFilter.frequency);
            oceanLfo.start(now);
          }

          noiseNode.connect(noiseFilter);
          noiseFilter.connect(noiseGain);
          noiseGain.connect(voiceGain);
          noiseNode.start(now);
        } catch (e) {}
      }

      // Route through Voice Gain -> Analyser -> Output
      filterNode.connect(voiceGain);
      voiceGain.connect(analyser);

      // Start Oscillators
      oscLeft.start(now);
      oscRight.start(now);
      oscSub.start(now);
      oscHarmonic.start(now);

      activeVoice = {
        ctx: ctx,
        gain: voiceGain,
        oscLeft: oscLeft,
        oscRight: oscRight,
        oscSub: oscSub,
        oscHarmonic: oscHarmonic,
        lfoOsc: lfoOsc,
        oceanLfo: oceanLfo,
        noiseNode: noiseNode
      };

      isPlaying = true;
      this._emitChange();
      return true;
    },

    /**
     * Stop playing with 2-second smooth exponential fade-out
     */
    stop: function(instant) {
      if (!isPlaying || !activeVoice) return;
      stopVoice(activeVoice, instant);
      activeVoice = null;
      isPlaying = false;
      this.clearTimer();
      this._emitChange();
    },

    /**
     * Toggle Play / Stop
     */
    toggle: function(key) {
      if (isPlaying) {
        if (key && key !== currentKey) {
          this.play(key);
        } else {
          this.stop(false);
        }
      } else {
        this.play(key || currentKey);
      }
    },

    setVolume: function(vol) {
      masterVolume = Math.max(0, Math.min(1, vol));
      if (activeVoice && activeVoice.gain && activeVoice.ctx) {
        try {
          var t = activeVoice.ctx.currentTime;
          activeVoice.gain.gain.cancelScheduledValues(t);
          activeVoice.gain.gain.setValueAtTime(activeVoice.gain.gain.value, t);
          activeVoice.gain.gain.linearRampToValueAtTime(masterVolume, t + 0.1);
        } catch(e) {}
      }
      this._emitChange();
    },

    setBinauralMode: function(mode) {
      binauralMode = mode;
      if (isPlaying) {
        this.play(currentKey); // Smooth restart with new brainwave offset
      } else {
        this._emitChange();
      }
    },

    setHeadphoneMode: function(val) {
      headphoneMode = !!val;
      if (isPlaying) {
        this.play(currentKey);
      } else {
        this._emitChange();
      }
    },

    setAmbientMode: function(mode) {
      ambientMode = mode;
      if (isPlaying) {
        this.play(currentKey);
      } else {
        this._emitChange();
      }
    },

    // Session Sleep Timer
    setTimer: function(minutes) {
      this.clearTimer();
      if (!minutes || minutes <= 0) return;

      timerMinutes = minutes;
      timerRemainingSeconds = minutes * 60;
      var self = this;

      if (!isPlaying) {
        self.play(currentKey);
      }

      if (typeof setInterval !== 'undefined') {
        timerInterval = setInterval(function() {
          timerRemainingSeconds--;
          if (timerRemainingSeconds <= 10 && timerRemainingSeconds > 0) {
            // Smooth fade-out in final 10 seconds
            if (activeVoice && activeVoice.gain && activeVoice.ctx) {
              try {
                var now = activeVoice.ctx.currentTime;
                activeVoice.gain.gain.cancelScheduledValues(now);
                activeVoice.gain.gain.linearRampToValueAtTime(0.0001, now + timerRemainingSeconds);
              } catch(e) {}
            }
          }
          if (timerRemainingSeconds <= 0) {
            self.stop(true);
            var lang = (typeof window !== 'undefined' && window.state && window.state.lang) || 'tr';
            var toasts = {
              tr: '✨ Seans tamamlandı. Ruhun dinlendi ve şifalandı ✨',
              en: '✨ Sound session complete. Your soul is relaxed and restored ✨',
              ru: '✨ Сеанс завершен. Душа отдохнула и наполнилась покоем ✨'
            };
            if (typeof showToast === 'function') showToast(toasts[lang] || toasts.tr);
          }
          self._emitChange();
        }, 1000);
      }

      this._emitChange();
    },

    clearTimer: function() {
      if (typeof clearInterval !== 'undefined' && timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
      timerMinutes = null;
      timerRemainingSeconds = 0;
      this._emitChange();
    },

    /**
     * Smart Daily Cosmic Frequency Prescription Engine
     * Combines Live Ephemeris, Retrogrades, Moon Sign & User State
     */
    getDailyPrescription: function() {
      var lang = (typeof window !== 'undefined' && window.state && window.state.lang) || 'tr';
      var liveCel = (typeof window !== 'undefined' && window.LunarisML && typeof window.LunarisML.getLiveCelestialData === 'function') ? window.LunarisML.getLiveCelestialData() : null;
      var moonSign = (liveCel && liveCel.moon && liveCel.moon.sign) || 'cancer';

      // 1. Check Mercury retrograde -> mental clarity priority
      if (liveCel && liveCel.retrogrades && liveCel.retrogrades.some(function(r){ return r.name === 'Merkür' || r.key === 'mercury'; })) {
        return {
          key: 'solfeggio_741',
          freq: 741.00,
          glyph: '💎',
          badge: '☿ Merkür Retro Reçetesi',
          reason: {
            tr: 'Gökyüzünde Merkür retrosu hakim; zihindeki karmaşayı dağıtmak, net ve dingin kararlar almak için 741 Hz Zihinsel Berraklık frekansı ruhuna şifa verecek.',
            en: 'Mercury is currently retrograde; 741 Hz Mental Clarity is prescribed to dissolve cognitive fog and bring crystal focus.',
            ru: 'Меркурий в ретрограде; частота 741 Гц поможет рассеять сомнения и вернуть ясность ума.'
          }
        };
      }

      // 2. Check Moon in Water Sign (Cancer, Scorpio, Pisces) -> deep emotional soothing
      var waterSigns = ['cancer', 'scorpio', 'pisces'];
      if (waterSigns.indexOf(moonSign) !== -1) {
        return {
          key: 'solfeggio_432',
          freq: 432.00,
          glyph: '🌿',
          badge: '☽ Duygusal Su Elementi Rezonansı',
          reason: {
            tr: 'Ay bugün hassas bir su burcunda süzülüyor; kalp çakranı dengelemek ve içsel huzuru korumak için 432 Hz Evrensel Akort frekansı tavsiye ediliyor.',
            en: 'The Moon is drifting through an intuitive Water sign; 432 Hz Universal Peace is prescribed to harmonize your emotions with nature\'s golden ratio.',
            ru: 'Луна проходит через водный знак; частота 432 Гц восстановит внутреннее спокойствие и сердечный баланс.'
          }
        };
      }

      // 3. Check Planetary Hour
      var planetHour = (typeof window !== 'undefined' && window.LunarisML && typeof window.LunarisML.getCurrentPlanetaryHour === 'function') ? window.LunarisML.getCurrentPlanetaryHour(new Date()) : 'sun';
      if (planetHour === 'venus') {
        return {
          key: 'solfeggio_639',
          freq: 639.00,
          glyph: '💖',
          badge: '♀ Venüs Saati Manyetizması',
          reason: {
            tr: 'Venüs gezegen saatinin yumuşak enerjisi devrede; ilişkilerinde şefkati, sevgiyi ve kalp uyumunu çoğaltmak için 639 Hz öneriliyor.',
            en: 'Venus planetary hour is active; 639 Hz Love & Relationship Harmony is prescribed to enhance empathy and soften connection.',
            ru: 'Час Венеры усиливает нежность; частота 639 Гц углубит гармонию в отношениях и любовь к себе.'
          }
        };
      }

      // 4. Default high-vibe cellular renewal (528 Hz Miracle Tone)
      return {
        key: 'solfeggio_528',
        freq: 528.00,
        glyph: '🧬',
        badge: '✦ Günün Kozmik Reçetesi',
        reason: {
          tr: 'Bugünün kozmik akışında hücresel yenilenme, yaşam enerjisini yükseltme ve pozitif mucizelerle hizalanmak için 528 Hz öneriliyor.',
          en: 'Recommended to revitalize your cellular energy, cultivate inner miracles and align with positive manifestation today.',
          ru: 'Рекомендуется для глубинного клеточного обновления, восстановления энергии и гармонии с миром.'
        }
      };
    },

    autoTuneToPlanetaryHour: function() {
      var rx = this.getDailyPrescription();
      this.play(rx.key);
      return rx.key;
    },

    /**
     * Share active healing frequency to Community Wall
     */
    shareSessionToWall: function() {
      var lang = (typeof window !== 'undefined' && window.state && window.state.lang) || 'tr';
      var user = (typeof window !== 'undefined' && window.LunarisAuth && typeof window.LunarisAuth.getUser === 'function') ? window.LunarisAuth.getUser() : null;
      if (!user || user.isDemo || user.isAnonymous) {
        if (typeof openAuthModal === 'function') openAuthModal('login');
        if (typeof showToast === 'function') {
          showToast(lang === 'tr' ? 'Topluluk duvarında paylaşmak için lütfen Google veya E-posta ile giriş yapın ✨' : 'Please sign in with Google or Email to share on the community wall ✨');
        }
        return;
      }

      var preset = FREQUENCIES[currentKey] || FREQUENCIES.solfeggio_528;
      var name = preset.name[lang] || preset.name.tr;
      var intention = preset.intention[lang] || preset.intention.tr;

      var shareText = '';
      if (lang === 'tr') {
        shareText = '🎧 ' + name + ' frekansıyla ruhumu dinlendiriyorum ✦ Niyet: ' + intention + ' ✨ Evrenle rezonanstayım.';
      } else if (lang === 'ru') {
        shareText = '🎧 Настраиваюсь на частоту ' + name + ' ✦ Намерение: ' + intention + ' ✨ В гармонии с космосом.';
      } else {
        shareText = '🎧 Relaxing in sound sanctuary with ' + name + ' ✦ Intention: ' + intention + ' ✨ Aligned with the universe.';
      }

      var wallSec = document.getElementById('wall');
      var wallInput = document.getElementById('wallText');
      if (typeof closeCosmicAudioModal === 'function') closeCosmicAudioModal();
      if (wallSec) wallSec.scrollIntoView({ behavior: 'smooth' });
      if (wallInput) {
        wallInput.value = shareText;
        if (typeof updateWallCharCount === 'function') updateWallCharCount();
        wallInput.focus();
      }
      if (typeof showToast === 'function') {
        showToast(lang === 'tr' ? 'Frekans niyetin duvara aktarıldı! "Paylaş" butonuna basarak duyurabilirsin ✨' : 'Frequency vibe copied to wall! Click "Share" to post ✨');
      }
    },

    playTarotChime: function() {
      var ctx = getAudioContext();
      if (!ctx) return;
      var now = ctx.currentTime;

      var chimeGain = ctx.createGain();
      chimeGain.gain.setValueAtTime(0.0001, now);
      chimeGain.gain.linearRampToValueAtTime(0.25, now + 0.05);
      chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);

      var chord = [528.0, 792.0, 1056.0, 1320.0];
      chord.forEach(function(freq, i) {
        var osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.04);
        osc.connect(chimeGain);
        osc.start(now + i * 0.04);
        osc.stop(now + 2.6);
      });

      chimeGain.connect(ctx.destination);
    },

    getAnalyserData: function() {
      if (!analyserNode || !isPlaying) return null;
      var dataArray = new Uint8Array(analyserNode.frequencyBinCount);
      analyserNode.getByteFrequencyData(dataArray);
      return dataArray;
    },

    _listeners: [],
    subscribe: function(fn) {
      if (typeof fn === 'function') this._listeners.push(fn);
    },
    _emitChange: function() {
      var state = this.getState();
      this._listeners.forEach(function(fn) { fn(state); });
    }
  };

  /* ==========================================================
     AUTOMATIC UI CONTROLLER & SOUND SANCTUARY MODAL
     ========================================================== */

  var visualizerRunning = false;
  var currentFilterCat = 'all'; // 'all', 'solfeggio', 'planet'

  function getCurrentLang() {
    if (typeof window !== 'undefined' && window.state && window.state.lang) {
      return window.state.lang;
    }
    return 'tr';
  }

  function initCosmicAudioUI() {
    if (typeof document === 'undefined') return;

    // 1. Mount Floating Widget
    if (!document.getElementById('cosmicAudioWidget')) {
      var widget = document.createElement('div');
      widget.id = 'cosmicAudioWidget';
      widget.className = 'cosmic-audio-widget';
      widget.setAttribute('title', 'Kozmik Ses Tapınağı (Frekans Terapisi)');
      widget.onclick = function() { openCosmicAudioModal(); };
      /* Erişilebilir ad görünür metinden ("Kozmik Ses 528 Hz") gelir; ayrı
         aria-label görünür metinle uyuşmuyordu (axe label-content-name-mismatch). */
      widget.setAttribute('role', 'button');
      widget.setAttribute('tabindex', '0');
      widget.innerHTML = 
        '<div class="caw-btn" aria-hidden="true"><span id="cawIcon">🎵</span></div>' +
        '<div class="caw-info">' +
          '<span class="caw-title" id="cawTitle">Kozmik Ses</span>' +
          '<span class="caw-freq" id="cawFreq">528 Hz (Yenilenme)</span>' +
        '</div>';
      document.body.appendChild(widget);
    }

    // 2. Mount Sanctuary Modal
    if (!document.getElementById('cosmicAudioModal')) {
      var modal = document.createElement('div');
      modal.id = 'cosmicAudioModal';
      modal.className = 'modal-overlay';
      modal.style.display = 'none';
      modal.onclick = function(e) {
        if (e.target === modal) closeCosmicAudioModal();
      };

      modal.innerHTML = 
        '<div class="modal-box audio-modal-box">' +
          '<button class="modal-close" onclick="closeCosmicAudioModal()" aria-label="Kapat">×</button>' +
          
          '<div class="auth-modal-header" style="margin-bottom:12px;">' +
            '<div class="auth-modal-icon"><span style="font-size:2.2rem;">🪐</span></div>' +
            '<h3 class="auth-modal-title" id="audioModalTitle">Kozmik Ses Tapınağı</h3>' +
            '<p class="auth-modal-sub" id="audioModalSub">Çok Katmanlı Tibet Çanağı Rezonansı, Binaural Dalgalar &amp; Solfeggio Şifası</p>' +
          '</div>' +

          '<!-- 1. GÜNÜN KOZMİK REÇETESİ KARTI -->' +
          '<div class="audio-prescription-card" id="audioPrescriptionCard">' +
            '<div class="apc-badge" id="apcBadge">✨ Günün Kozmik Reçetesi</div>' +
            '<div class="apc-body">' +
              '<div class="apc-glyph" id="apcGlyph">🧬</div>' +
              '<div class="apc-text-wrap">' +
                '<h4 class="apc-title" id="apcTitle">528 Hz — Yaşam Enerjisi &amp; Yenilenme</h4>' +
                '<p class="apc-reason" id="apcReason">Bugünün gökyüzü akışı için önerilen özel frekans.</p>' +
              '</div>' +
            '</div>' +
            '<button class="apc-listen-btn" onclick="applyPrescription()">' +
              '<span>▶</span> <span id="apcBtnText">Reçetemi Dinle</span>' +
            '</button>' +
          '</div>' +

          '<!-- 2. AKTİF ÇALAR & NEFES REHBERİ -->' +
          '<div class="audio-active-strip">' +
            '<div class="aas-breathing-wrap">' +
              '<div class="breathing-orb" id="breathingOrb"></div>' +
              '<div class="breathing-text" id="breathingPhaseText">Nefes Al (4 sn)...</div>' +
            '</div>' +
            '<div class="aas-visualizer-col">' +
              '<div class="audio-visualizer-wrap">' +
                '<canvas id="audioVisualizerCanvas" class="audio-visualizer-canvas"></canvas>' +
              '</div>' +
              '<div class="aas-meta-row">' +
                '<span class="aas-current-freq" id="aasCurrentFreq">528 Hz — Yenilenme</span>' +
                '<span class="aas-timer-countdown" id="aasTimerCountdown" style="display:none;">15:00</span>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<!-- 3. KONTROLLER: BINAURAL, ORTAM SESİ & ZAMANLAYICI -->' +
          '<div class="audio-controls-matrix">' +
            '<!-- Binaural Mod Selector -->' +
            '<div class="acm-group">' +
              '<div class="acm-label">🧠 Beyin Dalgası (Binaural):</div>' +
              '<div class="audio-binaural-selector" id="audioBinauralSelector">' +
                '<button class="ab-btn" data-mode="none" onclick="setAudioBinaural(\'none\')">Saf Ton</button>' +
                '<button class="ab-btn" data-mode="delta" onclick="setAudioBinaural(\'delta\')">🌙 Delta (2.5Hz)</button>' +
                '<button class="ab-btn active" data-mode="theta" onclick="setAudioBinaural(\'theta\')">🌊 Theta (5Hz)</button>' +
                '<button class="ab-btn" data-mode="alpha" onclick="setAudioBinaural(\'alpha\')">⚡ Alpha (10Hz)</button>' +
              '</div>' +
              '<label class="audio-headphone-toggle">' +
                '<input type="checkbox" id="chkAudioHeadphone" onchange="toggleHeadphoneMode(this.checked)">' +
                '<span>🎧 Binaural Kulaklık Modu (Geniş Stereo)</span>' +
              '</label>' +
            '</div>' +

            '<!-- Ambient Noise Selector -->' +
            '<div class="acm-group">' +
              '<div class="acm-label">🌧️ Doğal Arka Plan Dokusu:</div>' +
              '<div class="audio-ambient-selector" id="audioAmbientSelector">' +
                '<button class="amb-btn active" data-amb="cosmic" onclick="setAudioAmbient(\'cosmic\')">🌌 Kozmik Boşluk</button>' +
                '<button class="amb-btn" data-amb="rain" onclick="setAudioAmbient(\'rain\')">🌧️ Gece Yağmuru</button>' +
                '<button class="amb-btn" data-amb="ocean" onclick="setAudioAmbient(\'ocean\')">🌊 Derin Okyanus</button>' +
                '<button class="amb-btn" data-amb="none" onclick="setAudioAmbient(\'none\')">✕ Sessiz</button>' +
              '</div>' +
            '</div>' +

            '<!-- Session Sleep Timer -->' +
            '<div class="acm-group">' +
              '<div class="acm-label">⏱️ Seans Zamanlayıcısı:</div>' +
              '<div class="audio-timer-row" id="audioTimerRow">' +
                '<button class="timer-btn" data-min="5" onclick="setSessionTimer(5)">5 dk</button>' +
                '<button class="timer-btn" data-min="15" onclick="setSessionTimer(15)">15 dk</button>' +
                '<button class="timer-btn" data-min="30" onclick="setSessionTimer(30)">30 dk</button>' +
                '<button class="timer-btn" data-min="0" onclick="setSessionTimer(0)">Süresiz</button>' +
              '</div>' +
            '</div>' +

            '<!-- Volume Slider -->' +
            '<div class="acm-group audio-vol-row">' +
              '<div class="audio-volume-wrap">' +
                '<span>🔊 Ana Ses:</span>' +
                '<input type="range" class="audio-vol-slider" aria-label="Ses düzeyi / Volume" min="0" max="1" step="0.05" value="0.45" oninput="setAudioVolume(this.value)">' +
              '</div>' +
              '<button type="button" class="audio-wall-share-btn" onclick="shareAudioToWall()">' +
                '<span>✨</span> Bu Seansı Duvara Paylaş' +
              '</button>' +
            '</div>' +
          '</div>' +

          '<!-- 4. KATEGORİ SEKMELERİ -->' +
          '<div class="audio-category-tabs">' +
            '<button class="act-tab active" data-cat="all" onclick="filterAudioCategory(\'all\')">✦ Tüm Frekanslar (16)</button>' +
            '<button class="act-tab" data-cat="solfeggio" onclick="filterAudioCategory(\'solfeggio\')">🧘 Solfeggio Şifası (8)</button>' +
            '<button class="act-tab" data-cat="planet" onclick="filterAudioCategory(\'planet\')">🪐 Gezegen Yörüngeleri (8)</button>' +
          '</div>' +

          '<!-- 5. İNTENSİYON-ODAKLI KARTLAR IZGARASI -->' +
          '<div class="audio-freq-grid" id="audioFreqGrid"></div>' +
        '</div>';

      document.body.appendChild(modal);
    }

    renderFrequencyCards();
    renderPrescriptionCard();

    // Subscribe to state updates
    LunarisAudio.subscribe(function(state) {
      updateWidgetUI(state);
      updateModalUI(state);
      if (state.isPlaying && !visualizerRunning) {
        startVisualizer();
      }
    });

    updateWidgetUI(LunarisAudio.getState());
  }

  function renderPrescriptionCard() {
    var rx = LunarisAudio.getDailyPrescription();
    var lang = getCurrentLang();
    var f = FREQUENCIES[rx.key] || FREQUENCIES.solfeggio_528;

    var badgeEl = document.getElementById('apcBadge');
    var glyphEl = document.getElementById('apcGlyph');
    var titleEl = document.getElementById('apcTitle');
    var reasonEl = document.getElementById('apcReason');

    if (badgeEl) badgeEl.textContent = rx.badge;
    if (glyphEl) glyphEl.textContent = f.glyph;
    if (titleEl) titleEl.textContent = f.name[lang] || f.name.tr;
    if (reasonEl) reasonEl.textContent = rx.reason[lang] || rx.reason.tr;
  }

  function renderFrequencyCards() {
    var grid = document.getElementById('audioFreqGrid');
    if (!grid) return;
    var lang = getCurrentLang();
    var state = LunarisAudio.getState();

    var html = '';
    var keys = Object.keys(FREQUENCIES);
    keys.forEach(function(k) {
      var f = FREQUENCIES[k];
      if (currentFilterCat !== 'all' && f.category !== currentFilterCat) {
        return;
      }

      var isActive = state.isPlaying && state.currentKey === k;
      var intention = f.intention[lang] || f.intention.tr;
      var benefit = f.benefit[lang] || f.benefit.tr;

      html += 
        '<div class="audio-freq-card ' + (isActive ? 'active' : '') + '" role="button" tabindex="0" aria-pressed="' + (isActive ? 'true' : 'false') + '" onclick="toggleCosmicAudio(\'' + k + '\')">' +
          '<div class="afc-glyph-wrap" style="--c-accent:' + f.color + '">' +
            '<span class="afc-glyph">' + f.glyph + '</span>' +
            (isActive ? '<span class="afc-pulsing-wave"></span>' : '') +
          '</div>' +
          '<div class="afc-body">' +
            '<div class="afc-head-row">' +
              '<h4 class="afc-intention">' + intention + '</h4>' +
              '<span class="afc-hz-pill">' + f.freq.toFixed(2) + ' Hz</span>' +
            '</div>' +
            '<p class="afc-benefit">' + benefit + '</p>' +
          '</div>' +
        '</div>';
    });

    grid.innerHTML = html;
  }

  function updateWidgetUI(state) {
    var widget = document.getElementById('cosmicAudioWidget');
    var icon = document.getElementById('cawIcon');
    var title = document.getElementById('cawTitle');
    var freq = document.getElementById('cawFreq');
    if (!widget || !icon || !title || !freq) return;

    var lang = getCurrentLang();
    var f = FREQUENCIES[state.currentKey] || FREQUENCIES.solfeggio_528;
    var intention = f.intention[lang] || f.intention.tr;

    if (state.isPlaying) {
      widget.classList.add('playing');
      icon.textContent = f.glyph || '🎵';
      title.textContent = intention.split('&')[0].trim();
      freq.textContent = f.freq.toFixed(1) + ' Hz';
    } else {
      widget.classList.remove('playing');
      icon.textContent = '🎵';
      title.textContent = 'Kozmik Ses';
      freq.textContent = f.freq.toFixed(1) + ' Hz';
    }
  }

  function updateModalUI(state) {
    renderFrequencyCards();

    // Update active frequency label in player strip
    var f = FREQUENCIES[state.currentKey] || FREQUENCIES.solfeggio_528;
    var lang = getCurrentLang();
    var currentFreqLabel = document.getElementById('aasCurrentFreq');
    if (currentFreqLabel) {
      currentFreqLabel.textContent = (f.name[lang] || f.name.tr) + (state.isPlaying ? '  (▶ Yayında)' : '');
    }

    // Update Timer Countdown display
    var cdEl = document.getElementById('aasTimerCountdown');
    if (cdEl) {
      if (state.timerMinutes && state.timerRemainingSeconds > 0) {
        var m = Math.floor(state.timerRemainingSeconds / 60);
        var s = state.timerRemainingSeconds % 60;
        cdEl.textContent = (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
        cdEl.style.display = 'inline-block';
      } else {
        cdEl.style.display = 'none';
      }
    }

    // Update Binaural buttons
    var bSelector = document.getElementById('audioBinauralSelector');
    if (bSelector) {
      bSelector.querySelectorAll('.ab-btn').forEach(function(btn) {
        btn.classList.toggle('active', btn.getAttribute('data-mode') === state.binauralMode);
      });
    }

    // Update Headphone toggle
    var chkHeadphone = document.getElementById('chkAudioHeadphone');
    if (chkHeadphone) {
      chkHeadphone.checked = !!state.headphoneMode;
    }

    // Update Ambient buttons
    var aSelector = document.getElementById('audioAmbientSelector');
    if (aSelector) {
      aSelector.querySelectorAll('.amb-btn').forEach(function(btn) {
        btn.classList.toggle('active', btn.getAttribute('data-amb') === state.ambientMode);
      });
    }

    // Update Timer buttons
    var tRow = document.getElementById('audioTimerRow');
    if (tRow) {
      tRow.querySelectorAll('.timer-btn').forEach(function(btn) {
        var minVal = parseInt(btn.getAttribute('data-min'), 10);
        btn.classList.toggle('active', minVal === (state.timerMinutes || 0));
      });
    }
  }

  // Interactive Visual Breathing Cycle (4s Inhale, 4s Hold, 6s Exhale = 14s total)
  if (typeof setInterval !== 'undefined') {
    var breathingStartTime = Date.now();
    setInterval(function() {
      var orb = document.getElementById('breathingOrb');
      var txt = document.getElementById('breathingPhaseText');
      if (!orb || !txt) return;

      var elapsed = ((Date.now() - breathingStartTime) / 1000) % 14;
      var lang = getCurrentLang();

      if (elapsed < 4) {
        // Inhale
        orb.className = 'breathing-orb inhale';
        txt.textContent = lang === 'tr' ? 'Nefes Al (4 sn)...' : (lang === 'ru' ? 'Вдох (4 сек)...' : 'Inhale (4s)...');
      } else if (elapsed < 8) {
        // Hold
        orb.className = 'breathing-orb hold';
        txt.textContent = lang === 'tr' ? 'Huzuru İçinde Tut (4 sn)...' : (lang === 'ru' ? 'Задержка дыхания (4 сек)...' : 'Hold (4s)...');
      } else {
        // Exhale
        orb.className = 'breathing-orb exhale';
        txt.textContent = lang === 'tr' ? 'Yavaşça Ver (6 sn)...' : (lang === 'ru' ? 'Медленный выдох (6 сек)...' : 'Exhale slowly (6s)...');
      }
    }, 500);
  }

  // Soundwave Spectrum Visualizer
  function startVisualizer() {
    var canvas = document.getElementById('audioVisualizerCanvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    visualizerRunning = true;

    function draw() {
      if (!LunarisAudio.getState().isPlaying) {
        visualizerRunning = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      requestAnimationFrame(draw);

      if (canvas.width !== canvas.offsetWidth || canvas.height !== canvas.offsetHeight) {
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
      }

      var data = LunarisAudio.getAnalyserData();
      var w = canvas.width;
      var h = canvas.height;

      ctx.fillStyle = 'rgba(12, 6, 24, 0.45)';
      ctx.fillRect(0, 0, w, h);

      if (!data) return;

      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#D4AF6A';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#F2D07A';
      ctx.beginPath();

      var sliceWidth = w / data.length;
      var x = 0;

      for (var i = 0; i < data.length; i++) {
        var v = data[i] / 128.0;
        var y = (v * h) / 2;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
        x += sliceWidth;
      }

      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    requestAnimationFrame(draw);
  }

  // Global UI Handlers
  global.openCosmicAudioModal = function() {
    var m = document.getElementById('cosmicAudioModal');
    if (m) {
      m.style.display = 'flex';
      renderPrescriptionCard();
      renderFrequencyCards();
      updateModalUI(LunarisAudio.getState());
    }
  };

  global.closeCosmicAudioModal = function() {
    var m = document.getElementById('cosmicAudioModal');
    if (m) m.style.display = 'none';
  };

  global.toggleCosmicAudio = function(key) {
    LunarisAudio.toggle(key);
  };

  global.setAudioBinaural = function(mode) {
    LunarisAudio.setBinauralMode(mode);
  };

  global.toggleHeadphoneMode = function(checked) {
    LunarisAudio.setHeadphoneMode(checked);
  };

  global.setAudioAmbient = function(mode) {
    LunarisAudio.setAmbientMode(mode);
  };

  global.setSessionTimer = function(min) {
    LunarisAudio.setTimer(parseInt(min, 10));
  };

  global.setAudioVolume = function(vol) {
    LunarisAudio.setVolume(parseFloat(vol));
  };

  global.filterAudioCategory = function(cat) {
    currentFilterCat = cat;
    document.querySelectorAll('.act-tab').forEach(function(tab) {
      tab.classList.toggle('active', tab.getAttribute('data-cat') === cat);
    });
    renderFrequencyCards();
  };

  global.applyPrescription = function() {
    var rx = LunarisAudio.getDailyPrescription();
    LunarisAudio.play(rx.key);
    var lang = getCurrentLang();
    var f = FREQUENCIES[rx.key] || FREQUENCIES.solfeggio_528;
    if (typeof showToast === 'function') {
      showToast((lang === 'tr' ? '✨ Reçete çalınıyor: ' : '✨ Playing prescription: ') + (f.name[lang] || f.name.tr));
    }
  };

  global.shareAudioToWall = function() {
    LunarisAudio.shareSessionToWall();
  };

  global.autoTuneAudio = function() {
    var chosen = LunarisAudio.autoTuneToPlanetaryHour();
    var lang = getCurrentLang();
    var f = FREQUENCIES[chosen];
    if (f && typeof showToast === 'function') {
      showToast((lang === 'tr' ? 'Gezegen Saatiyle Uyumlandı: ' : 'Aligned with Planetary Hour: ') + (f.name[lang] || f.name.tr));
    }
  };

  LunarisAudio.updateLanguage = function(lang) {
    lang = (lang === 'en' || lang === 'ru') ? lang : 'tr';
    renderPrescriptionCard();
    renderFrequencyCards();
    updateWidgetUI(LunarisAudio.getState());
    updateModalUI(LunarisAudio.getState());
  };

  // Mount UI when DOM is ready
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initCosmicAudioUI);
    } else {
      initCosmicAudioUI();
    }
  }

  global.LunarisAudio = LunarisAudio;

})(typeof window !== 'undefined' ? window : global);
