# SaumoRead — Product Specification & Agentic Build Brief

**Document type:** Master Product Requirements Document (PRD) + Technical Architecture + Coding-Agent Instructions  
**Product:** SaumoRead  
**Tagline:** Read. Annotate. Organize. Anywhere.  
**Document version:** 1.0  
**Prepared:** 29 December 2026  
**Status:** Build specification — implementation decisions must be validated against the current official documentation before coding.

---

## 0. Read This First — Instructions for the AI Coding Agent

This document is the source of truth for building SaumoRead. Treat it as a product and engineering specification, not as a loose list of ideas.

### Your mission
Build a polished, reliable, premium-quality PDF reading and document-management application named **SaumoRead**. The experience should feel intentional and production-ready across supported platforms. It must be genuinely useful offline, preserve user data, and never pretend that an unfinished or mocked feature is complete.

### Mandatory working rules
1. **Inspect before changing.** If a repository already exists, inspect its files, package manager, framework, current state, build commands, tests, and conventions before modifying it. Do not replace a working project simply because you prefer another stack.
2. **Make a plan, then execute.** Write a short implementation plan with milestones and dependencies. Start with a small end-to-end vertical slice: import a PDF, open it, render pages, close it, and reopen it with reading progress preserved.
3. **Build in working increments.** After each milestone, run formatting, type checks, linting, unit tests, and the relevant build. Fix regressions before moving on.
4. **No fake functionality.** No decorative buttons that do nothing, no fake cloud status, no sample data presented as real user data, no simulated OCR, no pretend success messages, and no “coming soon” control presented as operational. Hide or clearly label features that are not implemented.
5. **Protect user files.** Never delete, overwrite, move, or transform an original PDF without explicit user action. Use safe temp files and atomic replacement. Keep backups or recoverable versions for destructive operations.
6. **Do not invent credentials.** Never hard-code OAuth secrets, service-role keys, signing keys, API tokens, or passwords. Use environment variables and documented setup steps. If a provider credential is unavailable, implement the adapter boundary and configuration screen without claiming a live integration.
7. **Verify current technical facts.** Before selecting or upgrading packages, check official documentation, platform support, licensing, maintenance activity, and mobile compatibility. Pin compatible versions and commit lockfiles.
8. **Respect licenses.** Review the license of every library, SDK, icon set, font, and asset. Keep required notices. Do not copy another PDF reader's branding, UI assets, code, or marketing copy.
9. **Design for recovery.** Every long-running import, OCR, export, and sync task needs progress, cancellation where safe, error handling, retry, and a clear recovery path.
10. **Document reality.** Keep `README.md`, `.env.example`, architecture notes, database migrations, test instructions, and a `CHANGELOG.md` up to date. Clearly list what works, what is partial, and what still needs provider setup.
11. **Do not expose sensitive content.** Avoid logging PDF text, note contents, OAuth tokens, file paths containing private usernames, or other personal document data.
12. **Do not stop at a beautiful screenshot.** The product must work with real files, on real target devices, with persistence and error handling.

### Definition of done for every feature
A feature is done only when:
- the user can complete the real workflow end to end;
- data survives restart and, where applicable, offline/online transitions;
- loading, empty, success, failure, and permission states exist;
- keyboard, touch, and accessibility behavior are considered for the target platform;
- tests cover normal cases and important failure cases;
- no original data is silently lost;
- documentation reflects actual behavior.

---

## 1. Product Vision

SaumoRead is a premium, cross-platform PDF workspace—not merely a PDF file viewer. It combines a distraction-free reading experience, powerful annotations, an organized personal document library, practical PDF utilities, OCR, notebooks, and trustworthy cross-device synchronization.

### Product promise
**Your documents, notes, and reading progress stay organized and available wherever you work—online or offline.**

### Product principles
- **Reading comes first:** the PDF page is the visual priority; controls should support reading rather than compete with it.
- **Local-first reliability:** core reading, annotation, organization, and file operations should work without a network connection.
- **Trust over cleverness:** sync must be understandable, recoverable, and transparent. Never silently discard edits.
- **Premium simplicity:** advanced tools should be discoverable without making the main interface crowded.
- **Fast at every scale:** large PDFs must not freeze the entire app.
- **Privacy by design:** request the least permissions needed and explain where data is stored.
- **Accessible by default:** keyboard, touch, contrast, screen-reader semantics, and scalable text matter.
- **Platform-aware consistency:** the same concepts should exist across Windows, Android, and Web, while controls adapt naturally to each device.

### Differentiation
SaumoRead should compete through the combination of:
1. A refined, fast reader with excellent navigation and typography.
2. A dependable offline-first library and annotation workflow.
3. Collections, nested collections, tags, and smart filters.
4. A real sync engine with conflict recovery and selective sync.
5. PDF tools and OCR integrated into the same workspace.
6. A clear privacy model and user control over cloud storage.

Do not claim that SaumoRead is “better than every PDF reader.” Demonstrate quality through working features, performance, reliability, and thoughtful UX.

---

## 2. Target Users and Primary Jobs

### Core audiences
- Students and exam candidates who read textbooks, lecture notes, handouts, and scanned materials.
- Researchers and professionals who review long reports and annotate documents.
- People who move between Windows computers, Android phones/tablets, and a browser.
- Users who need to organize many PDFs rather than repeatedly search through folders.

### Jobs to be done
- “Open a PDF quickly and continue from the exact page where I stopped.”
- “Highlight, underline, write notes, and find all my annotations later.”
- “Keep my study PDFs separated by subject, course, project, or purpose.”
- “Read and annotate while offline, then sync my changes safely.”
- “Search scanned PDFs that do not contain selectable text.”
- “Merge, split, reorder, rotate, and export PDFs without using several separate websites.”
- “Use my documents on another device without manually transferring every file.”

---

## 3. Platform Strategy and Release Scope

### Target platforms
**Initial product targets:**
- Windows desktop application.
- Android application (phone and tablet layouts).
- Responsive Web application / installable PWA.

