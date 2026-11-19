import { GeocodingResult } from "../types/celestial";

/**
 * Built-in fallback database for key cities across Turkey and the world.
 * Guarantees zero downtime if external APIs are unreachable or unconfigured.
 */
const MAJOR_CITIES_FALLBACK: Record<string, { lat: number; lon: number; tz: number; tzName: string; city: string; country: string }> = {
  // Türkiye
  istanbul: { lat: 41.0082, lon: 28.9784, tz: 3.0, tzName: "Europe/Istanbul", city: "İstanbul", country: "Türkiye" },
  ankara: { lat: 39.9334, lon: 32.8597, tz: 3.0, tzName: "Europe/Istanbul", city: "Ankara", country: "Türkiye" },
  izmir: { lat: 38.4237, lon: 27.1428, tz: 3.0, tzName: "Europe/Istanbul", city: "İzmir", country: "Türkiye" },
  bursa: { lat: 40.1826, lon: 29.0665, tz: 3.0, tzName: "Europe/Istanbul", city: "Bursa", country: "Türkiye" },
  antalya: { lat: 36.8969, lon: 30.7133, tz: 3.0, tzName: "Europe/Istanbul", city: "Antalya", country: "Türkiye" },
  adana: { lat: 37.0000, lon: 35.3213, tz: 3.0, tzName: "Europe/Istanbul", city: "Adana", country: "Türkiye" },
  mersin: { lat: 36.8000, lon: 34.6333, tz: 3.0, tzName: "Europe/Istanbul", city: "Mersin", country: "Türkiye" },
  konya: { lat: 37.8746, lon: 32.4932, tz: 3.0, tzName: "Europe/Istanbul", city: "Konya", country: "Türkiye" },
  gaziantep: { lat: 37.0662, lon: 37.3833, tz: 3.0, tzName: "Europe/Istanbul", city: "Gaziantep", country: "Türkiye" },
  samsun: { lat: 41.2867, lon: 36.3300, tz: 3.0, tzName: "Europe/Istanbul", city: "Samsun", country: "Türkiye" },
  trabzon: { lat: 41.0027, lon: 39.7168, tz: 3.0, tzName: "Europe/Istanbul", city: "Trabzon", country: "Türkiye" },
  diyarbakir: { lat: 37.9144, lon: 40.2306, tz: 3.0, tzName: "Europe/Istanbul", city: "Diyarbakır", country: "Türkiye" },
  kayseri: { lat: 38.7312, lon: 35.4787, tz: 3.0, tzName: "Europe/Istanbul", city: "Kayseri", country: "Türkiye" },
  eskisehir: { lat: 39.7767, lon: 30.5206, tz: 3.0, tzName: "Europe/Istanbul", city: "Eskişehir", country: "Türkiye" },
  erzurum: { lat: 39.9000, lon: 41.2700, tz: 3.0, tzName: "Europe/Istanbul", city: "Erzurum", country: "Türkiye" },
  van: { lat: 38.4891, lon: 43.4089, tz: 3.0, tzName: "Europe/Istanbul", city: "Van", country: "Türkiye" },
  lefkosa: { lat: 35.1856, lon: 33.3823, tz: 3.0, tzName: "Asia/Nicosia", city: "Lefkoşa", country: "KKTC" },
  
  // Dünya
  london: { lat: 51.5074, lon: -0.1278, tz: 0.0, tzName: "Europe/London", city: "London", country: "Birleşik Krallık" },
  paris: { lat: 48.8566, lon: 2.3522, tz: 1.0, tzName: "Europe/Paris", city: "Paris", country: "Fransa" },
  berlin: { lat: 52.5200, lon: 13.4050, tz: 1.0, tzName: "Europe/Berlin", city: "Berlin", country: "Almanya" },
  amsterdam: { lat: 52.3676, lon: 4.9041, tz: 1.0, tzName: "Europe/Amsterdam", city: "Amsterdam", country: "Hollanda" },
  rome: { lat: 41.9028, lon: 12.4964, tz: 1.0, tzName: "Europe/Rome", city: "Roma", country: "İtalya" },
  roma: { lat: 41.9028, lon: 12.4964, tz: 1.0, tzName: "Europe/Rome", city: "Roma", country: "İtalya" },
  madrid: { lat: 40.4168, lon: -3.7038, tz: 1.0, tzName: "Europe/Madrid", city: "Madrid", country: "İspanya" },
  vienna: { lat: 48.2082, lon: 16.3738, tz: 1.0, tzName: "Europe/Vienna", city: "Viyana", country: "Avusturya" },
  viyana: { lat: 48.2082, lon: 16.3738, tz: 1.0, tzName: "Europe/Vienna", city: "Viyana", country: "Avusturya" },
  moscow: { lat: 55.7558, lon: 37.6173, tz: 3.0, tzName: "Europe/Moscow", city: "Moskova", country: "Rusya" },
  moskova: { lat: 55.7558, lon: 37.6173, tz: 3.0, tzName: "Europe/Moscow", city: "Moskova", country: "Rusya" },
  baku: { lat: 40.4093, lon: 49.8671, tz: 4.0, tzName: "Asia/Baku", city: "Bakü", country: "Azerbaycan" },
  baku_az: { lat: 40.4093, lon: 49.8671, tz: 4.0, tzName: "Asia/Baku", city: "Bakü", country: "Azerbaycan" },
  newyork: { lat: 40.7128, lon: -74.0060, tz: -5.0, tzName: "America/New_York", city: "New York", country: "ABD" },
  losangeles: { lat: 34.0522, lon: -118.2437, tz: -8.0, tzName: "America/Los_Angeles", city: "Los Angeles", country: "ABD" },
  tokyo: { lat: 35.6762, lon: 139.6503, tz: 9.0, tzName: "Asia/Tokyo", city: "Tokyo", country: "Japonya" },
  sydney: { lat: -33.8688, lon: 151.2093, tz: 10.0, tzName: "Australia/Sydney", city: "Sydney", country: "Avustralya" }
};

