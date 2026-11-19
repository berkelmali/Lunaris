import * as Astronomy from "astronomy-engine";
import {
  DailyCelestialState,
  ElementBalance,
  MoonState,
  NatalChartCalculationParams,
  NatalChartResult,
  NatalHouseData,
  PlanetPosition,
  RetrogradeInfo,
  TransitAspect,
  ZodiacSign
} from "../types/celestial";
import { searchLocations } from "./geocodingService";

const ZODIAC_SIGNS: ZodiacSign[] = [
  "aries",
  "taurus",
  "gemini",
  "cancer",
  "leo",
  "virgo",
  "libra",
  "scorpio",
  "sagittarius",
  "capricorn",
  "aquarius",
  "pisces"
];

const SIGN_NAMES: Record<ZodiacSign, { tr: string; en: string }> = {
  aries: { tr: "Koç", en: "Aries" },
  taurus: { tr: "Boğa", en: "Taurus" },
  gemini: { tr: "İkizler", en: "Gemini" },
  cancer: { tr: "Yengeç", en: "Cancer" },
  leo: { tr: "Aslan", en: "Leo" },
  virgo: { tr: "Başak", en: "Virgo" },
  libra: { tr: "Terazi", en: "Libra" },
  scorpio: { tr: "Akrep", en: "Scorpio" },
  sagittarius: { tr: "Yay", en: "Sagittarius" },
  capricorn: { tr: "Oğlak", en: "Capricorn" },
  aquarius: { tr: "Kova", en: "Aquarius" },
  pisces: { tr: "Balık", en: "Pisces" }
};

const PLANET_NAMES: Record<string, { tr: string; en: string }> = {
  sun: { tr: "Güneş", en: "Sun" },
  moon: { tr: "Ay", en: "Moon" },
  mercury: { tr: "Merkür", en: "Mercury" },
  venus: { tr: "Venüs", en: "Venus" },
  mars: { tr: "Mars", en: "Mars" },
  jupiter: { tr: "Jüpiter", en: "Jupiter" },
  saturn: { tr: "Satürn", en: "Saturn" },
  uranus: { tr: "Uranüs", en: "Uranus" },
  neptune: { tr: "Neptün", en: "Neptune" },
  pluto: { tr: "Plüton", en: "Pluto" }
};

const SIGN_ELEMENTS: Record<ZodiacSign, "fire" | "earth" | "air" | "water"> = {
  aries: "fire",
  leo: "fire",
  sagittarius: "fire",
  taurus: "earth",
  virgo: "earth",
  capricorn: "earth",
  gemini: "air",
  libra: "air",
  aquarius: "air",
  cancer: "water",
  scorpio: "water",
  pisces: "water"
};

const RETRO_POETIC_TR: Record<string, (signNameTr: string) => string> = {
  venus: (s) => `Venüs şu an ${s} burcunda yavaşlıyor (Retrograde); eski duyguların, yarım kalmış bağların ve kalbinde yer etmiş aşkların tekrar yüzeye çıkabilir. Kalbini dinlendir ve geçmişi sevgiyle affet.`,
  mercury: (s) => `Merkür ${s} burcunda derin sularda yavaşlıyor (Retrograde); zihnini aceleci kararlardan uzak tut, sözlerinin ardındaki fısıltıyı dinle ve önemli adımlarda iç sesine alan aç.`,
  mars: (s) => `Mars ${s} burcunda enerjisini içe çekiyor; sabırsız hamleler yerine dingin bir kararlılıkla hareket et. Öfkeyi dönüştürücü bir yaratıcılığa akıtma zamanı.`,
  jupiter: (s) => `Jüpiter ${s} burcunda içsel bir bilgelik yolculuğunda; hakiki şansı dış dünyada değil, kendi ruhsal olgunluğunda arama dönemi.`,
  saturn: (s) => `Satürn ${s} burcunda temelleri gözden geçiriyor; hayatında kalıcı ve sağlam olan değerleri sabırla yeniden inşa et.`,
  uranus: (s) => `Uranüs ${s} burcunda içsel uyanış kıvılcımları saçıyor; özgürleşmek istediğin kalıpları fark et ve kendi özgün gerçeğine sahip çık.`,
  neptune: (s) => `Neptün ${s} burcunda yanılsama perdelerini aralıyor; sezgilerinin saf pınarına güven, hayallerini şefkatle büyüt.`,
  pluto: (s) => `Plüton ${s} burcunda ruhsal bir arınma gerçekleştiriyor; sana artık hizmet etmeyen eski döngüleri hafifleyerek geride bırak.`
};