**Future target:** macOS and iOS, after the shared core and native file workflows are stable.

### Recommended delivery architecture
Use one shared TypeScript/React application and a platform layer:
- **Web:** browser application with PWA support and IndexedDB-backed local storage.
- **Windows:** Tauri 2 desktop shell, native file access, secure local storage, and SQLite.
- **Android:** Tauri 2 Android shell, native document picker / share integration, app-private storage, and SQLite where supported by the validated plugin/native implementation.

Tauri 2 officially documents desktop and mobile targets, including Android build commands. However, do not assume every desktop plugin works on Android. Validate each required plugin on actual Android hardware before relying on it. If the PDF canvas, file access, database, or lifecycle behavior is unreliable on Android, propose a documented platform-specific alternative while retaining the shared application/domain layer.

### Release scope

#### P0 — Essential first production release
- PDF import/open/read, page navigation, zoom, text selection/search, bookmarks, table of contents when present.
- Local library with recent files, favorites, tags, collections, thumbnails, and metadata.
- Reading progress and last-opened state persistence.
- Core annotation tools: highlight, underline, strikethrough, freehand pen, text note, sticky note/comment, eraser, undo/redo.
- Save annotations safely and reopen them accurately.
- Basic PDF operations: merge, split/extract pages, reorder, rotate, delete selected pages, export a copy.
- Searchable local library and in-document search.
- Offline-first operation.
- Authentication and a documented sync foundation; live sync can be feature-flagged until credentials and server configuration are ready.
- Responsive premium UI, light/dark themes, accessibility basics, settings, onboarding, error states.

#### P1 — Premium capabilities
- Cloud sync of documents, collections, reading progress, bookmarks, annotations, notes, and settings.
- Selective sync and per-device sync controls.
- Google Drive and OneDrive connectors.
- OCR for scanned PDFs, initially English and Bengali subject to quality validation.
- Notebooks with rich-text notes and links to PDF pages/selected text.
- Advanced annotation shapes, arrows, stamps, text boxes, and annotation export/flattening.
- PDF compression presets, watermark, page numbering, crop, metadata editing, and password-protected export.
- Smart collections and saved searches.

#### P2 — Advanced roadmap
- Secure redaction that truly removes underlying content, not just a visual overlay.
- Form filling and reusable signatures.
- Split-screen reading and notes on tablets.
- AI-assisted document summaries, question answering, and note generation (explicitly opt-in, with a clear privacy explanation).
- Cross-document search and citation/reference tools.
- Shared collections or collaboration, only after permissions and security are designed.
- macOS and iOS releases.

**Important:** Do not attempt to deliver all P0, P1, and P2 features in one giant implementation pass. Deliver a stable P0 first, then add P1 in tested increments.

---

## 4. Information Architecture

### Primary navigation
Desktop sidebar:
- Home
- All Documents
- Recent
- Favorites
- Collections
- Tags
- Notebooks
- Tools
- Downloads / Offline
- Settings

Mobile navigation should use a compact bottom bar or adaptive navigation rail. Do not shrink the desktop sidebar into an unusable narrow column.

### Main screens
1. **Welcome / onboarding:** explain local library, import options, optional account and sync.
2. **Home dashboard:** continue reading, recent files, favorites, collections, recent notes, pending sync status.
3. **Library:** list/grid toggle, sorting, filtering, search, multi-select, batch actions.
4. **PDF reader:** document canvas, toolbar, page thumbnails, bookmarks/outline, search panel, annotation tools, notes panel.
5. **Collection detail:** title, color, description, nested collections, documents, sort/filter.
6. **Notebook editor:** notebook list, pages/sections, rich text, images, document references.
7. **Tools workspace:** merge, split, compress, rotate, extract, watermark, OCR, and other utilities.
8. **Sync center:** account, provider connections, device list, sync queue, errors, conflicts, storage usage, selective sync.
9. **Settings:** appearance, reader preferences, file behavior, privacy, storage, sync, keyboard shortcuts, about.

### Navigation behavior
- Preserve current navigation state when returning from a document.
- Opening a document must restore its previous page, zoom preference, and layout when possible.
- Use breadcrumbs or a clear back path from reader to collection/library.
- Keep multi-document tabs on desktop as a later enhancement; do not compromise Android memory/performance to mimic desktop tabs.

---

## 5. Detailed Functional Requirements

### 5.1 Document import and library
Support:
- Open through file picker.
- Drag and drop on desktop/web where available.
- Android share sheet / “Open with” where supported.
- Import multiple PDFs at once.
- Import from a user-authorized cloud provider in a later phase.
- Option to copy a file into SaumoRead-managed storage or reference it in place where safe and supported.

On import:
1. Validate MIME type and PDF signature; do not trust file extension alone.
2. Create a stable document ID.
3. Compute a content hash (SHA-256) in a worker/background task.
4. Read metadata safely: filename, page count, file size, title/author if available, creation/modification dates if available.
5. Generate thumbnails asynchronously.
6. Save local metadata and file reference transactionally.
7. Show an import result, including failed items and retry options.

Library requirements:
- Grid and list views.
- Sort by name, last opened, date added, modified date, file size, and page count.
- Filter by collection, tag, favorite, file type/state, and offline availability.
- Recent files and reading progress.
- Favorites.
- Tags with user-defined names and colors.
- Collections with color, icon, optional description, nested collections, and ordering.
- A document may belong to more than one collection.
- Smart collections based on saved filter rules.
- Duplicate detection based on content hash, with user choice to keep both, skip, or link as duplicate. Never silently merge different files with the same filename.
- Rename and remove from library. “Remove from library” must be distinct from “delete original file.”
- Batch selection for tagging, collection assignment, export, and safe deletion.
- Empty states that teach the next step without showing fake documents.

### 5.2 Premium PDF reader
The reader is the core of SaumoRead and must receive the highest engineering and UX priority.

