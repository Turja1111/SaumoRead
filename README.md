# SaumoRead

**Read. Annotate. Organize. Anywhere.**

SaumoRead is a local-first PDF workspace built around a calm reading experience. This repository contains the first working web release: import real PDFs, read them with PDF.js, search selectable text, keep a small organized library, and resume where you left off. Imported files and library metadata stay in browser IndexedDB on this device.

## What works today

- Import one or several PDFs; check the PDF signature as well as the extension.
- Render real PDF pages, navigate by page, and adjust reader zoom.
- Search selectable text across document pages. Image-only scans need OCR, which is not included yet.
- Save reading progress, favorites, page bookmarks, and assignment to the included collections.
- Search and filter the local library, switch between grid and list layouts, and remove an item from the library.
- Keep working offline after the first successful load; the app shell is cached by a service worker and imported PDFs remain in IndexedDB.
- Responsive interface for desktop and smaller screens.

## Current limits

This is an early web release, not the complete cross-platform product described in `SaumoRead_Project_Details.md`. It does not yet save annotations, notes, thumbnails, or edit PDF contents. It does not provide OCR, merge/split/export, cloud sync, accounts, Google Drive, OneDrive, or native Windows/Android packages. Browser storage has device and browser quota limits. Removing a PDF from the library deletes its local SaumoRead copy; it does not affect an original file outside the browser.

## Requirements

- Node.js 20.19+ (or 22.12+)
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. To create and preview a production build:

```bash
npm run build
npm run preview
```

## Privacy and storage

SaumoRead does not upload documents. The browser stores PDF blobs and library records in IndexedDB under the `saumoread-local` database. Clearing site data or using a different browser/device removes access to that local library. Do not use browser storage as the only copy of irreplaceable documents. No telemetry or remote account is configured.

## Architecture

- `src/App.tsx` — responsive library and PDF reader interface, user workflows, and PDF.js integration.
- `src/storage.ts` — IndexedDB repository for document metadata and PDF blobs.
- `src/styles.css` — design tokens, responsive layout, and reader styles.
- `public/sw.js` and `public/manifest.webmanifest` — cached app shell and installable web app metadata.
- `docs/` — architecture, data model, sync direction, security, and manual verification guide.

The application uses React and TypeScript with Vite. Mozilla PDF.js parses, renders, and extracts selectable page text. Storage is isolated behind a small repository module. The web app is the only platform implemented and verified in this repository at this stage.

## Configuration

No credentials are needed. `.env.example` documents reserved public configuration names for a future backend. Do not put service-role keys, OAuth secrets, or private tokens in client-side variables.

## Development status

Version `0.1.0` is a foundation milestone. See `CHANGELOG.md` for shipped scope and `SaumoRead_Project_Details.md` for the full product brief and roadmap. Contributions should keep file handling local-first, preserve original files, and avoid presenting unimplemented features as available.

## License

No license has been selected for this project yet. All rights are reserved unless and until a license is added.