const MOON_SIGN_POETIC_TR: Record<ZodiacSign, string> = {
  aries: "Ay Koç burcunda alevleniyor. İçindeki cesaret kıvılcımı canlanıyor; kalbin taze bir başlangıç ve cesur bir adım için hevesli.",
  taurus: "Ay Boğa burcunun dingin bahçesinde. Bedenini dinle, huzur veren anlara sığın ve doğanın sakin ritmiyle dengelen.",
  gemini: "Ay İkizler burcunda merakla kanatlanıyor. Zihnin canlı, sohbetler ilham dolu ve yeni keşiflere kapı ardına kadar açık.",
  cancer: "Ay Yengeç burcunun şefkatli sularında. Yuvanın sıcaklığına, sevdiklerinin kalbine ve kendi ruhunun en korunaklı köşesine dönme vakti.",
  leo: "Ay Aslan burcunda parıldıyor. Yaratıcılığını korkusuzca sergile; kalbinden taşan sevgiyi ve neşeyi dünyaya cömertçe saç.",
  virgo: "Ay Başak burcunun özenli enerjisinde. Hayatındaki dağınıklıkları sevgiyle toparla, detaylardaki zarafeti ve ruhsal arınmayı hisset.",
  libra: "Ay Terazi burcunda zarafetle dengeleniyor. İlişkilerinde ahenk, incelik ve nezaketin iyileştirici gücüne alan aç.",
  scorpio: "Ay Akrep burcunun gizemli ve tutkulu sularında süzülüyor. Sezgilerin keskin, hislerin derin ve görünmeyeni hissetme gücün zirvede.",
  sagittarius: "Ay Yay burcunun engin göklerinde geziniyor. Umudunu yüksek tut; içindeki özgür gezgin yeni ufuklara inanmaya hazır.",
  capricorn: "Ay Oğlak burcunun kararlı doruklarında. Sabırla inşa ettiğin hayallerine sadık kal, içindeki olgun gücü takdir et.",
  aquarius: "Ay Kova burcunun özgür rüzgarlarında esiyor. Kalıpların dışına çık, vizyonuna güven ve kalbini insanlığın ortak hayaline bağla.",
  pisces: "Ay Balık burcunun sonsuz okyanusunda. Hayal gücün sınırsız, şefkatin engin; evrenle bir olma ve ruhunu dinlendirme zamanı."
};

function normDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function lonToSign(deg: number): { sign: ZodiacSign; degInSign: number; minute: number; formatted: string } {
  const n = normDeg(deg);
  const signIndex = Math.floor(n / 30) % 12;
  const sign = ZODIAC_SIGNS[signIndex];
  const totalDegInSign = n - signIndex * 30;
  const degInt = Math.floor(totalDegInSign);
  const minInt = Math.floor((totalDegInSign - degInt) * 60);
  const formatted = `${degInt}° ${minInt < 10 ? "0" + minInt : minInt}'`;
  return { sign, degInSign: degInt, minute: minInt, formatted };
}