Rendering and navigation:
- Render PDFs accurately with a maintained PDF engine.
- Single page, continuous vertical, and two-page/spread modes where appropriate.
- Fit page, fit width, fit height, custom zoom, and pinch-to-zoom on touch devices.
- Page number input, next/previous, keyboard navigation, and page thumbnails.
- Document outline / table of contents when available.
- Bookmarks and named destinations where supported.
- Text selection and copy, respecting document permissions and platform capabilities.
- In-document text search with result count, next/previous result, and highlighted matches.
- Search should operate on existing text. Scanned documents should offer OCR as a separate action.
- Rotate view without modifying the original file.
- Reading progress, last page, and last-opened date.
- Optional presentation/full-screen mode on desktop.

Reading comfort:
- Light, dark, and warm/sepia reader canvas themes.
- Adjustable page background and surrounding canvas color.
- Adjustable toolbar density and side panel visibility.
- Persistent reader preferences.
- Respect OS reduced-motion settings.
- Do not invert PDF page pixels blindly for dark mode; use a deliberate reader theme and an optional experimental document color transformation only if it preserves diagrams and images.

Performance:
- Render visible pages first and nearby pages progressively.
- Virtualize page components and release off-screen canvas resources.
- Use workers for parsing, text extraction, thumbnails, OCR, and expensive transformations where possible.
- Cancel obsolete render/search tasks when the user navigates rapidly.
- Avoid decoding an entire large PDF into multiple copies in application memory.
- Show loading progress for large documents and recover from malformed PDFs gracefully.

### 5.3 Annotation system
Required annotation types:
- Highlight selected text.
- Underline selected text.
- Strikethrough selected text.
- Freehand pen with color and width.
- Text box.
- Sticky note / comment attached to a page location or text selection.
- Eraser for freehand marks.
- Undo and redo.

Premium annotation types:
- Lines, arrows, rectangles, circles, callouts, and stamps.
- Multiple color palettes and saved custom styles.
- Annotation list filtered by page/type/color.
- Click an annotation in the list to jump to its page and location.
- Search comments and annotation text.
- Export annotated copy and optionally flatten annotations.

Data requirements:
- Store annotation identity, document ID, page index, type, author/device metadata where appropriate, geometry, color/style, selected text and quote context when available, note content, creation/update timestamps, and schema version.
- Use normalized PDF coordinates rather than raw screen pixels so annotations remain aligned at different zoom levels and screen sizes.
- Account for page rotation, crop boxes, and page size.
- Annotation persistence must survive app restart, app update, and device rotation.
- Saving an annotation must not silently rewrite the source PDF.
- Support two distinct outputs: (1) editable SaumoRead annotation data associated with the document; (2) an exported PDF copy with annotations embedded/flattened where supported.
- Clearly indicate whether the user is editing annotations or modifying the underlying PDF.

### 5.4 Notes and notebooks
- Users can create multiple notebooks.
- A notebook contains sections/pages or a simple hierarchical page structure.
- Rich text: headings, paragraphs, bold/italic/underline, lists, checklists, links, and code blocks.
- Insert images where supported.
- Attach a PDF reference, page number, and optional selected-text quote to a note.
- Clicking a reference opens the source PDF at the referenced page.
- Autosave with visible saved/saving/error status.
- Export notebook/page as PDF or Markdown in a later milestone.
- Notes must work offline and sync as independent records.

### 5.5 PDF tools
All destructive tools must create a new output file by default. The original document remains unchanged unless the user explicitly chooses an overwrite operation and confirms it.

P0 tools:
- Merge multiple PDFs in a user-defined order.
- Split a PDF by page ranges or every N pages.
- Extract selected pages.
- Reorder pages with thumbnails and drag-and-drop.
- Rotate selected/all pages.
- Delete selected pages in an exported copy.

P1 tools:
- Compress with clear presets such as “maximum quality,” “balanced,” and “smallest file.” Explain that output quality and size depend on image content.
- Crop page margins.
- Add watermark (text/image) with position, opacity, and page selection.
- Add page numbers with placement and formatting.
- Edit supported metadata fields.
- Protect export with password where the selected library supports secure standards.
- Remove password only after the user supplies a valid password and the operation is permitted.

Advanced safety:
- **Redaction must be real redaction.** Do not implement redaction as a black rectangle over text. A valid redaction workflow must remove/redact underlying text, images, metadata, and content streams as appropriate, then verify the output. If the chosen engine cannot guarantee this, do not ship a redaction feature; explain the limitation.
- Do not claim PDF compression if the library only re-saves the document without reducing it meaningfully. Benchmark and report actual output size.
- Preserve page rotation, links, outlines, form data, and metadata where possible. Warn users when an operation may not preserve a feature.

### 5.6 OCR and scanned documents
Goal: turn image-only or scanned pages into searchable/selectable text and optionally export a searchable PDF.

Workflow:
1. Detect pages with little/no extractable text.
2. Let the user OCR selected pages or the full document.
3. Select language(s), starting with English and Bengali if validated language models are available.
4. Render source pages to images at a chosen resolution.
5. Run OCR in a worker or native process with progress and cancellation.
6. Store OCR text and bounding boxes as a searchable text layer/index.
7. Optionally create a new searchable PDF with an invisible text layer aligned to the page image.
8. Preserve the original scanned PDF.

Important engineering note: Tesseract.js does **not** directly parse PDF files. If used in the browser, PDF pages must first be rendered to supported image inputs (for example, through the PDF rendering engine), then passed to OCR. Evaluate OCR quality, language support, runtime, memory use, licensing, and offline behavior before selection. Do not claim Bengali OCR is production-ready until tested against a representative Bengali document corpus.

OCR UX:
- Show page-by-page progress and confidence where available.
- Allow retry of selected pages.
- Let users choose OCR language and resolution.
- Keep original text/image content unchanged.
- Clearly label OCR output as machine-recognized text that may contain errors.

### 5.7 Search
- Global library search by filename, title, author, tags, collection, notes, and OCR text where indexed.
- In-document full-text search.
- Highlight search matches and navigate between them.
- Search must be debounced, cancellable, and responsive for large libraries.
- Index in the background and allow the user to pause expensive indexing on battery/mobile data.
- Never upload document text to a remote search service without a clear opt-in and privacy explanation.

