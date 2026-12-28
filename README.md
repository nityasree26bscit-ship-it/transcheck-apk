# Transcheck — Android APK Build (Capacitor + GitHub Actions)

This repository wraps the final **Transcheck** web app (`www/`) with **Capacitor** and builds a downloadable Android debug `.apk` using **GitHub Actions** — no local Android Studio installation required.

## How to Get the APK
1. Push this repository to GitHub (on the `main` branch).
2. Open the **Actions** tab in your GitHub repository.
3. Click the latest **Build Android APK** workflow run (or click **Run workflow**).
4. When it completes, scroll to **Artifacts** and download **`transcheck-debug-apk`**.
5. Unzip it to get `app-debug.apk` and install it on your Android device.

## Project Layout
- `www/` — Final Transcheck HTML/CSS/JS web app (from Prompt 25)
- `capacitor.config.json` — Capacitor app configuration (`com.transcheck.app`)
- `.github/workflows/build-apk.yml` — Automated Android APK build workflow
