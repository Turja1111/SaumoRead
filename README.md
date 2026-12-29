# SaumoRead

**Read. Annotate. Organize. Anywhere.**

SaumoRead is a local-first Windows PDF workspace. It builds a native Windows installer and also offers an installable Progressive Web App (PWA). The desktop app reads local folders and watches for changes while SaumoRead is running. Documents are stored in IndexedDB in the app's local data partition and are not uploaded.

## What works today

- Import one or several PDFs; check the PDF signature as well as the extension.
- Render real PDF pages, navigate by page, and adjust reader zoom.
- Search selectable text across document pages. Image-only scans need OCR, which is not included yet.
- Save reading progress, favorites, page bookmarks, and assignment to the included collections.
- Search and filter the local library, switch between grid and list layouts, and remove an item from the library.
- Keep working offline after the first successful load; the app shell is cached by a service worker and imported PDFs remain in IndexedDB.
- Responsive interface for desktop and smaller screens.
- Select a local folder and recursively import PDFs, including subfolders. The Windows app uses a native recursive file watcher; the browser PWA rescans every 10 seconds while open.
- Export a new PDF copy with a page rotated, removed, extracted, or reordered; merge multiple PDFs into a new file.
- Install SaumoRead with the Windows setup installer, or install the PWA from Edge or Chrome.
- Use **Check for updates** in the sidebar to check GitHub Releases, download an available version, and restart to install it.
- Branded [SaumoRead logo](public/saumoread-logo.svg) and [app icon](public/icon.svg).

## Current limits

This is an early desktop release, not the complete product described in `SaumoRead_Project_Details.md`. The installer is unsigned, so Windows may show an unknown-publisher prompt. PDF tools cover page operations and merging only: text/image editing, annotations, OCR, compression, password tools, and secure redaction are not implemented. Page transforms may not preserve advanced features such as forms, links, outlines, or embedded files.

Folder monitoring is read-only and runs while SaumoRead is open. New and changed PDFs are imported/updated; deleted or renamed source files remain as local copies in the library. The PWA may need folder permission again after a browser restart.

## Requirements

- Node.js 20.19+ (or 22.12+)
- npm

## Install on Windows

Run `npm run app:build` to create `release/SaumoRead-Setup-0.3.0.exe`. Open the installer and follow the setup steps. It installs for the current user and can create Start Menu and desktop shortcuts. The installer is unsigned because this project does not have a code-signing certificate.

In the installed app, **Check for updates** looks for a newer GitHub Release. Choose **Download**, then **Restart & update** after the download finishes. Future releases are built and published by `.github/workflows/release.yml` when a `v*` version tag is pushed. The first installer that contains the updater must be installed manually once; later releases can update in-app.

## Run locally

```bash
npm install
npm run dev
```

Run the native Windows app against the Vite development server with:

```bash
npm run app:dev
```

Open the local URL printed by Vite. To create and preview a production build:

```bash
npm run build
npm run preview
```

To install the local production PWA, open the preview URL in Edge or Chrome and choose **Install SaumoRead** or **Install this site as an app** in the browser menu.

## Privacy and storage

SaumoRead does not upload documents. PDF blobs and library records are stored in IndexedDB under the `saumoread-local` database in the app's local data partition. Clearing app data removes the local library. Do not use app storage as the only copy of irreplaceable documents. No telemetry or remote account is configured.

## Architecture

- `src/App.tsx` — responsive library, PDF reader, folder scan, and PDF page tools.
- `src/storage.ts` — IndexedDB repository for document metadata, PDF blobs, and selected folder handle.
- `electron/` — native Windows desktop shell, recursive folder watcher, and isolated file access bridge.
- `src/styles.css` — design tokens, responsive layout, and reader styles.
- `src/desktop.css` — folder sync and PDF editor styles.
- `public/sw.js` and `public/manifest.webmanifest` — cached app shell and installable web app metadata.
- `public/saumoread-logo.svg` and `public/icon.svg` — logo and app icon.
- `docs/` — architecture, data model, sync direction, security, and manual verification guide.

The application uses React and TypeScript with Vite, packaged by Electron for Windows x64. Mozilla PDF.js parses, renders, and extracts selectable page text. `pdf-lib` handles page operations and merge exports. Storage is isolated behind a small repository module. macOS and Android installers are not built.

## Configuration

No credentials are needed. `.env.example` documents reserved public configuration names for a future backend. Do not put service-role keys, OAuth secrets, or private tokens in client-side variables.

## Development status

Version `0.2.0` adds native Windows packaging, folder watching, and page-level PDF tools. See `CHANGELOG.md` and `SaumoRead_Project_Details.md` for shipped scope and the full roadmap.

## License

No license has been selected for this project yet. All rights are reserved unless and until a license is added.