### 5.8 Cloud sync and cloud storage
Sync is a trust-critical feature. It must be designed before it is implemented.

#### Sync principles
- Local database and local document storage are the immediate source for offline work.
- Every local change is committed locally first, then queued for sync.
- Sync is resumable and idempotent.
- A network failure must never lose a local change.
- Sync status must be visible per document and in a Sync Center.
- User can pause sync, retry failures, exclude folders/collections, and disconnect a provider.
- Show the last successful sync time and pending item count.
- Never display “Synced” until both metadata and required file content have been verified remotely.

#### Sync objects
Synchronize:
- document metadata and stable IDs;
- document file blobs or provider references, depending on the configured storage mode;
- collections and nested collection relationships;
- tags and document-tag links;
- bookmarks and reading progress;
- annotations and comments;
- notebooks and note pages;
- user preferences that are safe to sync.

#### Provider strategy
Create a provider-neutral interface, for example:
- `CloudStorageProvider`
- `list`, `download`, `upload`, `delete/softDelete`, `getMetadata`, `createFolder`, `watch/changes` where supported.

Implement providers separately:
1. **SaumoRead Cloud (recommended first):** use an authenticated backend, database metadata, and object storage. This provides a consistent sync model.
2. **Google Drive:** optional user-owned storage connector using Google Drive API and minimal scopes. Prefer the narrow `drive.file` scope or an app-specific folder approach where the use case allows it. Do not request full Drive access without a documented need.
3. **OneDrive:** optional connector using Microsoft Graph with least-privilege permissions appropriate to the selected file workflow.

Do not confuse sign-in with storage synchronization. A Google or Microsoft login identifies the user; it does not automatically mean that their Drive or OneDrive files are being backed up.

#### Conflict handling
- Use stable UUIDs for records and content hashes for file identity.
- Use a durable sync operation/outbox table with retry count, idempotency key, status, and error details.
- Use server revision/ETag/version metadata where available; do not rely only on device clocks.
- Merge independent annotation records when possible.
- If the same annotation or note is edited concurrently in incompatible ways, preserve both versions or create a recoverable conflict copy; do not discard one silently.
- If a PDF binary changes on two devices, preserve both versions and ask the user which to keep or rename them as conflict copies.
- Use tombstones for deletion so another device does not resurrect deleted items. Support a recovery window before permanent deletion.
- Make sync operations safe to retry after app crash, network interruption, or token refresh.

#### Selective sync
- Sync all or selected collections.
- Per-document “keep offline” / “cloud only” preferences.
- Explain local-storage usage and cloud-storage usage separately.
- Never remove the only local copy until remote upload is verified and the user has explicitly chosen a cloud-only mode.

#### Encryption and privacy
- Use HTTPS/TLS for all network traffic.
- Never store secrets in frontend code or source control.
- Use secure OS credential storage for desktop/mobile refresh tokens; use an appropriate secure web session pattern for Web.
- Apply Row Level Security (RLS) to all user-owned backend tables and test policies.
- Keep service-role keys exclusively on trusted server-side functions.
- Do not claim end-to-end encryption unless content encryption/decryption happens client-side with a documented, tested key management and recovery model.
- Treat client-side end-to-end encryption as a later security milestone if its key recovery and multi-device onboarding are not yet solved.
- Provide account export and account deletion workflows. Explain retention and backup deletion behavior.

### 5.9 Account and device management
- Email sign-in and OAuth sign-in (Google/Microsoft) if configured.
- Session expiration, sign-out, revoke device session, and reconnect.
- Device list with device label, platform, last seen, last sync, and revoke action.
- Account settings and data export.
- Clearly explain that provider credentials/tokens are stored securely and can be disconnected.

### 5.10 Settings and personalization
- Light/dark/system theme.
- Accent color presets that maintain contrast.
- Reader layout and zoom preferences.
- Default annotation colors and pen thickness.
- Default import destination.
- Thumbnail and OCR/indexing preferences.
- Sync on Wi-Fi only option on mobile.
- Battery-aware/background task controls.
- Language preference and localized date/number formatting.
- Keyboard shortcuts reference.
- Privacy, storage, account, and diagnostics controls.

---

## 6. UX and Visual Design Direction

### Brand
- Product name: **SaumoRead**.
- Brand spelling is one word, all caps in wordmark; normal UI may use “SaumoRead” if typography benefits.
- Tagline: **Read. Annotate. Organize. Anywhere.**
- Tone: confident, calm, precise, modern, and helpful—not flashy or childish.

### Visual direction
Create a premium editorial workspace with a restrained technology feel.
- Neutral graphite/ink surfaces with a warm off-white reading canvas.
- One distinctive accent color (deep indigo, electric blue, or refined violet) used consistently for primary actions and focus states.
- Use subtle elevation, thin borders, carefully spaced typography, and restrained transitions.
- Offer both light and dark themes; avoid low-contrast gray-on-gray controls.
- Icons should be consistent and understandable. Use licensed icon assets or a maintained icon library.
- Avoid excessive gradients, glass effects, glowing borders, oversized cards, and decorative animation.

### Layout behavior
**Desktop:**
- Resizable left sidebar.
- Main content area with a clear page hierarchy.
- Reader canvas centered with optional thumbnails and side panels.
- Toolbar grouped by reading, annotation, and document actions.
- Search, command palette, and keyboard shortcuts.

**Mobile:**
- Touch targets large enough for comfortable use.
- Bottom navigation for top-level sections.
- Reader controls accessible without covering the page.
- Tool panels appear as sheets/drawers.
- Landscape mode and tablet split layouts should be considered.

### Interaction quality
- Use skeletons only when content is actually loading.
- Use clear empty states, inline validation, toasts for brief feedback, and persistent status for long operations.
- Provide undo for reversible actions.
- Use confirmation only for destructive or irreversible operations; do not interrupt normal reading.
- Respect reduced motion and keyboard focus.
- Avoid modal stacking.

