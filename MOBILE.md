# PickleMatch — Mobile Setup Guide

Quick guide for setting up, running, and working on the Android mobile app (`mobile/`).

Because the app uses native Google Maps (`react-native-maps`), it won't work in standard Expo Go. You need the **Android Development Build APK** installed on your phone. Once that APK is installed, any JS/UI edits reload over Metro — you only need to rebuild the APK if you install a new native package or edit `app.json` / `app.config.js`.

---

## Prerequisites

- Backend already set up and running (see `SETUP.md`)
- **Node.js 18+**
- **Android phone** with **Developer Options** and **USB Debugging** enabled (or an Android emulator)
- **ADB** (optional, but much easier than dealing with Windows Firewall over Wi-Fi)

---

## Tech Stack

| Layer | Libraries |
| :--- | :--- |
| Framework | Expo `~58.1.0`, React `19.3.0`, React Native `0.88.1`, `expo-dev-client` |
| Navigation | `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs` |
| Maps | `react-native-maps` (`PROVIDER_GOOGLE`, hybrid satellite default) |
| Styling & Fonts | `@expo/vector-icons` (Ionicons), `@expo-google-fonts/plus-jakarta-sans`, `expo-font` |
| Backend & Realtime | `axios`, `expo-secure-store`, `@supabase/supabase-js` |
| Media & Dates | `expo-image-picker`, `date-fns` |

---

## Project Structure

```text
mobile/
├── app.json                     # Expo app config (keep team EAS projectId intact)
├── app.config.js                # Injects location permissions & Google Maps key from .env
├── eas.json                     # EAS build profiles (development / preview / production)
├── package.json
├── assets/
│   ├── logo.png                 # Full PickleMatch logo (used on splash & auth screens)
│   ├── logo-mark.png            # Transparent paddles icon (used on top headers)
│   └── ...                      # Court illustrations & app icons
└── src/
    ├── api.js                   # Axios client, SecureStore JWT, XHR image upload helpers
    ├── supabase.js              # Supabase client for realtime subscriptions
    ├── theme/
    │   └── finovaTheme.js       # Shared colors, Plus Jakarta Sans font tokens, shadows
    ├── context/
    │   └── AuthContext.js       # Auth state, login, register, verify, profile/avatar updates
    ├── hooks/
    │   └── useRealtime.js       # Live Postgres listeners (sessions, courts, reviews, etc.)
    ├── navigation/
    │   └── AppNavigator.js      # Font loading, auth/onboarding stack, floating pill tab bar
    ├── data/
    │   └── philippineCities.js  # Region & city list for onboarding/profile pickers
    ├── utils/
    │   └── format.js            # Date & time formatting helpers
    ├── components/
    │   ├── AmbientHeader.js     # Botanical-green gradient top wash & header wrapper
    │   ├── AuthUI.js            # Shared auth layout, inputs, and buttons
    │   ├── BrandLogo.js         # Header brand mark + wordmark
    │   ├── CourtPreviewImage.js # Google Street View preview with graceful fallback
    │   └── SessionCard.js       # Session card with capacity progress bar
    └── screens/
        ├── LoadingScreen.js
        ├── HomeScreen.js
        ├── LoginScreen.js
        ├── RegisterScreen.js
        ├── VerifyScreen.js
        ├── OnboardingScreen.js
        ├── DashboardScreen.js
        ├── BrowseSessionsScreen.js
        ├── CreateSessionScreen.js
        ├── VenuesScreen.js
        ├── SessionDetailsScreen.js
        ├── ProfileScreen.js
        └── PlayerProfileScreen.js
```

---

## 1. Install dependencies

From the repo root:

```powershell
cd mobile
npm install
```

> **PowerShell tip:** Whenever you install a scoped package (anything starting with `@`), wrap it in quotes so PowerShell doesn't treat `@` as an operator — e.g. `npm install "@expo-google-fonts/plus-jakarta-sans"`.

---

## 2. Create `mobile/.env`

Ask a teammate for the Google Maps and Supabase keys, then create `mobile/.env`:

