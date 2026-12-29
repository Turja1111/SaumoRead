# Sync design status

No sync is implemented or implied by the UI. The web release keeps records in browser IndexedDB on the current device.

The product brief's future sync direction is local write first, then a durable outbox, idempotent uploads, cursor-based pull, checksum-verified file downloads, and explicit conflict resolution. Before enabling any provider, implement server authorization policies, private storage rules, secure token handling, retries, conflict recovery, and tests. Never label local-only records as synced.
