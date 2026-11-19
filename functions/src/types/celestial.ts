export type ZodiacSign =
  | "aries"
  | "taurus"
  | "gemini"
  | "cancer"
  | "leo"
  | "virgo"
  | "libra"
  | "scorpio"
  | "sagittarius"
  | "capricorn"
  | "aquarius"
  | "pisces";

export interface PlanetPosition {
  planet: string;
  nameTr: string;
  nameEn: string;
  longitude: number;
  sign: ZodiacSign;
  signNameTr: string;
  signNameEn: string;
  degInSign: number;
  minute: number;
  formattedDegree: string;
  isRetrograde: boolean;
  speed: number;
  house?: number;
}

export interface MoonState {
  phase: number; // 0..360 or 0..1
  phaseNameTr: string;
  phaseNameEn: string;
  phaseKey: string;
  illumination: number; // 0..100%
  sign: ZodiacSign;
  signNameTr: string;
  degInSign: number;
  formattedDegree: string;
  longitude: number;
}

export interface RetrogradeInfo {
  planet: string;
  nameTr: string;
  sign: ZodiacSign;
  signNameTr: string;
  formattedDegree: string;
  poeticTextTr: string;
  poeticTextEn: string;
}

export interface ElementBalance {
  fire: number;
  earth: number;
  air: number;
  water: number;
}

export interface TransitAspect {
  planet1: string;
  planet2: string;
  aspectType: "conjunction" | "opposition" | "trine" | "square" | "sextile";
  orb: number;
  nature: "harmonious" | "intense" | "dynamic";
  descriptionTr: string;
}

export interface DailyCelestialState {
  dateKey: string; // YYYY-MM-DD
  timestamp: number;
  source: "astrology_api" | "astronomy_engine";
  moon: MoonState;
  planets: Record<string, PlanetPosition>;
  retrogrades: RetrogradeInfo[];
  elementBalance: ElementBalance;
  aspects: TransitAspect[];
  poeticHeadlineTr: string;
  poeticAtmosphereTr: string;
  poeticDailyTipTr: string;
}

export interface GeocodingResult {
  query: string;
  formattedAddress: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  timezoneOffset: number; // in hours, e.g. +3
  timezoneName: string;   // e.g. "Europe/Istanbul"
  source: "opencage" | "fallback";
}

export interface NatalChartCalculationParams {
  birthDate: string; // YYYY-MM-DD
  birthHour?: string | number; // "14:30" or 14.5
  birthCityQuery?: string;
  lat?: number;
  lon?: number;
  timezoneOffset?: number;
  lang?: "tr" | "en" | "ru";
}

export interface NatalHouseData {
  house: number;
  degree: number;
  degInSign: number;
  minute: number;
  formatted: string;
  sign: ZodiacSign;
  signName: string;
  planets: PlanetPosition[];
}

export interface NatalChartResult {
  birthInfo: {
    date: string;
    hour: number;
    formattedHour: string;
    city?: string;
    lat: number;
    lon: number;
    timezoneOffset: number;
    timezoneName?: string;
  };
  angles: {
    asc: { sign: ZodiacSign; signName: string; degree: number; formatted: string };
    mc: { sign: ZodiacSign; signName: string; degree: number; formatted: string };
    dsc: { sign: ZodiacSign; signName: string; degree: number; formatted: string };
    ic: { sign: ZodiacSign; signName: string; degree: number; formatted: string };
  };
  houses: NatalHouseData[];
  planets: Record<string, PlanetPosition>;
  retrogrades: RetrogradeInfo[];
  aspectConfigurations: {
    cazimi: string[];
    combust: string[];
    grandTrines: string[][];
    tSquares: string[][];
    stelliums: string[][];
  };
  mysticReadingTr: {
    greeting: string;
    sunReading: string;
    moonReading: string;
    ascReading: string;
    loveWhisper: string;
    careerWhisper: string;
    soulLesson: string;
    protectiveNote: string;
  };
}
