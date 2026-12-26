# Build & Download the AI Tycoon Android APK

This repository is pre-configured with **Capacitor** and **GitHub Actions** so you can get an installable Android APK directly from GitHub without setting up Android Studio locally.

## Option 1: Automatic Cloud Build on GitHub (Easiest)

1. Push this repository to GitHub on the `main` (or `master`) branch.
2. Open your repository on GitHub and click the **Actions** tab.
3. Click the latest **Build Android APK** workflow run (or click **Run workflow** to trigger it manually).
4. Wait ~4–6 minutes for the build to finish.
5. Scroll down to **Artifacts** and download **`ai-tycoon-debug-apk`** (ready to install directly on Android devices — no keystore signing required).
6. Unzip the downloaded file to get `ai-tycoon-debug.apk`, transfer it to your phone, and tap it to install (enable *Install unknown apps* if prompted).

### Creating a Shareable Download Link (GitHub Releases)

Push a version tag to automatically attach the APKs to a public GitHub Release:

```bash
git tag v1.0.0
git push origin v1.0.0
```

Your release APKs will appear under **Releases** with direct download links.

## Option 2: Build Locally with Android Studio

Requirements: Node.js 20+, Java 21 (Temurin), and Android Studio (with Android SDK installed).

```bash
npm install
npm run cap:add     # Run once to generate the android/ folder
npm run cap:sync    # Builds web assets and syncs into android/
npm run cap:open    # Opens android/ in Android Studio
```

In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

Alternatively, from the command line:

```bash
cd android
./gradlew assembleDebug
```

The debug APK will be generated at `android/app/build/outputs/apk/debug/app-debug.apk`.

## Offline Web Deployment

The `netlify-deploy/` folder (and `public/ai-tycoon-netlify.zip`) contains the standalone offline-ready web build for Netlify or any static host.
