/* ==========================================================
   LUNARIS — Cosmic Astro Database & Local Intelligence Layer
   (astro-db.js — v1.0)
   - Dual-layer storage: IndexedDB (fast, persistent, offline) + 
     localStorage fallback + Cloud Firestore synchronization.
   - Stores user natal profile, 12-house configurations,
     ephemeris cache, cosmic journal feedback, and personalized ML weights.
   ========================================================== */

(function(global) {
  'use strict';

  var DB_NAME = 'lunaris_astro_db';
  var DB_VERSION = 1;
  var STORES = {
    PROFILE: 'natal_profile',
    EPHEMERIS: 'ephemeris_cache',
    JOURNAL: 'cosmic_journal',
    WEIGHTS: 'learned_weights'
  };

  var _idb = null;
  var _memCache = {};

  /* Proje ücretsiz Spark planında: Cloud Functions yayınlanamıyor ve
     global_celestial_state'i yazan da yalnızca o fonksiyonlar. Kapalıyken
     her sayfa açılışında 3 başarısız istek (CORS) ve boşa bir Firestore
     okuması yapılmaz; hesap doğrudan tarayıcıda (Astronomy Engine) yapılır.
     Blaze planına geçilip fonksiyonlar yayınlanırsa true yapılması yeter. */
  var CLOUD_FUNCTIONS_ENABLED = false;

  var LunarisDB = {
    isReady: false,

    /**
     * Initializes IndexedDB with localStorage fallback
     */
    init: function() {
      var self = this;
      return new Promise(function(resolve) {
        if (typeof window === 'undefined' || !window.indexedDB) {
          self.isReady = true;
          return resolve(false);
        }

        try {
          var request = window.indexedDB.open(DB_NAME, DB_VERSION);

          request.onupgradeneeded = function(e) {
            var db = e.target.result;
            if (!db.objectStoreNames.contains(STORES.PROFILE)) {
              db.createObjectStore(STORES.PROFILE, { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains(STORES.EPHEMERIS)) {
              db.createObjectStore(STORES.EPHEMERIS, { keyPath: 'dateKey' });
            }
            if (!db.objectStoreNames.contains(STORES.JOURNAL)) {
              var jStore = db.createObjectStore(STORES.JOURNAL, { keyPath: 'id', autoIncrement: true });
              jStore.createIndex('timestamp', 'timestamp', { unique: false });
            }
            if (!db.objectStoreNames.contains(STORES.WEIGHTS)) {
              db.createObjectStore(STORES.WEIGHTS, { keyPath: 'key' });
            }
          };

          request.onsuccess = function(e) {
            _idb = e.target.result;
            self.isReady = true;
            console.log('🌌 LunarisDB: IndexedDB initialized successfully.');
            self.autoSyncCloud();
            self._kickTransits();
            resolve(true);
          };

          request.onerror = function() {
            self.isReady = true;
            console.warn('⚠️ LunarisDB: IndexedDB failed, falling back to LocalStorage.');
            self._kickTransits();
            resolve(false);
          };
        } catch (err) {
          self.isReady = true;
          self._kickTransits();
          resolve(false);
        }
      });
    },

    /* astro-db.js, lunaris-ml.js ve main.js'ten ÖNCE yükleniyor; IndexedDB hazır
       olduğunda yerel hesap katmanı henüz yoksa gökyüzü verisi hiç üretilmiyordu. */
    _kickTransits: function() {
      var self = this;
      var run = function() { self.fetchDailyTransits().catch(function(){}); };
      if (typeof document !== 'undefined' && document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', run, { once: true });
      } else {
        run();
      }
    },

    /* ─── 1. NATAL PROFILE ─── */
    saveNatalProfile: async function(profile) {
      if (!profile) return false;
      var record = Object.assign({ id: 'primary_user', updatedAt: Date.now() }, profile);
      _memCache.profile = record;

      // LocalStorage
      try {
        localStorage.setItem('lunaris_natal_profile', JSON.stringify(record));
      } catch (e) {}

      // IndexedDB
      if (_idb) {
        try {
          await new Promise(function(res, rej) {
            var tx = _idb.transaction(STORES.PROFILE, 'readwrite');
            var store = tx.objectStore(STORES.PROFILE);
            var req = store.put(record);
            req.onsuccess = function() { res(); };
            req.onerror = function() { rej(); };
          });
        } catch (e) {}
      }

      // Cloud Firestore (if logged in)
      this.syncProfileToCloud(record);
      return true;
    },

    getNatalProfile: async function() {
      if (_memCache.profile) return _memCache.profile;

      // Try IndexedDB first
      if (_idb) {
        try {
          var record = await new Promise(function(res) {
            var tx = _idb.transaction(STORES.PROFILE, 'readonly');
            var store = tx.objectStore(STORES.PROFILE);
            var req = store.get('primary_user');
            req.onsuccess = function() { res(req.result || null); };
            req.onerror = function() { res(null); };
          });
          if (record) {
            _memCache.profile = record;
            return record;
          }
        } catch (e) {}
      }

      // Fallback LocalStorage
      try {
        var raw = localStorage.getItem('lunaris_natal_profile');
        if (raw) {
          var parsed = JSON.parse(raw);
          _memCache.profile = parsed;
          return parsed;
        }
      } catch (e) {}

      return null;
    },

    // Aliases
    getUserProfile: function() {
      return this.getNatalProfile();
    },
    saveUserProfile: function(profile) {
      return this.saveNatalProfile(profile);
    },

    /* ─── 2. EPHEMERIS & TRANSIT CACHE & LIVE BACKEND API ─── */
    saveEphemerisCache: async function(dateKey, data) {
      if (!dateKey || !data) return;
      var record = { dateKey: dateKey, data: data, savedAt: Date.now() };
      _memCache['eph_' + dateKey] = record;

      if (_idb) {
        try {
          var tx = _idb.transaction(STORES.EPHEMERIS, 'readwrite');
          tx.objectStore(STORES.EPHEMERIS).put(record);
        } catch (e) {}
      }
    },

    getEphemerisCache: async function(dateKey) {
      if (_memCache['eph_' + dateKey]) return _memCache['eph_' + dateKey].data;

      if (_idb) {
        try {
          var record = await new Promise(function(res) {
            var tx = _idb.transaction(STORES.EPHEMERIS, 'readonly');
            var req = tx.objectStore(STORES.EPHEMERIS).get(dateKey);
            req.onsuccess = function() { res(req.result || null); };
            req.onerror = function() { res(null); };
          });
          if (record && record.data) {
            _memCache['eph_' + dateKey] = record;
            return record.data;
          }
        } catch (e) {}
      }
      return null;
    },

    /**
     * Fetches live daily planetary transits with tiered caching:
     * Memory -> IndexedDB -> Firestore (global_celestial_state) -> Cloud Function -> Local fallback.
     */
    fetchDailyTransits: async function(forceRefresh) {
      var self = this;
      var now = new Date();
      var todayKey = now.getUTCFullYear() + '-' +
        String(now.getUTCMonth() + 1).padStart(2, '0') + '-' +
        String(now.getUTCDate()).padStart(2, '0');

      // 1. Tier 1: Local persistent cache
      if (!forceRefresh) {
        var cached = await self.getEphemerisCache(todayKey);
        /* v2: eski kayıtlarda Ay evresi/aydınlanma sabit yazılmıştı — yeniden hesapla */
        if (cached && cached.planets && cached.moon && cached.v === 2) {
          if (typeof window !== 'undefined' && window.LunarisML && typeof window.LunarisML.setLiveCelestialData === 'function') {
            window.LunarisML.setLiveCelestialData(cached);
          }
          /* önbellekten gelse de ekranlar haberdar olsun (ilk boyamadan sonra gelebilir) */
          if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            window.dispatchEvent(new CustomEvent('lunaris:celestial_ready', { detail: cached }));
          }
          return cached;
        }
      }

      // 2. Tier 2: Firestore global cache direct read (zero cost / quota efficient)
      if (CLOUD_FUNCTIONS_ENABLED && typeof window !== 'undefined' && window.LunarisAuth && window.LunarisAuth._db) {
        try {
          var snap = await window.LunarisAuth._db.collection('global_celestial_state').doc('current').get();
          if (snap.exists && snap.data() && snap.data().dateKey === todayKey) {
            var fData = snap.data();
            await self.saveEphemerisCache(todayKey, fData);
            if (window.LunarisML && typeof window.LunarisML.setLiveCelestialData === 'function') {
              window.LunarisML.setLiveCelestialData(fData);
            }
            if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
              window.dispatchEvent(new CustomEvent('lunaris:celestial_ready', { detail: fData }));
            }
            return fData;
          }
        } catch (fErr) {}
      }

      // 3. Tier 3: Firebase Cloud Function HTTP endpoint or callable
      if (CLOUD_FUNCTIONS_ENABLED) try {
        var endpoints = [
          '/fetchDailyTransitsHttp',
          'https://fetchdailytransitshttp-b247w7bfaq-uc.a.run.app',
          'https://us-central1-lunaris-1.cloudfunctions.net/fetchDailyTransitsHttp'
        ];
        for (var i = 0; i < endpoints.length; i++) {
          try {
            var resp = await fetch(endpoints[i], { method: 'GET', headers: { 'Accept': 'application/json' } });
            if (resp.ok) {
              var json = await resp.json();
              if (json && json.data) {
                var cData = json.data;
                await self.saveEphemerisCache(todayKey, cData);
                if (window.LunarisML && typeof window.LunarisML.setLiveCelestialData === 'function') {
                  window.LunarisML.setLiveCelestialData(cData);
                }
                if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
                  window.dispatchEvent(new CustomEvent('lunaris:celestial_ready', { detail: cData }));
                }
                return cData;
              }
            }
          } catch (e) {}
        }
      } catch (cfErr) {}

      // 4. Tier 4: Client-side mathematical fallback via LunarisML / Astronomy Engine
      if (typeof window !== 'undefined' && window.LunarisML && typeof window.LunarisML.calcPlanetPositions === 'function') {
        var fallbackState = self._generateLocalFallbackTransits(todayKey);
        await self.saveEphemerisCache(todayKey, fallbackState);
        if (window.LunarisML && typeof window.LunarisML.setLiveCelestialData === 'function') {
          window.LunarisML.setLiveCelestialData(fallbackState);
        }
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
          window.dispatchEvent(new CustomEvent('lunaris:celestial_ready', { detail: fallbackState }));
        }
        return fallbackState;
      }

      return null;
    },

    /**
     * Resolves birth city to Lat/Lng and timezone using Cloud Function geocoding.
     */
    geocodeCity: async function(query) {
      if (!query || query.trim().length < 2) return [];
      var q = query.trim();

      /* Ücretsiz katman: Open-Meteo geocoding — anahtarsız, CORS açık, yazdıkça
         aramaya izin veriyor (Nominatim'in kullanım koşulları buna izin vermez).
         IANA saat dilimi adı döner; doğum anındaki UTC farkı ondan hesaplanır. */
      if (!CLOUD_FUNCTIONS_ENABLED) {
        var lang = 'tr';
        try { lang = (document.documentElement.lang || 'tr').slice(0, 2); } catch (e) {}
        try {
          var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
          var timer = ctrl ? setTimeout(function() { ctrl.abort(); }, 6000) : null;
          var r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=6&format=json&language=' +
            encodeURIComponent(lang) + '&name=' + encodeURIComponent(q), ctrl ? { signal: ctrl.signal } : undefined);
          if (timer) clearTimeout(timer);
          if (r.ok) {
            var om = await r.json();
            var list = (om && Array.isArray(om.results) ? om.results : []).filter(function(x) {
              return typeof x.latitude === 'number' && typeof x.longitude === 'number';
            }).map(function(x) {
              var parts = [x.name, x.admin1 && x.admin1 !== x.name ? x.admin1 : null, x.country].filter(Boolean);
              return {
                name: x.name,
                formatted: parts.join(', '),
                lat: x.latitude,
                lon: x.longitude,
                lng: x.longitude,
                timezone: x.timezone || null,
                source: 'open-meteo'
              };
            });
            if (list.length) return list;
          }
        } catch (e) {}
        return this._localCityMatches(q);
      }

      try {
        var endpoints = [
          '/geocodeLocationHttp?q=' + encodeURIComponent(query.trim()),
          'https://geocodelocationhttp-b247w7bfaq-uc.a.run.app?q=' + encodeURIComponent(query.trim()),
          'https://us-central1-lunaris-1.cloudfunctions.net/geocodeLocationHttp?q=' + encodeURIComponent(query.trim())
        ];
        for (var i = 0; i < endpoints.length; i++) {
          try {
            var resp = await fetch(endpoints[i]);
            if (resp.ok) {
              var resJson = await resp.json();
              if (resJson && resJson.data && resJson.data.length > 0) return resJson.data;
            }
          } catch (e) {}
        }
      } catch (err) {}
      return [];
    },

    /**
     * Requests high-precision Natal Chart calculation from Cloud Function.
     */
    /* Çevrimdışı / servis yanıt vermezse: sayfadaki hazır şehir listesinden ara */
    _localCityMatches: function(q) {
      var norm = function(s) {
        return String(s || '').toLocaleLowerCase('tr')
          .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ı/g, 'i')
          .replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[ãâá]/g, 'a').replace(/[^a-z0-9]/g, '');
      };
      var nq = norm(q);
      if (!nq || typeof document === 'undefined') return [];
      var out = [];
      var opts = document.querySelectorAll('#deepBirthCity option[data-tz]');
      for (var i = 0; i < opts.length && out.length < 6; i++) {
        var o = opts[i];
        var label = (o.textContent || '').trim();
        if (norm(label).indexOf(nq) === -1) continue;
        var v = String(o.value).split(',');
        out.push({
          name: label, formatted: label,
          lat: parseFloat(v[0]), lon: parseFloat(v[1]), lng: parseFloat(v[1]),
          timezone: o.getAttribute('data-tz'), source: 'local'
        });
      }
      return out;
    },

    calculateNatalChart: async function(params) {
      if (!params || !params.birthDate) return null;
      if (!CLOUD_FUNCTIONS_ENABLED) return null;
      try {
        var endpoints = [
          '/calculateNatalChartHttp',
          'https://calculatenatalcharthttp-b247w7bfaq-uc.a.run.app',
          'https://us-central1-lunaris-1.cloudfunctions.net/calculateNatalChartHttp'
        ];
        for (var i = 0; i < endpoints.length; i++) {
          try {
            var resp = await fetch(endpoints[i], {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(params)
            });
            if (resp.ok) {
              var resJson = await resp.json();
              if (resJson && resJson.data) return resJson.data;
            }
          } catch (e) {}
        }
      } catch (err) {}
      return null;
    },

    _generateLocalFallbackTransits: function(todayKey) {
      var ML = (typeof window !== 'undefined') ? window.LunarisML : null;
      if (!ML) return null;
      var now = new Date();
      var pos = ML.calcPlanetPositions(now);
      var retrogrades = [];
      var signNames = {
        aries: 'Koç', taurus: 'Boğa', gemini: 'İkizler', cancer: 'Yengeç',
        leo: 'Aslan', virgo: 'Başak', libra: 'Terazi', scorpio: 'Akrep',
        sagittarius: 'Yay', capricorn: 'Oğlak', aquarius: 'Kova', pisces: 'Balık'
      };
      var pNames = {
        sun: 'Güneş', moon: 'Ay', mercury: 'Merkür', venus: 'Venüs', mars: 'Mars',
        jupiter: 'Jüpiter', saturn: 'Satürn', uranus: 'Uranüs', neptune: 'Neptün', pluto: 'Plüton'
      };
      var planetsMap = {};
      var elemWeights = { fire: 0, earth: 0, air: 0, water: 0 };
      var signElements = {
        aries: 'fire', leo: 'fire', sagittarius: 'fire',
        taurus: 'earth', virgo: 'earth', capricorn: 'earth',
        gemini: 'air', libra: 'air', aquarius: 'air',
        cancer: 'water', scorpio: 'water', pisces: 'water'
      };

      var keys = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
      for (var k = 0; k < keys.length; k++) {
        var key = keys[k];
        var lon = (pos && typeof pos[key] === 'number') ? pos[key] : 0;
        var sIdx = Math.floor(lon / 30) % 12;
        var sKeys = ['aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces'];
        var sKey = sKeys[sIdx] || 'aries';
        var dInSign = Math.floor(lon % 30);
        var isRetro = false;
        if (typeof window !== 'undefined' && typeof window.lunarisIsRetrogradeOn === 'function' && key !== 'sun' && key !== 'moon') {
          isRetro = Boolean(window.lunarisIsRetrogradeOn(key, now.getTime()));
        }
        var pObj = {
          planet: key,
          nameTr: pNames[key] || key,
          nameEn: key.charAt(0).toUpperCase() + key.slice(1),
          longitude: lon,
          sign: sKey,
          signNameTr: signNames[sKey] || sKey,
          degInSign: dInSign,
          minute: Math.floor((lon % 1) * 60),
          formattedDegree: dInSign + '°',
          isRetrograde: isRetro,
          speed: isRetro ? -0.2 : 0.5
        };
        planetsMap[key] = pObj;
        elemWeights[signElements[sKey] || 'fire'] += (key === 'sun' || key === 'moon' ? 2.5 : 1.2);
        if (isRetro) {
          var retroMsgsTr = {
            mercury: 'İletişimde ve kararlarda acele etmeyip sözlerini sakinlikle seçme vakti.',
            venus: 'Kalbindeki duyguları dinlendirme ve ilişkilerde iç sesine kulak verme vakti.',
            mars: 'Enerjini boşa yormayıp sakin ve emin adımlarla ilerleme vakti.',
            jupiter: 'Dışarıdaki koşuşturmadan sıyrılıp elindeki güzellikleri fark etme vakti.',
            saturn: 'Yarım kalan işleri sakince toparlayıp adımlarını sağlamlaştırma vakti.',
            uranus: 'Seni sıkan alışkanlıkları esnetip kendine nefes alacak alan açma vakti.',
            neptune: 'Sezgilerine, rüyalarına ve ruhsal dinlenmeye vakit ayırma dönemi.',
            pluto: 'Seni yoran eski yükleri geride bırakıp içten içe tazelenme dönemi.'
          };
          var retroMsgsEn = {
            mercury: 'A gentle time to slow down in communication and double-check decisions.',
            venus: 'A tender time to rest your heart and listen to your feelings in relationships.',
            mars: 'A time to pace your energy and move forward with calm, steady steps.',
            jupiter: 'A time to step back from the rush and appreciate inner wisdom.',
            saturn: 'A time to calmly tidy up unfinished plans and strengthen your foundations.',
            uranus: 'A time to loosen rigid habits and give yourself room to breathe.',
            neptune: 'A time to honor your intuition, dreams, and quiet inner rest.',
            pluto: 'A time to release old emotional weight and gently renew yourself.'
          };
          retrogrades.push({
            planet: key,
            nameTr: pNames[key] || key,
            sign: sKey,
            signNameTr: signNames[sKey] || sKey,
            formattedDegree: dInSign + '°',
            poeticTextTr: (pNames[key] || key) + ': ' + (retroMsgsTr[key] || 'İç sesini dinleyip kendine zaman tanı.'),
            poeticTextEn: (key.charAt(0).toUpperCase() + key.slice(1)) + ': ' + (retroMsgsEn[key] || 'Take a gentle pause and listen within.')
          });
        }
      }

      var totalE = elemWeights.fire + elemWeights.earth + elemWeights.air + elemWeights.water || 1;
      var moonS = planetsMap.moon || { sign: 'scorpio', signNameTr: 'Akrep', degInSign: 15 };
      var mPhase = (typeof ML.getMoonPhaseName === 'function') ? ML.getMoonPhaseName(now) : { tr: 'Hilal' };
      /* Ana sayfadaki Ay bölümüyle (main.js calculateMoonPhase) aynı ad görünsün */
      if (typeof window !== 'undefined' && typeof window.calculateMoonPhase === 'function') {
        try {
          var mp = window.calculateMoonPhase(now);
          if (mp && mp.phaseName && mp.phaseName.tr) {
            mPhase = { tr: mp.phaseName.tr, en: mp.phaseName.en, ru: mp.phaseName.ru,
              index: Math.floor(((mp.phase * 360 + 22.5) % 360) / 45) };
          }
        } catch (e) {}
      }
      /* Eskiden evre açısı 45° ve aydınlanma %12 sabit yazılıyordu */
      var AE = (typeof window !== 'undefined') ? window.Astronomy : null;
      var phaseDeg = null, illum = null;
      try { if (AE) phaseDeg = Math.round(AE.MoonPhase(now)); } catch (e) {}
      try { if (AE) illum = Math.round(AE.Illumination('Moon', now).phase_fraction * 100); } catch (e) {}
      if (phaseDeg === null && typeof mPhase.fraction === 'number') phaseDeg = Math.round(mPhase.fraction * 360);
      if (illum === null && phaseDeg !== null) illum = Math.round((1 - Math.cos(phaseDeg * Math.PI / 180)) / 2 * 100);
      var PHASE_KEYS = ['new_moon', 'waxing_crescent', 'first_quarter', 'waxing_gibbous', 'full_moon', 'waning_gibbous', 'last_quarter', 'waning_crescent'];

      return {
        dateKey: todayKey,
        timestamp: Date.now(),
        source: 'astronomy_engine',
        v: 2,
        moon: {
          phase: phaseDeg,
          phaseKey: PHASE_KEYS[typeof mPhase.index === 'number' ? mPhase.index : 1],
          phaseNameTr: mPhase.tr || 'Hilal (Büyüyen)',
          phaseNameEn: mPhase.en || 'Waxing Crescent',
          phaseName: mPhase.en || 'Waxing Crescent',
          phaseNameRu: mPhase.ru || '',
          illumination: illum,
          sign: moonS.sign,
          signNameTr: moonS.signNameTr,
          signName: moonS.sign ? moonS.sign.charAt(0).toUpperCase() + moonS.sign.slice(1) : '',
          degInSign: moonS.degInSign,
          formattedDegree: moonS.formattedDegree,
          longitude: moonS.longitude
        },
        planets: planetsMap,
        retrogrades: retrogrades,
        elementBalance: {
          fire: Math.round((elemWeights.fire / totalE) * 100),
          earth: Math.round((elemWeights.earth / totalE) * 100),
          air: Math.round((elemWeights.air / totalE) * 100),
          water: Math.round((elemWeights.water / totalE) * 100)
        },
        aspects: [],
        poeticHeadlineTr: 'Ay ' + moonS.signNameTr + ' Burcunda (' + (mPhase.tr || 'Hilal') + ')',
        poeticAtmosphereTr: 'Ay ' + moonS.signNameTr + ' burcunun sezgisel enerjisinde süzülüyor. Kalbini dinlendir ve iç sesine güven.',
        poeticDailyTipTr: 'Günün Tılsımlı Eylemi: Kendine şefkatli bir an yarat ve derin bir nefesle niyetine odaklan.'
      };
    },

    /* ─── 3. COSMIC JOURNAL & ML FEEDBACK ─── */
    saveJournalFeedback: async function(entry) {
      if (!entry) return false;
      var record = Object.assign({
        timestamp: Date.now(),
        dateStr: (new Date()).toISOString().split('T')[0]
      }, entry);

      // LocalStorage list
      try {
        var existing = JSON.parse(localStorage.getItem('lunaris_cosmic_journal') || '[]');
        existing.unshift(record);
        if (existing.length > 100) existing = existing.slice(0, 100);
        localStorage.setItem('lunaris_cosmic_journal', JSON.stringify(existing));
      } catch (e) {}

      // IndexedDB
      if (_idb) {
        try {
          var tx = _idb.transaction(STORES.JOURNAL, 'readwrite');
          tx.objectStore(STORES.JOURNAL).add(record);
        } catch (e) {}
      }

      // Cloud Firestore sync
      this.syncJournalToCloud(record);
      return true;
    },

    getRecentJournalFeedback: async function(limit) {
      limit = limit || 20;

      if (_idb) {
        try {
          var results = await new Promise(function(res) {
            var tx = _idb.transaction(STORES.JOURNAL, 'readonly');
            var store = tx.objectStore(STORES.JOURNAL);
            var index = store.index('timestamp');
            var req = index.openCursor(null, 'prev');
            var list = [];
            req.onsuccess = function(e) {
              var cursor = e.target.result;
              if (cursor && list.length < limit) {
                list.push(cursor.value);
                cursor.continue();
              } else {
                res(list);
              }
            };
            req.onerror = function() { res([]); };
          });
          if (results && results.length) return results;
        } catch (e) {}
      }

      try {
        var raw = JSON.parse(localStorage.getItem('lunaris_cosmic_journal') || '[]');
        return raw.slice(0, limit);
      } catch (e) {
        return [];
      }
    },

    /* ─── 4. LEARNED ML WEIGHTS ─── */
    savePersonalWeights: async function(weights) {
      if (!weights) return false;
      var record = { key: 'active_weights', weights: weights, updatedAt: Date.now() };
      _memCache.weights = weights;

      try {
        localStorage.setItem('lunaris_personal_weights', JSON.stringify(weights));
      } catch (e) {}

      if (_idb) {
        try {
          var tx = _idb.transaction(STORES.WEIGHTS, 'readwrite');
          tx.objectStore(STORES.WEIGHTS).put(record);
        } catch (e) {}
      }

      this.syncWeightsToCloud(weights);
      return true;
    },

    getPersonalWeights: async function() {
      if (_memCache.weights) return _memCache.weights;

      if (_idb) {
        try {
          var record = await new Promise(function(res) {
            var tx = _idb.transaction(STORES.WEIGHTS, 'readonly');
            var req = tx.objectStore(STORES.WEIGHTS).get('active_weights');
            req.onsuccess = function() { res(req.result || null); };
            req.onerror = function() { res(null); };
          });
          if (record && record.weights) {
            _memCache.weights = record.weights;
            return record.weights;
          }
        } catch (e) {}
      }

      try {
        var raw = localStorage.getItem('lunaris_personal_weights');
        if (raw) {
          var parsed = JSON.parse(raw);
          _memCache.weights = parsed;
          return parsed;
        }
      } catch (e) {}

      return null;
    },

    /* ─── 5. CLOUD FIRESTORE SYNCHRONIZATION ─── */
    syncProfileToCloud: function(profile) {
      if (typeof window !== 'undefined' && window.LunarisAuth && typeof window.LunarisAuth.isLoggedIn === 'function' && window.LunarisAuth.isLoggedIn()) {
        try {
          var user = window.LunarisAuth.getUser();
          if (user && user.uid && window.LunarisAuth._db) {
            var docRef = window.LunarisAuth._db.collection('users').doc(user.uid);
            docRef.set({ astro_profile: profile, astro_updated_at: Date.now() }, { merge: true }).catch(function(){});
          }
        } catch (e) {}
      }
    },

    syncJournalToCloud: function(entry) {
      if (typeof window !== 'undefined' && window.LunarisAuth && typeof window.LunarisAuth.isLoggedIn === 'function' && window.LunarisAuth.isLoggedIn()) {
        try {
          var user = window.LunarisAuth.getUser();
          if (user && user.uid && window.LunarisAuth._db) {
            window.LunarisAuth._db.collection('users').doc(user.uid).collection('cosmic_journal').add(entry).catch(function(){});
          }
        } catch (e) {}
      }
    },

    syncWeightsToCloud: function(weights) {
      if (typeof window !== 'undefined' && window.LunarisAuth && typeof window.LunarisAuth.isLoggedIn === 'function' && window.LunarisAuth.isLoggedIn()) {
        try {
          var user = window.LunarisAuth.getUser();
          if (user && user.uid && window.LunarisAuth._db) {
            window.LunarisAuth._db.collection('users').doc(user.uid).collection('ml_intelligence').doc('weights').set({
              weights: weights,
              updatedAt: Date.now()
            }).catch(function(){});
          }
        } catch (e) {}
      }
    },

    autoSyncCloud: async function() {
      var self = this;
      if (typeof window !== 'undefined' && window.LunarisAuth && typeof window.LunarisAuth.isLoggedIn === 'function' && window.LunarisAuth.isLoggedIn()) {
        try {
          var user = window.LunarisAuth.getUser();
          if (user && user.uid && window.LunarisAuth._db) {
            // Load remote profile if local is empty
            var localProfile = await self.getNatalProfile();
            if (!localProfile) {
              var doc = await window.LunarisAuth._db.collection('users').doc(user.uid).get();
              if (doc.exists && doc.data().astro_profile) {
                await self.saveNatalProfile(doc.data().astro_profile);
              }
            }
          }
        } catch (e) {}
      }
    }
  };

  // Auto-init on script load
  LunarisDB.init();

  /* window.LunarisDB adı firebase-config.js'te Firestore örneğine ait; ikisi
     aynı adı kullanınca hangisi sonra yüklenirse öbürünü eziyordu. */
  global.LunarisAstroDB = LunarisDB;

})(typeof window !== 'undefined' ? window : global);
