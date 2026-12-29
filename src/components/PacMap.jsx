import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

function createChildIcon(isOutside) {
  const tone = isOutside ? 'is-alert' : 'is-safe';
  return L.divIcon({
    className: 'pac-marker-wrapper',
    html: `
      <div class="pac-child-marker ${tone}">
        <span class="pac-child-pulse"></span>
        <span class="pac-child-dot"></span>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function createCenterIcon() {
  return L.divIcon({
    className: 'pac-marker-wrapper',
    html: `<div class="pac-border-center-dot"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

export default function PacMap({
  childLocation,
  border,
  draftBorder,
  isEditingBorder,
  isOutsideBorder,
  onPickBorderCenter,
  recenterTrigger = 0,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const childMarkerRef = useRef(null);
  const borderCircleRef = useRef(null);
  const borderCenterMarkerRef = useRef(null);
  const onPickRef = useRef(onPickBorderCenter);
  const editingRef = useRef(isEditingBorder);
  const lastViewKeyRef = useRef('');
  const lastRecenterRef = useRef(recenterTrigger);

  onPickRef.current = onPickBorderCenter;
  editingRef.current = isEditingBorder;

  // Initialize Leaflet map once.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [childLocation.lat, childLocation.lng],
      zoom: 15,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const marker = L.marker([childLocation.lat, childLocation.lng], {
      icon: createChildIcon(isOutsideBorder),
      zIndexOffset: 500,
    }).addTo(map);
    marker.bindTooltip('Child', {
      permanent: false,
      direction: 'top',
      offset: [0, -10],
    });

    map.on('click', (e) => {
      if (editingRef.current && onPickRef.current) {
        onPickRef.current({
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6)),
        });
      }
    });

    mapRef.current = map;
    childMarkerRef.current = marker;

    // Ensure tiles lay out cleanly after first paint.
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      childMarkerRef.current = null;
      borderCircleRef.current = null;
      borderCenterMarkerRef.current = null;
    };
  }, []);

  // Update child marker position and status color.
  useEffect(() => {
    const marker = childMarkerRef.current;
    if (!marker) return;
    marker.setLatLng([childLocation.lat, childLocation.lng]);
    marker.setIcon(createChildIcon(isOutsideBorder));
  }, [childLocation.lat, childLocation.lng, isOutsideBorder]);

  // Draw or remove the optional circular border & adjust viewport smoothly.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const activeCircle = isEditingBorder ? draftBorder : border;

    if (borderCircleRef.current) {
      borderCircleRef.current.remove();
      borderCircleRef.current = null;
    }
    if (borderCenterMarkerRef.current) {
      borderCenterMarkerRef.current.remove();
      borderCenterMarkerRef.current = null;
    }

    if (activeCircle) {
      const color = isEditingBorder
        ? '#E06900'
        : isOutsideBorder
        ? '#dc2626'
        : '#FF7900';

      borderCircleRef.current = L.circle(
        [activeCircle.center.lat, activeCircle.center.lng],
        {
          radius: activeCircle.radiusMeters,
          color,
          weight: isEditingBorder ? 2.5 : 2,
          dashArray: isEditingBorder ? '6 6' : null,
          fillColor: isOutsideBorder && !isEditingBorder ? '#dc2626' : '#FFBF00',
          fillOpacity: isOutsideBorder && !isEditingBorder ? 0.14 : 0.16,
        }
      ).addTo(map);

      if (isEditingBorder) {
        borderCenterMarkerRef.current = L.marker(
          [activeCircle.center.lat, activeCircle.center.lng],
          {
            icon: createCenterIcon(),
            interactive: false,
            zIndexOffset: 400,
          }
        ).addTo(map);
      }

      const key = isEditingBorder
        ? `edit-${activeCircle.center.lat.toFixed(4)}-${activeCircle.center.lng.toFixed(4)}-${activeCircle.radiusMeters}`
        : `border-${activeCircle.center.lat.toFixed(4)}-${activeCircle.center.lng.toFixed(4)}-${activeCircle.radiusMeters}-${childLocation.lat.toFixed(4)}-${childLocation.lng.toFixed(4)}`;

      if (key !== lastViewKeyRef.current) {
        lastViewKeyRef.current = key;
        const bounds = borderCircleRef.current.getBounds();
        bounds.extend([childLocation.lat, childLocation.lng]);
        map.fitBounds(bounds, {
          padding: [28, 28],
          maxZoom: 16,
          animate: true,
          duration: 0.35,
        });
      }
    } else {
      const key = `child-${childLocation.lat.toFixed(5)}-${childLocation.lng.toFixed(5)}`;
      if (key !== lastViewKeyRef.current) {
        lastViewKeyRef.current = key;
        map.setView([childLocation.lat, childLocation.lng], Math.max(map.getZoom(), 15), {
          animate: true,
          duration: 0.35,
        });
      }
    }
  }, [
    border,
    draftBorder,
    isEditingBorder,
    isOutsideBorder,
    childLocation.lat,
    childLocation.lng,
  ]);

  // Update cursor cue when tapping map to set border center.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.classList.toggle('is-picking-border', isEditingBorder);
  }, [isEditingBorder]);

  // Smoothly fly directly to the user's current location whenever Search Location is clicked.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || recenterTrigger === lastRecenterRef.current) return;
    lastRecenterRef.current = recenterTrigger;
    map.flyTo([childLocation.lat, childLocation.lng], 16, {
      animate: true,
      duration: 0.7,
    });
  }, [recenterTrigger, childLocation.lat, childLocation.lng]);

  return <div ref={containerRef} className="pac-map-canvas" />;
}
