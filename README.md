# Pac

A mobile-first Vite + React demo app where a parent can view a child's location on an OpenStreetMap map, receive messages, call using saved phone numbers, and optionally set a circular safe border with crossing alerts.

## Features (v1 — One-Phone Demo)
- Phone-number login (no OTP or password, stays logged in via `localStorage`)
- Switch between **Parent** and **Child** views
- Leaflet + OpenStreetMap map showing the child's location
- Child view always displays **"Your location is being shared"**
- Child messages saved and readable in the shared **Messages & Alerts** list
- **Call Child** / **Call Parent** buttons using the phone dialer (`tel:`)
- **Optional safe border** (off by default): set, change, or remove a circular border
- Crossing alerts (banner, Web Audio beep, saved alert history, and **Call Child** button) only when a border is set
- **Simulate Crossing Border** test button (disabled when no border is set)
- Safety Orange (`#FF7900`) and Amber (`#FFBF00`) theme

## Tech Stack
- Vite + React
- Leaflet + OpenStreetMap
- Web Audio API
- `localStorage` (no backend)

## Getting Started
```bash
npm install
npm run dev
```

To build for production:
```bash
npm run build
```
