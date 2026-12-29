export const STORAGE_KEY = 'pac_v1_state';

export const DEFAULT_LOCATION = {
  lat: 12.9716,
  lng: 77.5946,
  accuracy: 25,
  updatedAt: new Date().toISOString(),
  source: 'demo',
};

export function createInitialState() {
  return {
    loggedInPhone: null,
    view: 'parent', // 'parent' | 'child'
    parentPhone: '',
    childPhone: '',
    childLocation: DEFAULT_LOCATION,
    border: null, // Optional: null by default. When set: { center: { lat, lng }, radiusMeters }
    soundEnabled: false,
    activeAlert: null, // null | { id, message, distanceMeters, radiusMeters, createdAt }
    events: [], // Unified list of messages and alerts, newest first
  };
}

export function loadState() {
  const fallback = createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;

    const border =
      parsed.border &&
      parsed.border.center &&
      typeof parsed.border.center.lat === 'number' &&
      typeof parsed.border.center.lng === 'number' &&
      typeof parsed.border.radiusMeters === 'number' &&
      parsed.border.radiusMeters > 0
        ? {
            center: {
              lat: parsed.border.center.lat,
              lng: parsed.border.center.lng,
            },
            radiusMeters: parsed.border.radiusMeters,
          }
        : null;

    const childLocation =
      parsed.childLocation &&
      typeof parsed.childLocation.lat === 'number' &&
      typeof parsed.childLocation.lng === 'number'
        ? parsed.childLocation
        : DEFAULT_LOCATION;

    return {
      loggedInPhone:
        typeof parsed.loggedInPhone === 'string' && parsed.loggedInPhone.trim()
          ? parsed.loggedInPhone
          : null,
      view: parsed.view === 'child' ? 'child' : 'parent',
      parentPhone: typeof parsed.parentPhone === 'string' ? parsed.parentPhone : '',
      childPhone: typeof parsed.childPhone === 'string' ? parsed.childPhone : '',
      childLocation,
      border,
      soundEnabled: Boolean(parsed.soundEnabled),
      // Only restore an active alert if a border is currently set.
      activeAlert: border && parsed.activeAlert ? parsed.activeAlert : null,
      events: Array.isArray(parsed.events) ? parsed.events : [],
    };
  } catch {
    return fallback;
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or privacy-mode write errors.
  }
}
