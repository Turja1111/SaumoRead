# Verification guide

## Automated commands

```bash
npm run build
```

## Manual browser checks

1. Open the app with an empty browser profile. Confirm the empty state is clear and no example files appear.
2. Import a valid text PDF and a multi-page PDF. Confirm names and file sizes appear.
3. Import a renamed non-PDF file. Confirm it is rejected by signature validation.
4. Open a PDF, navigate pages, change zoom, reload the app, and reopen it. Confirm reading progress was retained.
5. Add and remove a page bookmark and favorite, reload, and confirm both persist.
6. Search a phrase that exists in selectable PDF text and a phrase that does not. Confirm matching pages are shown or the no-match message appears.
7. Assign a document to a collection, filter by that collection, and remove the assignment.
8. Remove an item from the library and confirm it no longer appears.
9. Test a malformed or encrypted file and confirm the app shows an error without claiming it opened.
10. Test at desktop and narrow viewport sizes, including keyboard focus and file-picker cancellation.
11. In Edge/Chrome, choose a folder with PDFs at its root and in nested subfolders. Confirm the library and status count.
12. Add a PDF while the app is open. Confirm it appears after a rescan. Change an existing PDF and confirm its local copy refreshes.
13. Export rotated, extracted, removed, reordered, and merged PDFs. Check outputs in a separate viewer and confirm source files stay unchanged.
14. Build and preview the production app, install it from Edge/Chrome, and launch it from the Windows shortcut after the first load.

Web builds do not establish Windows or Android compatibility. Native target validation remains future work.
