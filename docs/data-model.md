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
| `file` | Imported PDF Blob |

The record is written as a single IndexedDB value so the document metadata and browser-managed bytes are updated together. There is no migration framework yet; schema version 1 creates the store. New store changes must increase the IndexedDB version and include an upgrade path. This is local browser data, not a server schema.