function getMoonPhaseDetails(date: Date) {
  const phaseAngle = Astronomy.MoonPhase(date); // 0..360
  const illum = Astronomy.Illumination(Astronomy.Body.Moon, date);
  const illumPct = Math.round(illum.phase_fraction * 100);

  let phaseKey = "new_moon";
  let phaseNameTr = "Yeniay";
  let phaseNameEn = "New Moon";

  if (phaseAngle < 22.5 || phaseAngle >= 337.5) {
    phaseKey = "new_moon";
    phaseNameTr = "Yeniay";
    phaseNameEn = "New Moon";
  } else if (phaseAngle < 67.5) {
    phaseKey = "waxing_crescent";
    phaseNameTr = "Hilal (Büyüyen)";
    phaseNameEn = "Waxing Crescent";
  } else if (phaseAngle < 112.5) {
    phaseKey = "first_quarter";
    phaseNameTr = "İlkdördün";
    phaseNameEn = "First Quarter";
  } else if (phaseAngle < 157.5) {
    phaseKey = "waxing_gibbous";
    phaseNameTr = "Şişkin Ay (Büyüyen)";
    phaseNameEn = "Waxing Gibbous";
  } else if (phaseAngle < 202.5) {
    phaseKey = "full_moon";
    phaseNameTr = "Dolunay";
    phaseNameEn = "Full Moon";
  } else if (phaseAngle < 247.5) {
    phaseKey = "waning_gibbous";
    phaseNameTr = "Şişkin Ay (Küçülen)";
    phaseNameEn = "Waning Gibbous";
  } else if (phaseAngle < 292.5) {
    phaseKey = "third_quarter";
    phaseNameTr = "Sondördün";
    phaseNameEn = "Third Quarter";
  } else {
    phaseKey = "waning_crescent";
    phaseNameTr = "Hilal (Küçülen)";
    phaseNameEn = "Waning Crescent";
  }

  return {
    phase: phaseAngle,
    phaseKey,
    phaseNameTr,
    phaseNameEn,
    illumination: illumPct
  };
}

/**
 * Calculates planetary positions using Astronomy Engine.
 */
function calculateBodiesPositions(date: Date): {
  planets: Record<string, PlanetPosition>;
  moonState: MoonState;
  retrogrades: RetrogradeInfo[];
  elementBalance: ElementBalance;
} {
  const bodies: Array<{ key: string; body: Astronomy.Body }> = [
    { key: "sun", body: Astronomy.Body.Sun },
    { key: "mercury", body: Astronomy.Body.Mercury },
    { key: "venus", body: Astronomy.Body.Venus },
    { key: "mars", body: Astronomy.Body.Mars },
    { key: "jupiter", body: Astronomy.Body.Jupiter },
    { key: "saturn", body: Astronomy.Body.Saturn },
    { key: "uranus", body: Astronomy.Body.Uranus },
    { key: "neptune", body: Astronomy.Body.Neptune },
    { key: "pluto", body: Astronomy.Body.Pluto }
  ];

  const planets: Record<string, PlanetPosition> = {};
  const retrogrades: RetrogradeInfo[] = [];
  const elemTotals = { fire: 0, earth: 0, air: 0, water: 0 };

  const weights: Record<string, number> = {
    sun: 3.0,
    moon: 3.0,
    mercury: 1.5,
    venus: 1.5,
    mars: 1.5,
    jupiter: 1.2,
    saturn: 1.2,
    uranus: 0.8,
    neptune: 0.8,
    pluto: 0.8
  };

  // 1. Calculate Moon specifically
  const moonLon = normDeg(Astronomy.EclipticGeoMoon(date).lon);
  const moonInfo = lonToSign(moonLon);
  const moonPhase = getMoonPhaseDetails(date);

  const tPrev = new Date(date.getTime() - 43200000);
  const tNext = new Date(date.getTime() + 43200000);
  const moonLonPrev = normDeg(Astronomy.EclipticGeoMoon(tPrev).lon);
  const moonLonNext = normDeg(Astronomy.EclipticGeoMoon(tNext).lon);
  const moonSpeed = ((moonLonNext - moonLonPrev + 540) % 360) - 180;

  const moonState: MoonState = {
    phase: moonPhase.phase,
    phaseKey: moonPhase.phaseKey,
    phaseNameTr: moonPhase.phaseNameTr,
    phaseNameEn: moonPhase.phaseNameEn,
    illumination: moonPhase.illumination,
    sign: moonInfo.sign,
    signNameTr: SIGN_NAMES[moonInfo.sign].tr,
    degInSign: moonInfo.degInSign,
    formattedDegree: moonInfo.formatted,
    longitude: moonLon
  };

  planets["moon"] = {
    planet: "moon",
    nameTr: PLANET_NAMES.moon.tr,
    nameEn: PLANET_NAMES.moon.en,
    longitude: moonLon,
    sign: moonInfo.sign,
    signNameTr: SIGN_NAMES[moonInfo.sign].tr,
    signNameEn: SIGN_NAMES[moonInfo.sign].en,
    degInSign: moonInfo.degInSign,
    minute: moonInfo.minute,
    formattedDegree: moonInfo.formatted,
    isRetrograde: false,
    speed: moonSpeed
  };
  elemTotals[SIGN_ELEMENTS[moonInfo.sign]] += weights.moon;

  // 2. Calculate remaining bodies
  for (const item of bodies) {
    const lon = normDeg(Astronomy.Ecliptic(Astronomy.GeoVector(item.body, date, true)).elon);
    const sInfo = lonToSign(lon);

    const lPrev = normDeg(Astronomy.Ecliptic(Astronomy.GeoVector(item.body, tPrev, true)).elon);
    const lNext = normDeg(Astronomy.Ecliptic(Astronomy.GeoVector(item.body, tNext, true)).elon);
    const speed = ((lNext - lPrev + 540) % 360) - 180;
    const isRetro = item.key !== "sun" && speed < 0;

    const pos: PlanetPosition = {
      planet: item.key,
      nameTr: PLANET_NAMES[item.key].tr,
      nameEn: PLANET_NAMES[item.key].en,
      longitude: lon,
      sign: sInfo.sign,
      signNameTr: SIGN_NAMES[sInfo.sign].tr,
      signNameEn: SIGN_NAMES[sInfo.sign].en,
      degInSign: sInfo.degInSign,
      minute: sInfo.minute,
      formattedDegree: sInfo.formatted,
      isRetrograde: isRetro,
      speed: speed
    };

    planets[item.key] = pos;
    elemTotals[SIGN_ELEMENTS[sInfo.sign]] += weights[item.key] || 1;

    if (isRetro) {
      const poetFn = RETRO_POETIC_TR[item.key];
      const poetText = poetFn ? poetFn(SIGN_NAMES[sInfo.sign].tr) : `${PLANET_NAMES[item.key].tr} şu an yavaşlıyor (Retrograde).`;
      retrogrades.push({
        planet: item.key,
        nameTr: PLANET_NAMES[item.key].tr,
        sign: sInfo.sign,
        signNameTr: SIGN_NAMES[sInfo.sign].tr,
        formattedDegree: sInfo.formatted,
        poeticTextTr: poetText,
        poeticTextEn: `${PLANET_NAMES[item.key].en} is in Retrograde in ${SIGN_NAMES[sInfo.sign].en}. Review and reflect gently.`
      });
    }
  }

  // 3. Normalize element percentages to 100%
  const sumElems = elemTotals.fire + elemTotals.earth + elemTotals.air + elemTotals.water || 1;
  const elementBalance: ElementBalance = {
    fire: Math.round((elemTotals.fire / sumElems) * 100),
    earth: Math.round((elemTotals.earth / sumElems) * 100),
    air: Math.round((elemTotals.air / sumElems) * 100),
    water: Math.round((elemTotals.water / sumElems) * 100)
  };

  return { planets, moonState, retrogrades, elementBalance };
}