### Design deliverables
Before feature-heavy implementation, create:
- color and typography tokens;
- spacing/radius/elevation tokens;
- app shell and navigation components;
- button, input, menu, dialog, tooltip, toast, tabs, dropdown, and sheet components;
- a reusable document card and collection card;
- a reusable reader toolbar and side panel system;
- responsive behavior rules.

Do not use a screenshot-only mockup as proof of implementation. Every designed component must connect to real app state.

---

## 7. Recommended Technical Architecture

This is the recommended starting architecture. The coding agent must validate package versions, maintenance status, license terms, and platform support before implementation.

### Frontend and app shell
- **Language:** TypeScript with strict mode.
- **UI:** React.
- **Build:** Vite or the established toolchain in the existing repository.
- **Desktop/mobile shell:** Tauri 2 after validating required plugin support on Windows and Android.
- **Styling:** a token-based design system using CSS variables; Tailwind CSS is acceptable if it improves consistency rather than producing arbitrary styling.
- **UI primitives:** accessible primitives such as Radix UI or an equivalent maintained library.
- **Icons:** a consistent licensed icon set such as Lucide.
- **State:** keep server state, local persisted state, and transient UI state separate. Use a predictable state/query approach appropriate to repository size.

### PDF engine
- **PDF viewing/rendering:** Mozilla PDF.js is the recommended starting point for standards-based PDF parsing and rendering.
- **PDF creation/manipulation:** evaluate `pdf-lib` for supported client-side operations such as merge, split, page copying, and basic document writing. It is not a universal replacement for a mature native PDF engine. Benchmark preservation of forms, outlines, links, fonts, annotations, encryption, and large files before promising support.
- For advanced compression, redaction, digital signatures, or high-fidelity editing, evaluate a suitable native/server-side PDF engine and its commercial/open-source licensing. Do not assume a browser library can safely implement every advanced PDF operation.

### Persistence
Use a platform-neutral repository interface so the UI and domain logic do not depend directly on a single database.
- Windows and Android: SQLite in app-private storage, using a maintained and platform-validated native/Tauri plugin or Rust implementation.
- Web: IndexedDB through a maintained wrapper such as Dexie.
- Binary PDF files: app-managed local file storage on native platforms; IndexedDB/blob storage on Web within browser quota constraints.
- Store only metadata and references in the database; do not store huge PDF binary blobs in ordinary relational rows unless there is a strong, tested reason.

### Backend
Recommended first-party cloud backend:
- Supabase Auth for account identity and supported OAuth providers.
- Supabase Postgres for metadata and sync records.
- Supabase Storage for cloud file objects.
- Edge/server functions only for trusted operations requiring secrets or privileged access.
- Realtime may be used for sync notifications, but the durable outbox/pull mechanism remains the source of truth.

The browser/native client may contain only public/publishable configuration. Never ship a service-role key in an app bundle.

### Architecture layers
Keep explicit boundaries:
1. **UI layer:** screens, reusable components, interaction state.
2. **Application/use-case layer:** import, open, annotate, organize, export, OCR, sync workflows.
3. **Domain layer:** document, collection, bookmark, annotation, note, sync operation models and validation.
4. **Repository layer:** local database, file storage, search index.
5. **Platform adapter layer:** file picker, secure storage, share sheet, background work, notifications.
6. **Cloud adapter layer:** SaumoRead Cloud, Google Drive, OneDrive.
7. **PDF/OCR engine layer:** rendering, transformations, text extraction, OCR.

Avoid calling Supabase, SQLite, Tauri APIs, or PDF.js directly from random UI components. Route those calls through tested adapters/use cases.

### Suggested repository structure
Adapt this structure to the existing repository rather than blindly forcing it:

```text
saumoread/
  apps/
    web/                  # Web/PWA entry and web-only adapters
    desktop/              # Tauri desktop configuration and native capabilities
    android/              # Tauri Android project/configuration if generated separately
  packages/
    app-ui/               # Shared UI components and design system
    app-core/             # Domain models, use cases, validation
    pdf-engine/           # PDF.js integration and PDF operation adapters
    data/                 # Repository interfaces and data models
    storage/              # Local file/database adapters
    sync/                 # Outbox, conflict detection, provider abstractions
    cloud-providers/       # Supabase, Google Drive, OneDrive adapters
    ocr/                  # OCR pipeline, language management, worker adapters
    platform/             # Native/browser capability interfaces
  supabase/
    migrations/
    functions/
    seed/                 # Development-only seed data, never shown as real user data
  docs/
    architecture.md
    data-model.md
    sync-design.md
    security.md
    testing.md
  tests/
    fixtures/             # Non-sensitive, legally usable test PDFs
  README.md
  .env.example
  CHANGELOG.md
```

---

## 8. Data Model — Initial Logical Schema

Use UUID primary keys. Include `created_at`, `updated_at`, and schema/version fields where appropriate. Store timestamps in UTC. Use foreign keys and indexes. Define deletion behavior explicitly.

### Core entities

**profiles**
- `id` — same identity as authenticated user ID
- `display_name`
- `avatar_url` (optional)
- `created_at`, `updated_at`

**devices**
- `id`, `user_id`
- `device_name`, `platform`, `app_version`
- `last_seen_at`, `last_successful_sync_at`
- `revoked_at` (nullable)

**documents**
- `id`, `user_id`
- `display_name`, `original_filename`, `mime_type`
- `file_size`, `page_count`, `content_hash`
- `local_storage_key` (nullable), `cloud_object_key` (nullable)
- `source_provider`, `source_provider_item_id` (nullable)
- `title`, `author`, `subject` (nullable metadata)
- `is_favorite`, `is_archived`
- `availability_state` (local, cloud, downloading, missing, etc.)
- `created_at`, `updated_at`, `last_opened_at`, `deleted_at`

**document_versions**
- `id`, `document_id`, `user_id`
- `content_hash`, `file_size`, `storage_key`
- `revision`, `created_at`, `created_by_device_id`
- `parent_version_id` (nullable)