```env
EXPO_PUBLIC_API_URL=http://localhost:5000
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_android_key
EXPO_PUBLIC_GOOGLE_STREETVIEW_API_KEY=your_streetview_key
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

| Variable | Required | Notes |
| :--- | :--- | :--- |
| `EXPO_PUBLIC_API_URL` | Yes | **No trailing `/api`** — `src/api.js` adds it automatically. Match your local `backend/.env` port (`5000` or `3000`). Use `http://localhost:5000` with USB `adb reverse`, or your laptop's IPv4 (check `ipconfig`) over Wi-Fi. |
| `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` | Yes | Needs **Maps SDK for Android** enabled. |
| `EXPO_PUBLIC_GOOGLE_STREETVIEW_API_KEY` | Optional | Needs **Street View Static API** on an HTTP-compatible key. Falls back to `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` if left out. |
| `EXPO_PUBLIC_SUPABASE_URL` | Yes | Used by `src/supabase.js` for live DB updates. |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Yes | Public anon key for Supabase realtime. |

> Never commit `mobile/.env` — this repo is public.

---

## 3. Install the Dev Build APK

Grab the latest development `.apk` from the team and install it on your Android phone.

You only need to trigger a new EAS cloud build if you add a native package or modify `app.json` / `app.config.js`:

```powershell
npm install -g eas-cli
eas login
eas env:set --name EXPO_PUBLIC_GOOGLE_MAPS_API_KEY --value "your_key" --environment development
eas build --profile development --platform android
```

> If you ever run `eas init` on a personal Expo account to test a build, run `git checkout -- mobile/app.json` before committing so you don't overwrite the team's EAS project ID.

---

## 4. Daily startup

**Terminal 1 — Backend:**

```powershell
cd backend
npm run dev
```

**Terminal 2 — Metro (mobile):**

```powershell
cd mobile
npx expo start --dev-client -c
```

**Terminal 3 — USB port forwarding (recommended on Windows):**

Plug your phone in via USB and run:

```powershell
adb reverse tcp:8081 tcp:8081
adb reverse tcp:5000 tcp:5000
```

*(Change `5000` if your backend runs on `3000`.)*

Open **PickleMatch** on your phone and tap `http://localhost:8081` in the dev launcher. If you're using Wi-Fi instead of USB, scan the QR code from Terminal 2 (make sure Windows Firewall allows inbound TCP on ports `8081` and `5000`).

Press `r` in Terminal 2 or shake your phone -> **Reload** whenever you want a manual refresh.

---

## Things to watch out for

- **Minimal `pickleball_courts` schema:** Court objects only have `id`, `name`, `address`, `latitude`, `longitude`, `status`, `created_at`, and `updated_at`. Don't reference old fields like `city`, `surface_type`, `indoor`, `lighting`, or `court_count`.
- **Custom fonts on Android:** When using `FONT` from `src/theme/finovaTheme.js`, don't also put `fontWeight` on the same style — Android ignores the custom font and falls back to Roboto. Pick the weight via `FONT.regular`, `FONT.medium`, `FONT.semibold`, or `FONT.bold`.
- **Image uploads on Android:** `src/api.js` uses `XMLHttpRequest` inside `apiUpload` because React Native's `fetch` + `FormData` is flaky on Android. Stick to the existing upload helpers (`uploadPaymentQr`, `uploadProof`, `updateAvatar`).
- **Before pushing:** Run `git status` and make sure `.env` isn't tracked and you didn't accidentally modify `mobile/app.json` or `backend/package-lock.json`.

---

## Troubleshooting

| Issue | What to check |
| :--- | :--- |
| Saved changes aren't showing up in the APK | Shake your phone to see if the Expo Dev Menu opens. If it does, restart Metro (`npx expo start --dev-client -c`), run `adb reverse tcp:8081 tcp:8081`, and reload. If shaking does nothing, you installed a standalone preview/production APK instead of a development build. |
| Map is blank or shows a gray grid | `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` wasn't set in EAS when the APK was built, or **Maps SDK for Android** isn't enabled on that Google Cloud key. |
| Street View preview says unavailable | Normal for indoor courts or newer venues Google hasn't captured yet — it falls back automatically. If *every* court shows the fallback, enable **Street View Static API** on an HTTP-compatible key and put it in `EXPO_PUBLIC_GOOGLE_STREETVIEW_API_KEY`. |
| Network / API errors on phone | Check that the backend is running, the port in `EXPO_PUBLIC_API_URL` matches it, and there's no `/api` at the end of the URL. If Wi-Fi fails, plug in USB and use `adb reverse`. |
| PowerShell error on `npm install @...` | Put double quotes around the package name so PowerShell doesn't treat `@` as a splatting operator. |