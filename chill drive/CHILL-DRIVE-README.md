# Chill Drive

A backend-free HTML5 Canvas driving game. Game logic and UI are in `index.html`; artwork, the web app manifest and the offline service worker are local files.

## Run locally

From this folder, run `python3 -m http.server 8000`, then open `http://localhost:8000/`. The game can also be opened as a local HTML file; service-worker installation and PWA install prompts require localhost or an HTTPS origin.

## Install / package for Android

Host the folder on HTTPS, open it in Chrome on Android, and use **Install app** / **Add to Home screen**. `manifest.json` requests standalone display and any orientation. `sw.js` precaches the page and local art for offline play after the first successful load. The same static folder can be placed in a Capacitor `www` directory or served by a Trusted Web Activity; no server-side API is used.

## Controls

When a fork arrives, tap the left/right half of the screen, swipe horizontally, or use the on-screen path buttons. If you do nothing, the car calmly takes a random branch. After about four seconds without interaction, the clock fades in; touch the screen to return to the drive. Sound is optional and can be toggled at the top-right.
