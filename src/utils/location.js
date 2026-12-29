import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

/**
 * Ask for location permission (native Android dialog via Capacitor when installed,
 * or browser geolocation permission prompt on web/desktop) and return current GPS coords.
 */
export async function requestCurrentLocation() {
  if (Capacitor.isNativePlatform()) {
    const status = await Geolocation.requestPermissions({
      permissions: ['location'],
    });
    const granted =
      status.location === 'granted' || status.coarseLocation === 'granted';
    if (!granted) {
      const err = new Error('Location permission denied');
      err.code = 1;
      throw err;
    }

    const pos = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    });

    return {
      lat: Number(pos.coords.latitude.toFixed(6)),
      lng: Number(pos.coords.longitude.toFixed(6)),
      accuracy: Math.round(pos.coords.accuracy || 15),
      updatedAt: new Date().toISOString(),
      source: 'gps',
    };
  }

  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      const err = new Error('Geolocation not supported');
      err.code = 0;
      reject(err);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy || 15),
          updatedAt: new Date().toISOString(),
          source: 'gps',
        });
      },
      (err) => reject(err),
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  });
}
