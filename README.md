# Al Furqan Racing Practice

A mobile-friendly daily track attendance and practice logging app for Al Furqan runners and coaches.

## Features

- Google sign-in with verified-email access
- Coach-managed runner roster and Runner IDs
- Daily attendance board with live Firestore updates
- Practice logs for distance/laps, duration, practice time, session type, and notes
- Runner practice history and consecutive-day streaks
- Coach preview, roster management, and invite sharing
- Installable Progressive Web App (PWA)

## Run locally

**Requirements:** Node.js 20.19+ or 22.12+ (recommended for the Vite 8 toolchain).

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Create a production build:
   ```bash
   npm run build
   ```
4. Run TypeScript checks:
   ```bash
   npm run lint
   ```

## Firebase setup

The app currently reads its Firebase project and Firestore database settings from `firebase-applet-config.json`. Google Authentication and Firestore must be enabled in that Firebase project. The deployed Firestore security rules are in `firestore.rules`; review and deploy them in the matching Firebase project before using the app with real runner data.

The existing Firestore database identifier is intentionally preserved so the app continues to connect to its current racing records. Do not change that identifier unless you are also migrating the database and deploying matching rules.

## Coach access

The coach/admin email is configured in `src/types/racing.ts` and must match the admin email in `firestore.rules`. Keep both values aligned. Only use an email account you control, and keep the Firestore rules restrictive.

## Notes

- `metadata.json`, the browser title, and the PWA manifest identify this project as **Al Furqan Racing Practice**.