**collections**
- `id`, `user_id`, `parent_collection_id` (nullable)
- `name`, `description`, `color`, `icon`, `sort_order`
- `created_at`, `updated_at`, `deleted_at`

**collection_documents**
- `id`, `collection_id`, `document_id`, `sort_order`, `created_at`

**tags**
- `id`, `user_id`, `name`, `color`, `created_at`, `updated_at`

**document_tags**
- `document_id`, `tag_id`, `created_at`

**reading_progress**
- `id`, `user_id`, `document_id`, `page_index`
- `scroll_position` (optional), `zoom`, `layout_mode`
- `updated_at`, `device_id`, `revision`

**bookmarks**
- `id`, `user_id`, `document_id`
- `page_index`, `label`, `destination` (optional)
- `created_at`, `updated_at`, `deleted_at`

**annotations**
- `id`, `user_id`, `document_id`, `page_index`
- `annotation_type`, `geometry_json`, `style_json`
- `selected_text`, `quote_context` (optional)
- `content_text` (optional)
- `created_at`, `updated_at`, `device_id`, `revision`, `deleted_at`

**notebooks**
- `id`, `user_id`, `title`, `description`, `color`
- `created_at`, `updated_at`, `deleted_at`

**notebook_pages**
- `id`, `notebook_id`, `user_id`, `title`, `content_json`, `sort_order`
- `created_at`, `updated_at`, `revision`, `deleted_at`

**document_references**
- `id`, `user_id`, `notebook_page_id`, `document_id`
- `page_index`, `quoted_text`, `anchor_json`, `created_at`

**ocr_pages**
- `id`, `user_id`, `document_id`, `page_index`
- `language_codes`, `recognized_text`, `word_boxes_json`
- `engine_name`, `engine_version`, `status`, `created_at`, `updated_at`

**sync_operations**
- `id`, `user_id`, `device_id`
- `entity_type`, `entity_id`, `operation_type`, `payload_version`
- `idempotency_key`, `base_revision`, `status`, `retry_count`
- `last_error_code`, `created_at`, `updated_at`, `completed_at`

**cloud_connections**
- `id`, `user_id`, `provider`, `provider_account_id`
- `scopes_summary`, `connected_at`, `last_verified_at`, `disconnected_at`
- Do not store raw OAuth secrets in this table.

**user_settings**
- `user_id`, `settings_json`, `updated_at`, `revision`

### Database requirements
- Enable Row Level Security on every exposed user-owned backend table.
- Every read/write policy must prove that the authenticated user owns the row or the referenced parent row.
- Test cross-user access attempts; do not rely only on UI filtering.
- Add indexes for user/document/collection IDs, content hashes, updated timestamps, and search columns.
- Use migrations under version control; never rely on manual dashboard edits as the only schema source.
- Validate JSON payloads at application boundaries and version complex JSON structures.

---

## 9. Sync Engine — Required Design

Implement sync as a durable subsystem, not a background `setInterval` that copies files.

### Local write path
1. User action occurs.
2. Validate command and data.
3. Commit local entity/file metadata in a local transaction.
4. Add a durable sync operation to the outbox in the same transaction.
5. Update UI from local state immediately.
6. A sync worker uploads pending operations when online and allowed by settings.

### Remote reconciliation path
1. Authenticate and confirm the session.
2. Pull remote changes after the last durable cursor/revision.
3. Validate ownership and schema version.
4. Reconcile remote records with local records using revision and conflict rules.
5. Download required file blobs to temporary storage.
6. Verify checksum/size before marking local copy available.
7. Commit metadata and file state atomically where practical.
8. Advance sync cursor only after the batch is safely committed.

### Reliability rules
- Idempotent operation IDs.
- Exponential backoff with jitter for transient errors.
- Do not retry permanent permission/validation errors forever.
- Refresh expired OAuth tokens through secure provider flows.
- Prevent two sync workers from processing the same local queue concurrently.
- Keep sync progress visible.
- Provide retry and diagnostics without exposing sensitive PDF content.
- Handle app termination and device sleep.

### Sync status model
At minimum:
- Local only
- Waiting to sync
- Uploading
- Downloading
- Synced
- Sync paused
- Conflict needs attention
- Sync error

### Conflict UX
Explain both versions in ordinary language. Offer safe choices such as:
- Keep this device's version.
- Keep the cloud version.
- Save both as separate copies.
- Review and resolve later.

Do not hide a conflict behind a generic “sync failed” message.

---

## 10. Security, Privacy, and Data Safety

### Security baseline
- Validate files and sanitize filenames before filesystem operations.
- Use app-private directories for managed files.
- Avoid arbitrary path access and path traversal.
- Apply least-privilege permissions in Tauri capabilities and mobile permissions.
- Keep dependency versions pinned and review security advisories.
- Use TLS for all remote traffic.
- Keep server secrets in server-side secret storage.
- Protect OAuth tokens using OS secure storage or an appropriate secure web session model.
- Enforce backend RLS for every user-owned table and private storage object.
- Validate ownership on every server-side operation.
- Rate-limit expensive OCR, exports, and account operations where server-backed.
- Use safe, non-sensitive error telemetry; make telemetry opt-in or clearly disclosed.

### Document security
- Treat PDFs as untrusted input.
- Do not execute embedded scripts, launch embedded attachments automatically, or auto-open external links.
- Warn before opening external URLs from a PDF.
- Handle encrypted/password-protected PDFs safely.
- Do not upload a document to cloud/OCR without user consent and visible provider/storage status.
- Do not index personal PDF text remotely without opt-in.

### User trust requirements
- Explain where original PDFs, annotations, OCR output, and backups are stored.
- Provide “download/export my data.”
- Provide account deletion and explain what happens to local data and remote backups.
- Provide disconnect/revoke for cloud providers.
- Never imply a cloud backup exists if the user has not enabled and completed it.

---

## 11. Accessibility and Localization

