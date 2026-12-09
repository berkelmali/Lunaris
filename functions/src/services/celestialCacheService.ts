import * as admin from "firebase-admin";
import { DailyCelestialState } from "../types/celestial";
import { getDailyCelestialTransits } from "./astrologyService";

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Retrieves daily celestial state with strict Firestore caching.
 * Protects API quotas and costs by serving all requests for the day from Firestore.
 */
export async function getDailyCelestialStateWithCache(forceRefresh = false): Promise<DailyCelestialState> {
  const dateKey = getTodayDateKey();
  const db = admin.firestore();

  // 1. Check Firestore cache if not forcing refresh
  if (!forceRefresh) {
    try {
      const docRef = db.collection("global_celestial_state").doc("current");
      const snap = await docRef.get();

      if (snap.exists) {
        const cached = snap.data() as DailyCelestialState;
        if (cached && cached.dateKey === dateKey) {
          return {
            ...cached,
            source: cached.source || "astronomy_engine"
          };
        }
      }

      // Check daily archive cache
      const archiveRef = db.collection("celestial_cache").doc(dateKey);
      const archiveSnap = await archiveRef.get();
      if (archiveSnap.exists) {
        const archiveData = archiveSnap.data() as DailyCelestialState;
        if (archiveData && archiveData.dateKey === dateKey) {
          // Re-populate current
          await docRef.set(archiveData, { merge: true }).catch(() => {});
          return archiveData;
        }
      }
    } catch (cacheReadError) {
      console.warn("[CelestialCache Read Warning]:", cacheReadError);
    }
  }

  // 2. Fetch or compute new state (API or Swiss Ephemeris / Astronomy Engine)
  const freshState = await getDailyCelestialTransits(new Date());

  // 3. Persist to Firestore cache
  try {
    const batch = db.batch();
    const currentRef = db.collection("global_celestial_state").doc("current");
    const archiveRef = db.collection("celestial_cache").doc(dateKey);

    batch.set(currentRef, freshState);
    batch.set(archiveRef, freshState);
    await batch.commit();
    console.log(`[CelestialCache]: Successfully cached state for date ${dateKey} in Firestore.`);
  } catch (cacheWriteError) {
    console.warn("[CelestialCache Write Warning]: Could not persist to Firestore:", cacheWriteError);
  }

  return freshState;
}
