# Pac

A mobile-first Vite + React demo app where a parent can view a child's location on an OpenStreetMap map, receive messages, call using saved phone numbers, and optionally set a circular safe border with crossing alerts.

## Screenshots
| Login | Parent View (Border Set) | Border Crossing Alert | Child View |
| --- | --- | --- | --- |
| ![Login Screen](docs/screenshot-1-login.png) | ![Parent View](docs/screenshot-2-parent-border.png) | ![Crossing Alert](docs/screenshot-3-alert.png) | ![Child View](docs/screenshot-4-child.png) |

## Download Windows `.exe`
You can download the standalone portable Windows executable directly from GitHub:
- **Latest Release:** https://github.com/SHRAVAN13-crypto/pac/releases/latest *(download `Pac-1.0.0.exe` and double-click to run — no installer needed)*
- Every `v*` tag push (or manual run under the **Actions** tab) builds and publishes a fresh `.exe` via GitHub Actions (`.github/workflows/build-exe.yml`).

## Features (v1 — One-Phone)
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
- Electron + electron-builder (Windows portable `.exe`)
- Leaflet + OpenStreetMap
- Web Audio API
- `localStorage` (no backend)

## Getting Started
```bash
npm install
npm run dev
```

Build web production bundle:
```bash
npm run build
```

Build standalone Windows `.exe` locally (outputs to `release/Pac-1.0.0.exe`):
```bash
npm run build:exe
```