- All essential actions usable by keyboard on desktop.
- Visible focus rings and correct focus order.
- Screen-reader labels for toolbar controls, document cards, dialogs, and form fields.
- Adequate contrast in all themes.
- Do not convey annotation meaning by color alone; pair color with type/label where practical.
- Support text scaling and responsive layouts.
- Respect reduced motion.
- Prepare localization infrastructure from the start.
- English is the initial UI language; keep strings externalized for future Bangla localization.
- Test Bangla filenames, metadata, notes, search, and OCR output. Ensure Unicode normalization and font fallback behave correctly.

---

## 12. Performance and Quality Targets

These are target budgets to validate on a documented baseline device; adjust only with written reasoning and measured results.

- App shell becomes interactive quickly after launch; target under 3 seconds on a typical supported desktop after cold start.
- A normal document's first visible page should appear promptly; target under 2 seconds for a representative local PDF on baseline hardware.
- Navigating among already-rendered nearby pages should feel immediate.
- Search typing should not freeze the reader; target responsive feedback under 300 ms for indexed local metadata on a representative library.
- Long operations must run off the UI thread and show progress.
- A large PDF must not crash the app simply because it contains many pages or high-resolution images.
- Keep memory usage observable in test builds; release page canvases and unused buffers.
- No data loss after force close during import, annotation save, export, or sync.

Do not advertise these numbers until they have been measured on documented hardware and test files.

---

## 13. Testing Strategy and Acceptance Criteria

### Test pyramid
- Unit tests: domain logic, pagination helpers, geometry transforms, file naming, conflict resolution, hashing, validation.
- Integration tests: repositories, SQLite/IndexedDB adapters, import pipeline, annotation persistence, PDF operations, sync outbox.
- End-to-end tests: critical user journeys on Web, Windows, and Android.
- Manual device tests: touch, file picker, share sheet, lifecycle, offline transitions, background/foreground, low storage.
- Security tests: RLS, unauthorized object access, malicious filenames, malformed PDFs, token leakage, path traversal.

### Test fixture corpus
Create legally usable, non-sensitive PDFs covering:
- text-only PDF;
- scanned image-only PDF;
- mixed text and images;
- large multi-hundred-page PDF;
- rotated pages;
- multi-column text;
- hyperlinks and bookmarks;
- embedded fonts and unusual Unicode;
- Bengali and English text;
- password-protected PDF;
- forms and annotations;
- corrupted/truncated PDF.

### Critical acceptance journeys
1. Import a PDF, open it, navigate to a page, close the app, reopen it, and restore progress.
2. Highlight text, add a note, restart the app, and confirm annotation positions/content remain correct.
3. Organize a document into nested collections, tag it, favorite it, and find it through global search.
4. Merge two PDFs into a new output and verify page order and page count.
5. Extract pages into a new PDF without changing the source.
6. Use the app offline to read and annotate, reconnect, and sync without losing changes.
7. Edit the same document/annotation from two devices and confirm conflict handling preserves both edits when they cannot safely merge.
8. Disconnect cloud access and verify local documents remain accessible.
9. OCR a scanned PDF, search recognized text, and confirm the original remains unchanged.
10. Sign in as User A and prove User A cannot read or modify User B's metadata or files through direct API requests.
11. Force close during an import/export/sync task and verify restart recovery.
12. Test an empty library, denied file permission, expired session, low storage, failed upload, and malformed PDF.

### Release gates
A release candidate must have:
- no known data-loss bug in critical workflows;
- no unresolved critical/high security issue;
- all core acceptance journeys passing on target platforms;
- clean production build;
- tested migrations from previous release;
- privacy and permissions explanation;
- app icons, versioning, signing, and installation instructions;
- changelog and known-issues list.

---

## 14. Implementation Roadmap

### Phase 0 — Repository audit and proof of feasibility
Deliver:
- repository audit;
- recommended stack confirmation;
- platform/plugin compatibility matrix;
- first architecture diagram;
- risk register;
- verified PDF.js rendering proof on Web, Windows, and Android target path.

Exit criteria: a real local PDF renders on each chosen first-release platform, or a documented blocker and alternative architecture is agreed before building more features.

### Phase 1 — Product foundation
Deliver:
- app shell and design tokens;
- navigation and responsive layouts;
- local persistence abstraction;
- local file import and library;
- document metadata and thumbnail jobs;
- stable reader with progress persistence.

Exit criteria: import, open, read, close, and reopen works reliably with real files.

### Phase 2 — Reader quality and organization
Deliver:
- page navigation, thumbnails, outline, bookmarks;
- text selection and in-document search;
- collections, nested collections, tags, favorites, recent files;
- reader preferences and themes.

Exit criteria: user can organize and read a realistic PDF library without losing state.

### Phase 3 — Annotation and notebooks
Deliver:
- highlight, underline, strikeout, pen, sticky notes, text notes, eraser, undo/redo;
- normalized annotation geometry;
- annotation list and navigation;
- notebook creation and PDF-linked notes.

Exit criteria: annotations and notes persist, reopen, export as data, and remain aligned across window sizes.

### Phase 4 — PDF tools
Deliver:
- merge, split, extract, reorder, rotate, delete-pages-as-copy;
- safe export flow and validation;
- additional P1 utilities after the base operations are proven.

Exit criteria: original documents remain unchanged and output PDFs pass structural checks.

### Phase 5 — Accounts and sync
Deliver:
- auth setup;
- backend schema/migrations and RLS tests;
- local outbox/inbox and sync center;
- document/metadata/annotation/note sync;
- conflict handling;
- device management and selective sync.

Exit criteria: two real devices can exchange changes, survive offline edits, and recover from conflicts without data loss.

### Phase 6 — External cloud providers and OCR
Deliver:
- Google Drive connector;
- OneDrive connector;
- provider permission setup and disconnect/revoke;
- OCR pipeline and searchable output;
- English OCR quality benchmark and Bengali feasibility benchmark.

Exit criteria: provider integrations pass real OAuth and file operations; OCR accuracy limitations are documented.