/**
 * Calculates transit aspects between major planets.
 */
function calculateTransitAspects(planets: Record<string, PlanetPosition>): TransitAspect[] {
  const majorBodies = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn"];
  const aspects: TransitAspect[] = [];

  const definitions: Array<{ type: TransitAspect["aspectType"]; angle: number; orb: number; nature: TransitAspect["nature"] }> = [
    { type: "conjunction", angle: 0, orb: 6, nature: "intense" },
    { type: "sextile", angle: 60, orb: 4, nature: "harmonious" },
    { type: "square", angle: 90, orb: 5, nature: "dynamic" },
    { type: "trine", angle: 120, orb: 5, nature: "harmonious" },
    { type: "opposition", angle: 180, orb: 6, nature: "dynamic" }
  ];

  for (let i = 0; i < majorBodies.length; i++) {
    for (let j = i + 1; j < majorBodies.length; j++) {
      const p1 = planets[majorBodies[i]];
      const p2 = planets[majorBodies[j]];
      if (!p1 || !p2) continue;

      let diff = Math.abs(p1.longitude - p2.longitude);
      if (diff > 180) diff = 360 - diff;

      for (const def of definitions) {
        const orb = Math.abs(diff - def.angle);
        if (orb <= def.orb) {
          const p1Tr = PLANET_NAMES[p1.planet]?.tr || p1.planet;
          const p2Tr = PLANET_NAMES[p2.planet]?.tr || p2.planet;
          const typeTr =
            def.type === "conjunction"
              ? "Kavuşum"
              : def.type === "trine"
              ? "Üçgen (Akış)"
              : def.type === "sextile"
              ? "Sekstil (Fırsat)"
              : def.type === "square"
              ? "Kare (Dinamizm)"
              : "Karşıt (Farkındalık)";

          aspects.push({
            planet1: p1.planet,
            planet2: p2.planet,
            aspectType: def.type,
            orb: Math.round(orb * 10) / 10,
            nature: def.nature,
            descriptionTr: `${p1Tr} ve ${p2Tr} arasında ${typeTr} açısı etkin.`
          });
          break;
        }
      }
    }
  }

  return aspects;
}

