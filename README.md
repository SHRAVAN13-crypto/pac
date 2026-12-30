# Pac  ( demo )

A mobile-first Vite + React demo app where a parent can view a child's location on an OpenStreetMap map, receive messages, call using saved phone numbers, and optionally set a circular safe border with crossing alerts.

## Screenshots
| Login | Parent View (Border Set) | Border Crossing Alert | Child View |
| --- | --- | --- | --- |
| ![Login Screen](docs/screenshot-1-login.png) | ![Parent View](docs/screenshot-2-parent-border.png) | ![Crossing Alert](docs/screenshot-3-alert.png) | ![Child View](docs/screenshot-4-child.png) |

## Download Windows `.exe`, Android `.aab` & `.apk`
You can download ready-built packages directly from GitHub:
- **Latest Release:** https://github.com/SHRAVAN13-crypto/pac/releases/latest
  - **Windows:** `Pac-1.0.6.exe` — double-click to run (no installer needed)
  - **Android APK (install directly on phone):** `Pac-1.0.6.apk`
  - **Android AAB (Play Store bundle):** `Pac-1.0.6-unsigned.aab` *(or signed `Pac-1.0.6.aab` when signing secrets are added)*
- Workflow: `.github/workflows/release.yml` — builds **Android `.aab` & `.apk`** (`ubuntu-latest`) and **Windows `.exe`** (`windows-latest`), then publishes all three together to GitHub Releases.

To sign the `.aab` automatically for **Google Play Store**, add these Repository Secrets in GitHub (**Settings → Secrets and variables → Actions**):
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

## Features (v1 — One-Phone)
- India (`+91`) 10-digit mobile number login (blocks 9-digit/incomplete numbers, starts with 6–9; **no OTP or password** needed, stays logged in via `localStorage`)
- **Search Location** button on the map (and **Share Location** in Child view) prompts for **Allow location** permission (native Android dialog + browser) and centers on your current GPS location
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