### Phase 7 — Production hardening and release
Deliver:
- performance and memory optimization;
- accessibility audit;
- security review;
- crash/error handling;
- Windows installer and Android release build;
- Web deployment and PWA behavior;
- onboarding, documentation, privacy statement, release notes.

Exit criteria: release gates in Section 13 are satisfied.

---

## 15. Environment and Configuration Plan

Create `.env.example` with placeholders only. Never commit real values.

Suggested variables (adapt to the actual implementation):

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=

# Server-side only — never expose through VITE_ variables or ship in the client.
SUPABASE_SERVICE_ROLE_KEY=

# OAuth provider configuration is managed in the provider/backend consoles.
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
MICROSOFT_CLIENT_ID=
MICROSOFT_CLIENT_SECRET=
```

Rules:
- The exact variable names depend on the selected auth flow.
- Any secret used by a server/edge function must remain server-side.
- Add setup instructions for redirect URLs, Android package IDs, Web origins, OAuth consent, provider scopes, and local development.
- Keep development, staging, and production backend projects separate.
- Do not enable live cloud sync until database policies, storage access, and OAuth redirect flows have been tested.

---

## 16. Definition of the First Demonstrable Version

The first demo should not be a landing page with non-working feature cards. It must demonstrate this complete workflow:

1. Launch SaumoRead.
2. Import a real PDF from the device.
3. See its real title, page count, and thumbnail in the library.
4. Open it and render pages smoothly.
5. Search text and navigate to a result.
6. Add a highlight and a note.
7. Bookmark a page.
8. Close and reopen the app.
9. Confirm reading progress, bookmark, highlight, and note are still present.
10. Create a collection and organize the PDF.
11. Export a copy with supported changes without modifying the original.

Only after this workflow is stable should the agent expand into advanced sync/OCR/cloud functionality.

---

## 17. Required Agent Deliverables

The coding agent should create and maintain these artifacts in the project repository:

- `README.md` — product overview, supported platforms, development setup, build commands, limitations.
- `docs/architecture.md` — component boundaries and architecture diagram.
- `docs/data-model.md` — entities, relationships, indexes, and migration strategy.
- `docs/sync-design.md` — local-first model, queue, revisions, conflict behavior, provider adapters.
- `docs/security.md` — secrets, permissions, RLS, storage, privacy, threat model.
- `docs/testing.md` — commands, fixture corpus, target platforms, acceptance tests.
- `CHANGELOG.md` — user-facing changes by version.
- `.env.example` — placeholders only.
- Database migrations and seed data for development only.
- Automated tests for critical user journeys.

At the end of each milestone, provide a concise report with:
- what was actually implemented;
- files/modules changed;
- commands executed and their results;
- tests passed/failed;
- platform(s) actually verified;
- incomplete features and blockers;
- next milestone and risks.

Do not report a platform as tested if only a type check or desktop build was run. State whether it was verified in a browser, emulator, or physical device.

---

## 18. Explicit Non-Goals and Things Not to Do

- Do not clone Elmore, Adobe Acrobat, Foxit, or any other product's branding or exact screen layouts.
- Do not build a marketing website before the reader and library work.
- Do not prioritize flashy animation over PDF rendering, annotation correctness, and persistence.
- Do not use remote upload for OCR by default.
- Do not request broad Google Drive/OneDrive permissions unnecessarily.
- Do not flatten every annotation automatically; preserve editable annotation data.
- Do not silently overwrite the source PDF.
- Do not call a PDF image overlay “secure redaction.”
- Do not claim end-to-end encryption without a real key-management design.
- Do not say every PDF feature is supported; list known limitations by format/operation.
- Do not introduce paid APIs or services without documenting cost, quota, lock-in, and a fallback.
- Do not expose secrets or personal document content in logs, screenshots, crash reports, or sample fixtures.

---

## 19. Technical Reference Links

Use these official sources as starting points. Re-check them before implementation because SDK behavior, package versions, policies, and quotas can change.

- Tauri 2 platform overview: https://v2.tauri.app/
- Tauri development and mobile workflow: https://v2.tauri.app/develop/
- Tauri prerequisites and Android setup: https://v2.tauri.app/start/prerequisites/
- Tauri CLI Android build commands: https://v2.tauri.app/reference/cli/
- Mozilla PDF.js project: https://github.com/mozilla/pdf.js
- Supabase Auth: https://supabase.com/docs/guides/auth
- Supabase Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase production security checklist: https://supabase.com/docs/guides/security/production-checklist
- Google Drive API overview: https://developers.google.com/workspace/drive/api/guides/about-sdk
- Google Drive API scopes: https://developers.google.com/workspace/drive/api/guides/api-specific-auth
- Microsoft Graph / OneDrive files: https://learn.microsoft.com/en-us/graph/api/resources/onedrive?view=graph-rest-1.0
- Tesseract.js project and scope: https://github.com/naptha/tesseract.js

### Research notes for the coding agent
- Tauri 2 supports mobile workflows, but platform plugin compatibility must be checked individually.
- PDF.js is a web-standards-based PDF rendering/parsing project; test its behavior in the exact WebView versions used by target platforms.
- Supabase supports social authentication and integrates with Postgres authorization; RLS must still be designed and enabled for every exposed user-owned table.
- Google Drive integration requires OAuth and appropriately scoped access; request the narrowest scope that supports the required workflow.
- Microsoft Graph is the supported API family for OneDrive and SharePoint file operations.
- Tesseract.js is an OCR engine wrapper, not a PDF parser. A PDF-to-image/rendering step is required before OCR in a browser pipeline.

---

## 20. Final Product Standard

SaumoRead should feel like a product people can trust with their study materials and important documents. The winning experience is not the number of buttons on the toolbar. It is the combination of:

- beautiful, calm reading;
- accurate and durable annotations;
- effortless organization;
- genuine offline capability;
- transparent, recoverable synchronization;
- dependable PDF operations;
- clear privacy and security;
- consistent quality across devices.

**Build the reliable reading core first. Make every advanced feature earn its place through correctness, performance, and user trust.**
