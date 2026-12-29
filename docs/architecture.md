# Architecture

## First web release

```text
React UI (src/App.tsx)
   ├── PDF.js display and text extraction
   └── local repository interface (src/storage.ts)
          └── Browser IndexedDB: document metadata + imported PDF Blob
```

The app treats the browser as the only supported platform for this milestone. UI actions call storage helpers rather than opening IndexedDB transactions throughout components. PDF.js is isolated to reader workflows. The original PDF outside the browser is not modified; imported bytes are stored as a browser-managed copy.

## Important choices

- Vite + React + strict TypeScript provide the shared UI foundation requested in the product brief.
- PDF.js handles parsing, page rendering, and selectable-text extraction. It is not an editor or OCR engine.
- IndexedDB stores each PDF Blob together with the document record for this web milestone. Browser quotas and site-data clearing apply.
- User-visible reading actions save locally immediately. There is no remote sync queue or cloud account configured.
- Collection names are a small built-in set in this milestone; collection editing and nesting are not implemented.

## Next boundaries

For a native application, add platform-specific file and database adapters behind repository interfaces before claiming Windows or Android support. A future sync adapter should persist a transactional outbox and define conflict behavior before uploading user data. PDF transformations, OCR, and annotations should be distinct modules with their own validation and persistence formats.
