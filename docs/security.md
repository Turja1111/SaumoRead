# Security and privacy

- Imported PDFs are treated as untrusted input and parsed in PDF.js. The app does not execute embedded actions or upload content.
- Import checks the `%PDF-` signature before adding a file. This is a basic format check, not a malware scan.
- Files and metadata remain in browser IndexedDB. Browser profile access, quota, site-data clearing, and device security are outside this app's control.
- Watched folders are opened read-only. The app scans them while open and does not monitor or edit them when closed.
- The Windows app keeps Node integration disabled in the renderer and exposes only folder selection, scoped scans, PDF reads, and watcher events through its preload bridge.
- PDF operations create a downloaded output copy. They do not overwrite source files.
- The current UI has no account, analytics, cloud storage, OCR service, or telemetry integration.
- The app has no secrets. `.env.example` contains names only; future server secrets must never be shipped to the browser.
- Do not open untrusted external links from documents automatically. Link handling is not implemented in this milestone.
- Removing a library item removes the local IndexedDB record and Blob. Users should retain their source copy elsewhere.
