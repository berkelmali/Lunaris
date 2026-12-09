import { onRequest, onCall, HttpsError } from "firebase-functions/v2/https";
import { getDailyCelestialStateWithCache } from "../services/celestialCacheService";
import { calculateNatalChartBackend } from "../services/astrologyService";
import { searchLocations } from "../services/geocodingService";
import { NatalChartCalculationParams } from "../types/celestial";

/**
 * 1. fetchDailyTransits (HTTP REST Endpoint)
 * Secure, rate-limited and Firestore-cached daily celestial state.
 */
export const fetchDailyTransitsHttp = onRequest(
  { cors: true, memory: "256MiB", timeoutSeconds: 30 },
  async (req, res) => {
    try {
      if (req.method !== "GET" && req.method !== "POST") {
        res.status(405).json({ error: "Method Not Allowed" });
        return;
      }
      const forceRefresh = req.query.refresh === "true";
      const data = await getDailyCelestialStateWithCache(forceRefresh);
      res.setHeader("Cache-Control", "public, max-age=3600"); // 1 hour edge cache
      res.status(200).json({ success: true, data });
    } catch (err: any) {
      console.error("[fetchDailyTransitsHttp Error]:", err);
      res.status(500).json({ success: false, error: err.message || "Failed to fetch celestial transits" });
    }
  }
);

/**
 * fetchDailyTransits (Callable Function)
 * For seamless invocation via Firebase Functions SDK.
 */
export const fetchDailyTransits = onCall(
  { cors: true, memory: "256MiB", timeoutSeconds: 30 },
  async (request) => {
    try {
      const forceRefresh = Boolean(request.data?.refresh);
      const data = await getDailyCelestialStateWithCache(forceRefresh);
      return { success: true, data };
    } catch (err: any) {
      console.error("[fetchDailyTransits Callable Error]:", err);
      throw new HttpsError("internal", err.message || "Failed to fetch celestial transits");
    }
  }
);

/**
 * 2. calculateNatalChart (HTTP REST Endpoint)
 * Accurately geocodes birth city and computes Placidus/Porphyry natal chart and readings.
 */
export const calculateNatalChartHttp = onRequest(
  { cors: true, memory: "512MiB", timeoutSeconds: 60 },
  async (req, res) => {
    try {
      if (req.method !== "POST" && req.method !== "GET") {
        res.status(405).json({ error: "Method Not Allowed" });
        return;
      }

      const body = req.method === "POST" ? req.body : req.query;
      const params: NatalChartCalculationParams = {
        birthDate: body.birthDate,
        birthHour: body.birthHour,
        birthCityQuery: body.birthCityQuery || body.city,
        lat: body.lat ? parseFloat(body.lat) : undefined,
        lon: body.lon ? parseFloat(body.lon) : undefined,
        timezoneOffset: body.timezoneOffset ? parseFloat(body.timezoneOffset) : undefined,
        lang: body.lang || "tr"
      };

      if (!params.birthDate) {
        res.status(400).json({ success: false, error: "birthDate is required (YYYY-MM-DD)" });
        return;
      }

      const result = await calculateNatalChartBackend(params);
      res.status(200).json({ success: true, data: result });
    } catch (err: any) {
      console.error("[calculateNatalChartHttp Error]:", err);
      res.status(500).json({ success: false, error: err.message || "Failed to calculate natal chart" });
    }
  }
);

/**
 * calculateNatalChart (Callable Function)
 */
export const calculateNatalChart = onCall(
  { cors: true, memory: "512MiB", timeoutSeconds: 60 },
  async (request) => {
    try {
      const data = request.data || {};
      if (!data.birthDate) {
        throw new HttpsError("invalid-argument", "birthDate is required (YYYY-MM-DD)");
      }

      const params: NatalChartCalculationParams = {
        birthDate: data.birthDate,
        birthHour: data.birthHour,
        birthCityQuery: data.birthCityQuery || data.city,
        lat: data.lat !== undefined ? parseFloat(data.lat) : undefined,
        lon: data.lon !== undefined ? parseFloat(data.lon) : undefined,
        timezoneOffset: data.timezoneOffset !== undefined ? parseFloat(data.timezoneOffset) : undefined,
        lang: data.lang || "tr"
      };

      const result = await calculateNatalChartBackend(params);
      return { success: true, data: result };
    } catch (err: any) {
      console.error("[calculateNatalChart Callable Error]:", err);
      if (err instanceof HttpsError) throw err;
      throw new HttpsError("internal", err.message || "Failed to calculate natal chart");
    }
  }
);

/**
 * 3. geocodeLocation (HTTP REST Endpoint)
 * Secure city search without exposing API keys.
 */
export const geocodeLocationHttp = onRequest(
  { cors: true, memory: "256MiB", timeoutSeconds: 20 },
  async (req, res) => {
    try {
      const query = (req.query.q as string) || (req.body?.q as string) || "";
      if (!query || query.length < 2) {
        res.status(400).json({ success: false, error: "Query parameter 'q' of at least 2 chars is required" });
        return;
      }

      const results = await searchLocations(query);
      res.setHeader("Cache-Control", "public, max-age=86400"); // 24 hours
      res.status(200).json({ success: true, data: results });
    } catch (err: any) {
      console.error("[geocodeLocationHttp Error]:", err);
      res.status(500).json({ success: false, error: err.message || "Geocoding failed" });
    }
  }
);

/**
 * geocodeLocation (Callable Function)
 */
export const geocodeLocation = onCall(
  { cors: true, memory: "256MiB", timeoutSeconds: 20 },
  async (request) => {
    try {
      const query = request.data?.query || request.data?.q || "";
      if (!query || query.length < 2) {
        throw new HttpsError("invalid-argument", "query of at least 2 chars is required");
      }

      const results = await searchLocations(query);
      return { success: true, data: results };
    } catch (err: any) {
      console.error("[geocodeLocation Callable Error]:", err);
      if (err instanceof HttpsError) throw err;
      throw new HttpsError("internal", err.message || "Geocoding failed");
    }
  }
);
