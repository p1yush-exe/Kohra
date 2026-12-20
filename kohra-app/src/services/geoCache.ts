import AsyncStorage from '@react-native-async-storage/async-storage';
import { CorridorCache } from '../types';
import { CACHE_INTERVAL_MINUTES } from './config';

const CACHE_KEY = 'kohra:corridor-map-cache:v1';
const EARTH_RADIUS_KM = 6371;

const toRad = (d: number) => (d * Math.PI) / 180;
const toDeg = (r: number) => (r * 180) / Math.PI;

export function destinationPoint(lat: number, lng: number, bearingDeg: number, distanceKm: number) {
  const delta = distanceKm / EARTH_RADIUS_KM;
  const theta = toRad(bearingDeg);
  const phi1 = toRad(lat);
  const lam1 = toRad(lng);

  const sinPhi2 = Math.sin(phi1) * Math.cos(delta) + Math.cos(phi1) * Math.sin(delta) * Math.cos(theta);
  const phi2 = Math.asin(Math.max(-1, Math.min(1, sinPhi2)));
  const y = Math.sin(theta) * Math.sin(delta) * Math.cos(phi1);
  const x = Math.cos(delta) - Math.sin(phi1) * sinPhi2;
  const lam2 = lam1 + Math.atan2(y, x);

  return {
    lat: Number(toDeg(phi2).toFixed(6)),
    lng: Number(toDeg(lam2).toFixed(6)),
  };
}

/**
 * Predicts where the vehicle will be in 30 minutes based on current GPS, speed, and heading,
 * and builds the local offline map cache metadata centered on that projected point.
 */
export function buildLocalCorridorCache(
  lat: number,
  lng: number,
  speedKmh: number,
  headingDeg: number,
  horizonMinutes = CACHE_INTERVAL_MINUTES
): CorridorCache {
  const safeSpeed = Math.max(0, speedKmh || 0);
  const safeHeading = ((headingDeg || 0) % 360 + 360) % 360;
  const travelDistanceKm = safeSpeed * (horizonMinutes / 60);
  const center =
    travelDistanceKm > 0.05
      ? destinationPoint(lat, lng, safeHeading, travelDistanceKm)
      : { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
  const radiusKm = Number(Math.max(8, Math.min(45, travelDistanceKm * 0.6 + 8)).toFixed(1));

  return {
    origin: { lat, lng },
    center,
    speedKmh: safeSpeed,
    headingDeg: safeHeading,
    horizonMinutes,
    projectedDistanceKm: Number(travelDistanceKm.toFixed(1)),
    radiusKm,
    geohash: `tt${Math.abs(Math.round(center.lat * 10)).toString(36)}`,
    cachedAt: new Date().toISOString(),
    nextRefreshAt: new Date(Date.now() + horizonMinutes * 60 * 1000).toISOString(),
    estimatedTileCount: Math.round(radiusKm * 3.4),
    estimatedSizeMb: Number((radiusKm * 0.42).toFixed(1)),
  };
}

export async function saveCorridorCache(cache: CorridorCache): Promise<void> {
  try {
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Non-fatal in private browsing
  }
}

export async function loadCorridorCache(): Promise<CorridorCache | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as CorridorCache) : null;
  } catch {
    return null;
  }
}

export function formatMinutesUntil(iso: string): string {
  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs <= 0) return 'due now';
  const mins = Math.ceil(diffMs / 60000);
  return `${mins} min`;
}
