const EARTH_RADIUS_KM = 6371;
const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function toDeg(rad) {
  return (rad * 180) / Math.PI;
}

/**
 * Simple geohash encoder (matches DynamoDB partition key strategy for AWS v0.1).
 */
function encodeGeohash(lat, lng, precision = 5) {
  let idx = 0;
  let bit = 0;
  let evenBit = true;
  let hash = '';
  let latMin = -90, latMax = 90;
  let lngMin = -180, lngMax = 180;

  while (hash.length < precision) {
    if (evenBit) {
      const lngMid = (lngMin + lngMax) / 2;
      if (lng >= lngMid) {
        idx = idx * 2 + 1;
        lngMin = lngMid;
      } else {
        idx = idx * 2;
        lngMax = lngMid;
      }
    } else {
      const latMid = (latMin + latMax) / 2;
      if (lat >= latMid) {
        idx = idx * 2 + 1;
        latMin = latMid;
      } else {
        idx = idx * 2;
        latMax = latMid;
      }
    }
    evenBit = !evenBit;
    if (++bit === 5) {
      hash += BASE32.charAt(idx);
      bit = 0;
      idx = 0;
    }
  }
  return hash;
}

/**
 * Haversine distance in meters.
 */
function haversineMeters(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 1000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Project a point forward along a bearing by distanceKm.
 */
function destinationPoint(lat, lng, bearingDeg, distanceKm) {
  const δ = distanceKm / EARTH_RADIUS_KM;
  const θ = toRad(bearingDeg);
  const φ1 = toRad(lat);
  const λ1 = toRad(lng);

  const sinφ2 = Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ);
  const φ2 = Math.asin(Math.max(-1, Math.min(1, sinφ2)));
  const y = Math.sin(θ) * Math.sin(δ) * Math.cos(φ1);
  const x = Math.cos(δ) - Math.sin(φ1) * sinφ2;
  const λ2 = λ1 + Math.atan2(y, x);

  return {
    lat: Number(toDeg(φ2).toFixed(6)),
    lng: Number(toDeg(λ2).toFixed(6)),
  };
}

/**
 * Compute the 30-minute predictive map cache corridor.
 * If driver moves at speedKmh along headingDeg, the center expected in 30 minutes
 * is distance = speedKmh * 0.5 km ahead.
 */
function computeProjectedCacheCenter(lat, lng, speedKmh, headingDeg, horizonMinutes = 30) {
  const safeSpeed = Math.max(0, Number(speedKmh) || 0);
  const safeHeading = ((Number(headingDeg) || 0) % 360 + 360) % 360;
  const travelDistanceKm = safeSpeed * (horizonMinutes / 60);
  // Center is where the vehicle is expected to be in 30 min; fallback radius covers stationary drivers too
  const center =
    travelDistanceKm > 0.05
      ? destinationPoint(lat, lng, safeHeading, travelDistanceKm)
      : { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
  const radiusKm = Number(Math.max(8, Math.min(45, travelDistanceKm * 0.6 + 8)).toFixed(1));
  const geohash = encodeGeohash(center.lat, center.lng, 5);

  return {
    origin: { lat, lng },
    center,
    speedKmh: safeSpeed,
    headingDeg: safeHeading,
    horizonMinutes,
    projectedDistanceKm: Number(travelDistanceKm.toFixed(1)),
    radiusKm,
    geohash,
    cachedAt: new Date().toISOString(),
    nextRefreshAt: new Date(Date.now() + horizonMinutes * 60 * 1000).toISOString(),
    estimatedTileCount: Math.round(radiusKm * 3.4),
    estimatedSizeMb: Number((radiusKm * 0.42).toFixed(1)),
  };
}

module.exports = {
  encodeGeohash,
  haversineMeters,
  destinationPoint,
  computeProjectedCacheCenter,
};
