# CropGuard AI

CropGuard AI is a research interface for precision-agriculture data workflows around center-pivot fields. It is built with React, TypeScript, Vite, Tailwind CSS, and i18next, with Arabic RTL and English LTR support.

## Current application capabilities

- Inspect pivot-relative sector layouts at 8- or 16-sector resolution.
- Review supplied RGB, thermal, and other modality metadata without implying hardware connectivity.
- Assemble draft acquisition records and field reports, persisted locally in browser IndexedDB.
- Import sensor-node captures with their supplied image files and telemetry stored locally alongside the capture, separate from dataset measurements.
- Export or import a single JSON backup containing local records and encoded capture images.
- Inspect supplied datasets, candidate outputs, annotations, reference diagnostics, evidence states, and session-based reports.
- Load an isolated synthetic showcase scenario. Its records and local visual illustrations are labeled synthetic; loading or exiting it does not add to or modify session acquisition records.
- Build a native Android debug APK through Capacitor.

## Scientific and operational limits

The application does not connect to physical sensors or machinery, capture field data, train a model, establish pest species, or validate scientific performance. Candidate detections in the showcase are synthetic examples, not field findings. Missing or unavailable inputs do not indicate pest absence. No pesticide recommendation, spraying authorization, or pivot, pump, or PLC control is provided. Reports describe application-session records and are not field-validation evidence.

Crop scope listed in the Reports section: _Triticum durum_, _Triticum aestivum_, and _Hordeum vulgare_. Listing a crop does not imply field testing or validation.

Local persistence is browser/device scoped and is not encrypted or synchronized to a server. Clearing browser site data can remove it; use the JSON backup controls to keep a copy.

## Run locally

```powershell
npm install
npm run dev
```

Quality checks:

```powershell
npm run test:run
npm run type-check
npm run lint
npm run build
```

## Android debug APK

The Android platform project is included under `android/`. Install Node.js, JDK 21, Android SDK platform/build tools, and accept the Android SDK licenses. In PowerShell, point Capacitor/Gradle to the SDK and build:

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
npm install
npm run android:build
```

The debug APK is written to `android\app\build\outputs\apk\debug\app-debug.apk`. This is a debug build; it is not a signed store release.
