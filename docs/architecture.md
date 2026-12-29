# Architecture

## First web release

```text
React UI (src/App.tsx)
   ├── PDF.js display and text extraction
   ├── pdf-lib page tools
   └── local repository (src/storage.ts)
          └── IndexedDB: document metadata + imported PDF Blob

Electron renderer (isolated preload bridge)
   └── Electron main (electron/main.cjs)
          ├── native folder chooser and recursive watcher
          └── PDF file read IPC scoped to the selected folder
```

The current app is packaged as an installable Windows x64 Electron application and also works as a PWA. UI actions call storage helpers rather than opening IndexedDB transactions throughout components. PDF.js handles reader workflows and `pdf-lib` handles new-copy page exports. Electron uses a context-isolated preload for the native folder chooser and watcher; Node integration stays disabled in the renderer. The original PDF outside the app is not modified; imported bytes are stored as a local copy.

## Important choices

- Vite + React + strict TypeScript provide the shared UI foundation requested in the product brief.
- PDF.js handles parsing, page rendering, and selectable-text extraction. It is not an editor or OCR engine.
- IndexedDB stores each PDF Blob together with the document record for this web milestone. Browser quotas and site-data clearing apply.
- User-visible reading actions save locally immediately. There is no remote sync queue or cloud account configured.
- Collection names are a small built-in set in this milestone; collection editing and nesting are not implemented.
- A selected directory handle is persisted in IndexedDB. While the app is open, a 10-second scan imports new PDFs and updates changed local copies. The File System Access API has browser-specific support and permission behavior.
- PDF tools export transformed copies. Not every advanced PDF feature is preserved in a transformed document.

## Next boundaries

For a native application, add platform-specific file and database adapters behind repository interfaces before claiming Windows or Android support. A future sync adapter should persist a transactional outbox and define conflict behavior before uploading user data. PDF transformations, OCR, and annotations should be distinct modules with their own validation and persistence formats.
