const EARTH_RADIUS_METERS = 6371000;

/**
 * Compute great-circle distance between two lat/lng points in meters.
 */
export function distanceMeters(a, b) {
  if (!a || !b) return 0;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Return a coordinate placed outside the given circular border.
 * Picks a northeast bearing and places the point at 1.4x the radius (at least +45m).
 */
export function pointOutsideBorder(border) {
  const targetDistance = Math.max(
    border.radiusMeters * 1.4,
    border.radiusMeters + 45
  );
  const bearingRad = (42 * Math.PI) / 180; // northeast
  const dNorth = targetDistance * Math.cos(bearingRad);
  const dEast = targetDistance * Math.sin(bearingRad);

  const dLat = (dNorth / EARTH_RADIUS_METERS) * (180 / Math.PI);
  const cosLat = Math.cos((border.center.lat * Math.PI) / 180) || 1e-6;
  const dLng =
    (dEast / (EARTH_RADIUS_METERS * cosLat)) * (180 / Math.PI);

  return {
    lat: Number((border.center.lat + dLat).toFixed(6)),
    lng: Number((border.center.lng + dLng).toFixed(6)),
    accuracy: 8,
    updatedAt: new Date().toISOString(),
    source: 'simulated',
  };
}

export function formatDistance(meters) {
  if (!Number.isFinite(meters)) return '—';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export function extractIndiaDigits(raw) {
  if (!raw) return '';
  let digits = String(raw).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

export function isValidIndiaPhone(raw) {
  const digits = extractIndiaDigits(raw);
  return /^[6-9]\d{9}$/.test(digits);
}

export function formatIndiaPhone(raw) {
  const digits = extractIndiaDigits(raw);
  if (digits.length !== 10) return '';
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

export function sanitizePhone(phone) {
  const digits = extractIndiaDigits(phone);
  if (digits.length === 10) return `+91${digits}`;
  return String(phone || '').replace(/[^+\d]/g, '');
}