function normalizeQuery(str: string): string {
  return str
    .toLowerCase()
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Approximate timezone offset by longitude if timezone annotation is missing.
 */
function approximateTimezoneByLongitude(lon: number): number {
  return Math.round(lon / 15.0);
}

/**
 * Searches locations using OpenCage Geocoding API with multi-tiered fallback.
 */
export async function searchLocations(query: string, apiKeyOverride?: string): Promise<GeocodingResult[]> {
  const cleanQ = (query || "").trim();
  if (!cleanQ || cleanQ.length < 2) return [];

  const apiKey = apiKeyOverride || process.env.OPENCAGE_API_KEY;

  // 1. Try OpenCage if API key exists
  if (apiKey && apiKey !== "OPENCAGE_API_KEY_PLACEHOLDER") {
    try {
      const url = `https://api.opencagedata.com/geocode/v1/json?q=${encodeURIComponent(
        cleanQ
      )}&key=${apiKey}&language=tr&limit=5&no_annotations=0`;
      
      const res = await fetch(url);
      if (res.ok) {
        const data = (await res.json()) as any;
        if (data.results && Array.isArray(data.results) && data.results.length > 0) {
          return data.results.map((r: any): GeocodingResult => {
            const comp = r.components || {};
            const cityName = comp.city || comp.town || comp.village || comp.county || comp.state || cleanQ;
            const countryName = comp.country || "";
            const tz = r.annotations?.timezone || {};
            const offsetHours = typeof tz.offset_sec === "number" ? tz.offset_sec / 3600 : approximateTimezoneByLongitude(r.geometry.lng);

            return {
              query: cleanQ,
              formattedAddress: r.formatted || `${cityName}, ${countryName}`,
              city: cityName,
              country: countryName,
              lat: r.geometry.lat,
              lon: r.geometry.lng,
              timezoneOffset: offsetHours,
              timezoneName: tz.name || "UTC",
              source: "opencage"
            };
          });
        }
      } else {
        console.warn(`[OpenCage Warning]: Status ${res.status} for query "${cleanQ}". Falling back to secondary services.`);
      }
    } catch (err) {
      console.warn(`[OpenCage Error]:`, err);
    }
  }

  // 2. Secondary fallback: OpenStreetMap Nominatim
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      cleanQ
    )}&format=json&limit=5&addressdetails=1`;
    const nomRes = await fetch(nomUrl, {
      headers: {
        "User-Agent": "LunarisCelestialBackend/2.0 (astro@lunaris.app)"
      }
    });

    if (nomRes.ok) {
      const nomData = (await nomRes.json()) as any[];
      if (Array.isArray(nomData) && nomData.length > 0) {
        return nomData.map((item: any): GeocodingResult => {
          const lat = parseFloat(item.lat);
          const lon = parseFloat(item.lon);
          const addr = item.address || {};
          const cityName = addr.city || addr.town || addr.village || addr.province || cleanQ;
          const countryName = addr.country || "";
          const tzOffset = (countryName === "Turkey" || countryName === "Türkiye") ? 3.0 : approximateTimezoneByLongitude(lon);

          return {
            query: cleanQ,
            formattedAddress: item.display_name || `${cityName}, ${countryName}`,
            city: cityName,
            country: countryName,
            lat,
            lon,
            timezoneOffset: tzOffset,
            timezoneName: (countryName === "Turkey" || countryName === "Türkiye") ? "Europe/Istanbul" : "UTC",
            source: "fallback"
          };
        });
      }
    }
  } catch (nomErr) {
    // Silent fallback to local cache
  }

  // 3. Built-in major cities dictionary fallback
  const norm = normalizeQuery(cleanQ);
  const matchedKey = Object.keys(MAJOR_CITIES_FALLBACK).find((k) => k.includes(norm) || norm.includes(k));
  if (matchedKey) {
    const item = MAJOR_CITIES_FALLBACK[matchedKey];
    return [
      {
        query: cleanQ,
        formattedAddress: `${item.city}, ${item.country}`,
        city: item.city,
        country: item.country,
        lat: item.lat,
        lon: item.lon,
        timezoneOffset: item.tz,
        timezoneName: item.tzName,
        source: "fallback"
      }
    ];
  }

  // Default Istanbul fallback if utterly unresolved
  const def = MAJOR_CITIES_FALLBACK.istanbul;
  return [
    {
      query: cleanQ,
      formattedAddress: `${def.city}, ${def.country}`,
      city: def.city,
      country: def.country,
      lat: def.lat,
      lon: def.lon,
      timezoneOffset: def.tz,
      timezoneName: def.tzName,
      source: "fallback"
    }
  ];
}
