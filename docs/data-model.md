# Data model

The web release has one IndexedDB object store, `documents`, keyed by stable UUID `id`.

| Field | Meaning |
| --- | --- |
| `id` | Stable browser-local document ID |
| `name`, `size` | Imported filename and byte count |
| `addedAt`, `lastOpenedAt` | Local timestamps in milliseconds |
| `pageCount`, `page` | Known total pages and last reading page |
| `favorite` | Local favorite flag |
| `collection` | Name of the assigned built-in collection, or empty |
| `bookmarks` | Optional array of 1-based page numbers |
| `sourcePath`, `sourceModifiedAt` | Relative path and modification timestamp for a watched-folder file |
| `file` | Imported PDF Blob |

The `settings` object store holds the selected folder handle under the `watched-folder` key. The app checks access before every scan.

The record is written as a single IndexedDB value so the document metadata and browser-managed bytes are updated together. Schema version 2 added the settings store with an upgrade path from version 1. This is local browser data, not a server schema.