/**
 * Checks external Astrology API if user credentials are provided.
 */
async function fetchExternalAstrologyApi(date: Date): Promise<any | null> {
  const userId = process.env.ASTROLOGY_API_USER_ID;
  const apiKey = process.env.ASTROLOGY_API_KEY;

  if (!userId || !apiKey || userId === "ASTROLOGY_API_USER_ID_PLACEHOLDER") {
    return null;
  }

  try {
    const authHeader = "Basic " + Buffer.from(`${userId}:${apiKey}`).toString("base64");
    const payload = {
      day: date.getUTCDate(),
      month: date.getUTCMonth() + 1,
      year: date.getUTCFullYear(),
      hour: date.getUTCHours(),
      min: date.getUTCMinutes(),
      lat: 41.0082,
      lon: 28.9784,
      tzone: 3.0
    };

    const res = await fetch("https://json.astrologyapi.com/v1/tropical_transits/daily", {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn("[AstrologyAPI Error]: External call failed, falling back to astronomical engine.", err);
  }
  return null;
}

/**
 * Fetches the daily celestial state with external API integration + mathematical ephemeris fallback.
 */
export async function getDailyCelestialTransits(targetDate?: Date): Promise<DailyCelestialState> {
  const date = targetDate || new Date();
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  const dateKey = `${year}-${month}-${day}`;

  // 1. Try external API (if keys exist)
  const externalData = await fetchExternalAstrologyApi(date);
  const source: "astrology_api" | "astronomy_engine" = externalData ? "astrology_api" : "astronomy_engine";

  // 2. Calculate astronomical state using VSOP87 engine
  const { planets, moonState, retrogrades, elementBalance } = calculateBodiesPositions(date);
  const aspects = calculateTransitAspects(planets);

  // 3. Poetic Turkish narratives
  const moonPoetic = MOON_SIGN_POETIC_TR[moonState.sign] || "";
  const retroCount = retrogrades.length;
  let retroText = "";
  if (retroCount > 0) {
    const rNames = retrogrades.map((r) => r.nameTr).join(", ");
    retroText = ` Gökyüzünde ${rNames} şu an retroda (yavaşlama döngüsünde). Evren seni içsel bir arınmaya ve acele kararlardan kaçınmaya çağırıyor.`;
  } else {
    retroText = " Tüm majör gezegenler ileri harekette; niyetlerini hayata geçirmek için gökyüzü açık bir kapı sunuyor.";
  }

  const poeticHeadlineTr = `Ay ${moonState.signNameTr} Burcunda (${moonState.phaseNameTr}) · %${moonState.illumination} Işık`;
  const poeticAtmosphereTr = `${moonPoetic}${retroText}`;
  const poeticDailyTipTr =
    retrogrades.some((r) => r.planet === "venus")
      ? "Günün Tılsımlı Eylemi: Kalbini geçmişin yüklerinden arındır, kendine şefkatli bir an yarat ve eski duyguları affet."
      : "Günün Tılsımlı Eylemi: İç sesini dinle, doğanın ritmine güven ve derin bir nefesle niyetine odaklan.";

  return {
    dateKey,
    timestamp: Date.now(),
    source,
    moon: moonState,
    planets,
    retrogrades,
    elementBalance,
    aspects,
    poeticHeadlineTr,
    poeticAtmosphereTr,
    poeticDailyTipTr
  };
}

/**
 * Calculates Placidus / Porphyry houses and full Natal Chart details.
 */
export async function calculateNatalChartBackend(params: NatalChartCalculationParams): Promise<NatalChartResult> {
  let lat = params.lat ?? 41.0082;
  let lon = params.lon ?? 28.9784;
  let tzOffset = params.timezoneOffset ?? 3.0;
  let cityName = "İstanbul";
  let tzName = "Europe/Istanbul";

  // Geocode city if provided
  if (params.birthCityQuery) {
    const geoResults = await searchLocations(params.birthCityQuery);
    if (geoResults && geoResults.length > 0) {
      const top = geoResults[0];
      lat = top.lat;
      lon = top.lon;
      tzOffset = top.timezoneOffset;
      cityName = top.city || top.formattedAddress;
      tzName = top.timezoneName;
    }
  }

  // Parse birth date and time
  const parts = params.birthDate.split("-");
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);

  let birthHourNum = 12.0;
  if (typeof params.birthHour === "number") {
    birthHourNum = params.birthHour;
  } else if (typeof params.birthHour === "string") {
    const hp = params.birthHour.split(":");
    birthHourNum = parseInt(hp[0], 10) + (parseInt(hp[1], 10) || 0) / 60.0;
  }

  const hInt = Math.floor(birthHourNum);
  const mInt = Math.floor((birthHourNum - hInt) * 60);
  const formattedHour = `${hInt < 10 ? "0" + hInt : hInt}:${mInt < 10 ? "0" + mInt : mInt}`;

  // Convert to UTC Date
  const utHour = birthHourNum - tzOffset;
  const birthDateUtc = new Date(Date.UTC(y, m, d, Math.floor(utHour), Math.floor(((utHour % 1) + 1) % 1 * 60)));

  // Calculate planetary positions
  const { planets, retrogrades } = calculateBodiesPositions(birthDateUtc);

  // Calculate Sidereal Time (RAMC, MC, ASC)
  const observer = new Astronomy.Observer(lat, lon, 0);
  const gmstHours = Astronomy.SiderealTime(birthDateUtc);
  const ramcDeg = normDeg(gmstHours * 15.0 + lon);
  const epsDeg = Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Sun, birthDateUtc, true)).elon; // True obliquity approximation
  const epsRad = 23.4392911 * (Math.PI / 180.0);

  // MC Calculation: tan(MC) = tan(RAMC) / cos(eps)
  const ramcRad = ramcDeg * (Math.PI / 180.0);
  let mcDeg = normDeg(Math.atan2(Math.sin(ramcRad), Math.cos(ramcRad) * Math.cos(epsRad)) * (180.0 / Math.PI));
  const icDeg = normDeg(mcDeg + 180);

  // ASC Calculation
  const latRad = lat * (Math.PI / 180.0);
  const sinLat = Math.sin(latRad);
  const cosLat = Math.cos(latRad);
  const sinRamc = Math.sin(ramcRad);
  const cosRamc = Math.cos(ramcRad);
  const sinEps = Math.sin(epsRad);
  const cosEps = Math.cos(epsRad);

  const yAsc = cosRamc;
  const xAsc = -(sinRamc * cosEps + (sinLat / (cosLat || 0.0001)) * sinEps);
  let ascDeg = normDeg(Math.atan2(yAsc, xAsc) * (180.0 / Math.PI));
  const dscDeg = normDeg(ascDeg + 180);

  // House cusps
  const cusps: number[] = [];
  const q1 = normDeg(icDeg - ascDeg);
  const q2 = normDeg(dscDeg - icDeg);

  cusps[1] = ascDeg;
  cusps[2] = normDeg(ascDeg + q1 / 3);
  cusps[3] = normDeg(ascDeg + (2 * q1) / 3);
  cusps[4] = icDeg;
  cusps[5] = normDeg(icDeg + q2 / 3);
  cusps[6] = normDeg(icDeg + (2 * q2) / 3);
  cusps[7] = dscDeg;
  cusps[8] = normDeg(dscDeg + q1 / 3);
  cusps[9] = normDeg(dscDeg + (2 * q1) / 3);
  cusps[10] = mcDeg;
  cusps[11] = normDeg(mcDeg + q2 / 3);
  cusps[12] = normDeg(mcDeg + (2 * q2) / 3);

  // Assign planets to houses
  const houses: NatalHouseData[] = [];
  for (let h = 1; h <= 12; h++) {
    const cDeg = cusps[h];
    const sInfo = lonToSign(cDeg);
    houses.push({
      house: h,
      degree: cDeg,
      degInSign: sInfo.degInSign,
      minute: sInfo.minute,
      formatted: sInfo.formatted,
      sign: sInfo.sign,
      signName: SIGN_NAMES[sInfo.sign].tr,
      planets: []
    });
  }

  for (const pKey of Object.keys(planets)) {
    const pl = planets[pKey];
    let assignedHouse = 1;
    for (let h = 1; h <= 12; h++) {
      const nextH = h === 12 ? 1 : h + 1;
      const c1 = cusps[h];
      const c2 = cusps[nextH];
      if (c1 <= c2) {
        if (pl.longitude >= c1 && pl.longitude < c2) {
          assignedHouse = h;
          break;
        }
      } else {
        if (pl.longitude >= c1 || pl.longitude < c2) {
          assignedHouse = h;
          break;
        }
      }
    }
    pl.house = assignedHouse;
    houses[assignedHouse - 1].planets.push(pl);
  }

  // Aspect Configurations: Cazimi, Combust
  const cazimi: string[] = [];
  const combust: string[] = [];
  const sunLon = planets.sun.longitude;

  for (const k of Object.keys(planets)) {
    if (k === "sun") continue;
    let dist = Math.abs(planets[k].longitude - sunLon);
    if (dist > 180) dist = 360 - dist;
    if (dist < 17 / 60) {
      cazimi.push(planets[k].nameTr);
    } else if (dist <= 8.5) {
      combust.push(planets[k].nameTr);
    }
  }

  const ascInfo = lonToSign(ascDeg);
  const mcInfo = lonToSign(mcDeg);
  const dscInfo = lonToSign(dscDeg);
  const icInfo = lonToSign(icDeg);

  const sunSign = planets.sun.signNameTr;
  const moonSign = planets.moon.signNameTr;
  const ascSign = ascInfo.sign;
  const ascSignName = SIGN_NAMES[ascSign].tr;

  return {
    birthInfo: {
      date: params.birthDate,
      hour: birthHourNum,
      formattedHour,
      city: cityName,
      lat,
      lon,
      timezoneOffset: tzOffset,
      timezoneName: tzName
    },
    angles: {
      asc: { sign: ascSign, signName: ascSignName, degree: ascDeg, formatted: ascInfo.formatted },
      mc: { sign: mcInfo.sign, signName: SIGN_NAMES[mcInfo.sign].tr, degree: mcDeg, formatted: mcInfo.formatted },
      dsc: { sign: dscInfo.sign, signName: SIGN_NAMES[dscInfo.sign].tr, degree: dscDeg, formatted: dscInfo.formatted },
      ic: { sign: icInfo.sign, signName: SIGN_NAMES[icInfo.sign].tr, degree: icDeg, formatted: icInfo.formatted }
    },
    houses,
    planets,
    retrogrades,
    aspectConfigurations: {
      cazimi,
      combust,
      grandTrines: [],
      tSquares: [],
      stelliums: []
    },
    mysticReadingTr: {
      greeting: `Sevgili Gezgin, ${cityName} semalarında doğduğun anın gökyüzü haritası çözümlendi.`,
      sunReading: `Güneş'in ${sunSign} burcunda; özün, hayat enerjin ve parıldayan karakterin bu burcun ışığını taşıyor.`,
      moonReading: `Ay'ın ${moonSign} burcunda; iç dünyan, kalbinin hassasiyeti ve sezgilerin derin sular gibi akıyor.`,
      ascReading: `Yükselenin ${ascSignName}; dünyaya sunduğun ilk izlenim ve auran bu burcun zarafetiyle sarmalanmış.`,
      loveWhisper: `Venüs ${planets.venus?.house || 5}. evinde konumlanmış; ilişkilerinde derin sadakat ve ruhsal bağ arayışındasın.`,
      careerWhisper: `Tepe Noktan (MC) ${SIGN_NAMES[mcInfo.sign].tr} burcunda; hayat yolunda saygınlık ve yaratıcı liderlik potansiyelin yüksek.`,
      soulLesson: "Kendi ışığına güvenmek ve başkalarının beklentileri yerine kendi ruhunun sesini takip etmek.",
      protectiveNote: "Enerjini tüketen ortamlardan nazikçe uzaklaş ve içsel dinginliğini koru."
    }
  };
}
