import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDownWideNarrow, ArrowLeft, Bookmark, BookOpen, Check, ChevronLeft, ChevronRight, Clock3, FilePlus2, FileText, Folder, FolderSync, Grid2X2, Heart, House, Library, List, MoreHorizontal, Pencil, Search, Settings2, X, ZoomIn, ZoomOut } from 'lucide-react'
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { allDocuments, formatSize, getFolderHandle, getFolderPath, removeDocument, saveDocument, saveFolderHandle, saveFolderPath, syncFolder, syncFolderFiles } from './storage'
import type { DirectoryHandle, FolderPdf, LibraryDocument } from './storage'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
type View = 'home' | 'library' | 'favorites' | 'collections'

const collections = [{ name: 'Reading list', color: 'moss', count: 0 }, { name: 'Research', color: 'blue', count: 0 }, { name: 'Personal', color: 'gold', count: 0 }]

export default function App() {
  const [documents, setDocuments] = useState<LibraryDocument[]>([])
  const [view, setView] = useState<View>('home')
  const [opened, setOpened] = useState<LibraryDocument | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All documents')
  const [grid, setGrid] = useState(true)
  const [page, setPage] = useState(1)
  const [pageCount, setPageCount] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [pdfError, setPdfError] = useState('')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [searchHits, setSearchHits] = useState<number[]>([])
  const [folderHandle, setFolderHandle] = useState<DirectoryHandle | null>(null)
  const [desktopFolderPath, setDesktopFolderPath] = useState<string | null>(null)
  const [folderStatus, setFolderStatus] = useState('Folder not connected')
  const [editOpen, setEditOpen] = useState(false)
  const [pageOrder, setPageOrder] = useState('')
  const [pageRange, setPageRange] = useState('')
  const [installReady, setInstallReady] = useState(false)
  const [updateStatus, setUpdateStatus] = useState('idle')
  const [updateMessage, setUpdateMessage] = useState('')
  const [updatePercent, setUpdatePercent] = useState(0)
  const fileRef = useRef<HTMLInputElement>(null)
  const mergeRef = useRef<HTMLInputElement>(null)
  const installPrompt = useRef<Event | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pdfRef = useRef<pdfjs.PDFDocumentProxy | null>(null)

  const refresh = useCallback(async () => setDocuments(await allDocuments()), [])
  useEffect(() => {
    void refresh()
    void getFolderPath().then(path => {
      if (path && window.saumoDesktop) setDesktopFolderPath(path)
      else void getFolderHandle().then(handle => { if (handle) setFolderHandle(handle) })
    }).catch(() => setFolderStatus('Folder settings unavailable'))
  }, [refresh])
  useEffect(() => { if (toast) { const timer = window.setTimeout(() => setToast(''), 2800); return () => window.clearTimeout(timer) } }, [toast])

  const scanFolder = useCallback(async (handle: DirectoryHandle, announce = false) => {
    try {
      const permission = await handle.queryPermission({ mode: 'read' })
      if (permission !== 'granted') { setFolderStatus('Reconnect folder access'); return }
      const result = await syncFolder(handle)
      await refresh()
      setFolderStatus(`${result.total} PDFs · checked just now`)
      if (announce && (result.added || result.updated)) setToast(`${result.added} added · ${result.updated} updated from folder`)
    } catch { setFolderStatus('Folder unavailable · reconnect to resume') }
  }, [refresh])

  const scanDesktopFolder = useCallback(async (path: string, announce = false) => {
    const desktop = window.saumoDesktop
    if (!desktop) return
    try {
      const files = await desktop.scanFolder(path)
      const current = await allDocuments()
      let added = 0
      let updated = 0
      for (const item of files) {
        const prior = current.find(document => document.sourcePath === item.sourcePath)
        if (prior && prior.size === item.size && prior.sourceModifiedAt === item.modifiedAt) continue
        const bytes = await desktop.readFolderFile(path, item.sourcePath)
        const entry: FolderPdf = { sourcePath: item.sourcePath, name: item.name, modifiedAt: item.modifiedAt, file: new Blob([bytes as BlobPart], { type: 'application/pdf' }) }
        const result = await syncFolderFiles([entry])
        added += result.added
        updated += result.updated
      }
      await refresh()
      setFolderStatus(`${files.length} PDFs · folder watcher active`)
      if (announce && (added || updated)) setToast(`${added} added · ${updated} updated from folder`)
    } catch { setFolderStatus('Folder unavailable · choose it again') }
  }, [refresh])

  useEffect(() => {
    if (!folderHandle) return
    void scanFolder(folderHandle)
    const timer = window.setInterval(() => void scanFolder(folderHandle, true), 10000)
    const onFocus = () => void scanFolder(folderHandle, true)
    window.addEventListener('focus', onFocus)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', onFocus) }
  }, [folderHandle, scanFolder])

  useEffect(() => {
    const desktop = window.saumoDesktop
    if (!desktop || !desktopFolderPath) return
    void desktop.watchFolder(desktopFolderPath)
    void scanDesktopFolder(desktopFolderPath)
    const stopChanged = desktop.onFolderChanged(() => void scanDesktopFolder(desktopFolderPath, true))
    const stopError = desktop.onFolderError(() => setFolderStatus('Folder watcher stopped · choose folder again'))
    return () => { stopChanged(); stopError() }
  }, [desktopFolderPath, scanDesktopFolder])

  useEffect(() => {
    const listener = (event: Event) => { event.preventDefault(); installPrompt.current = event; setInstallReady(true) }
    window.addEventListener('beforeinstallprompt', listener)
    return () => window.removeEventListener('beforeinstallprompt', listener)
  }, [])

  useEffect(() => {
    const desktop = window.saumoDesktop
    if (!desktop) return
    return desktop.onUpdateStatus(details => {
      setUpdateStatus(details.status)
      setUpdateMessage(details.message || '')
      if (typeof details.percent === 'number') setUpdatePercent(details.percent)
    })
  }, [])

  const filtered = useMemo(() => {
    const source = view === 'favorites' ? documents.filter(d => d.favorite) : documents
    return source.filter(d => d.name.toLowerCase().includes(query.toLowerCase()) && (filter === 'All documents' || d.collection === filter))
  }, [documents, filter, query, view])

  const renderPage = useCallback(async (doc: pdfjs.PDFDocumentProxy, pageNumber: number, scale: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const pdfPage = await doc.getPage(pageNumber)
    const viewport = pdfPage.getViewport({ scale })
    const context = canvas.getContext('2d')
    if (!context) return
    canvas.width = viewport.width
    canvas.height = viewport.height
    await pdfPage.render({ canvas, canvasContext: context, viewport }).promise
  }, [])

  const openDocument = async (document: LibraryDocument) => {
    setBusy(true); setPdfError(''); setPage(document.page || 1); setOpened(document)
    try {
      const pdf = await pdfjs.getDocument({ data: await document.file.arrayBuffer() }).promise
      pdfRef.current = pdf; setPageCount(pdf.numPages)
      await renderPage(pdf, Math.min(document.page || 1, pdf.numPages), zoom)
      const updated = { ...document, pageCount: pdf.numPages, lastOpenedAt: Date.now() }
      await saveDocument(updated); await refresh(); setOpened(updated)
    } catch { setPdfError('This PDF could not be opened. It may be encrypted or damaged. Your original file is still in your library.') }
    finally { setBusy(false) }
  }

  useEffect(() => { if (pdfRef.current && opened) void renderPage(pdfRef.current, page, zoom).catch(() => setPdfError('This page could not be rendered.')) }, [page, zoom, opened, renderPage])

  const importFiles = async (files: FileList | null) => {
    if (!files?.length) return
    let added = 0
    for (const file of Array.from(files)) {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) continue
      const bytes = new Uint8Array(await file.slice(0, 5).arrayBuffer())
      if (new TextDecoder().decode(bytes) !== '%PDF-') continue
      const document: LibraryDocument = { id: crypto.randomUUID(), name: file.name, size: file.size, addedAt: Date.now(), lastOpenedAt: Date.now(), pageCount: 0, page: 1, favorite: false, collection: '', bookmarks: [], file }
      await saveDocument(document); added++
    }
    await refresh(); setView('library'); setToast(added ? `${added} ${added === 1 ? 'document' : 'documents'} added to your library` : 'No valid PDF files found')
  }

  const leaveReader = async () => {
    if (opened) { await saveDocument({ ...opened, page, lastOpenedAt: Date.now() }); await refresh() }
    pdfRef.current = null; setOpened(null); setPdfError('')
  }

  const toggleFavorite = async (document: LibraryDocument) => { await saveDocument({ ...document, favorite: !document.favorite }); await refresh(); setToast(document.favorite ? 'Removed from favorites' : 'Saved to favorites') }
  const chooseCollection = async (document: LibraryDocument, collection: string) => { await saveDocument({ ...document, collection }); await refresh(); setToast(collection ? `Added to ${collection}` : 'Removed from collection') }
  const runSearch = async () => {
    const pdf = pdfRef.current; if (!pdf || !searchText.trim()) return
    setBusy(true); const found: number[] = []
    try { for (let i = 1; i <= pdf.numPages; i++) { const content = await (await pdf.getPage(i)).getTextContent(); if (content.items.some(item => 'str' in item && item.str.toLowerCase().includes(searchText.toLowerCase()))) found.push(i) } setSearchHits(found); if (found[0]) setPage(found[0]); if (!found.length) setToast('No matches in selectable PDF text') }
    finally { setBusy(false) }
  }

  const selectFolder = async () => {
    if (window.saumoDesktop) {
      try {
        const selected = await window.saumoDesktop.chooseFolder()
        if (!selected) return
        await saveFolderHandle(null)
        await saveFolderPath(selected.path)
        setFolderHandle(null)
        setDesktopFolderPath(selected.path)
        setFolderStatus(`${selected.files.length} PDFs · indexing folder`)
      } catch { setToast('Folder could not be opened. Choose it again.') }
      return
    }
    const picker = (window as Window & { showDirectoryPicker?: (options: { id: string; mode: 'read' }) => Promise<DirectoryHandle> }).showDirectoryPicker
    if (!picker) { setToast('Folder monitoring needs Microsoft Edge or Google Chrome.'); return }
    try {
      const handle = await picker({ id: 'saumoread-library', mode: 'read' })
      await saveFolderHandle(handle)
      await saveFolderPath(null)
      setFolderHandle(handle)
      setDesktopFolderPath(null)
      await scanFolder(handle, true)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setToast('Folder access could not be opened. Please choose it again.')
    }
  }

  const downloadEditedPdf = (bytes: Uint8Array, fileName: string) => {
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = fileName
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1500)
  }

  const exportEdit = async (operation: 'rotate' | 'delete' | 'extract' | 'reorder' | 'merge', mergeFiles?: FileList | null) => {
    if (!opened) return
    setBusy(true)
    try {
      const { degrees, PDFDocument } = await import('pdf-lib')
      const source = await PDFDocument.load(await opened.file.arrayBuffer())
      const total = source.getPageCount()
      let output: Awaited<ReturnType<typeof PDFDocument.create>>
      if (operation === 'rotate') {
        source.getPage(page - 1).setRotation(degrees((source.getPage(page - 1).getRotation().angle + 90) % 360))
        output = source
      } else if (operation === 'delete') {
        if (total <= 1) throw new Error('A PDF needs at least one page. Extract a copy instead.')
        source.removePage(page - 1); output = source
      } else if (operation === 'extract') {
        const indexes = parsePageSelection(pageRange, total)
        output = await PDFDocument.create()
        for (const copied of await output.copyPages(source, indexes)) output.addPage(copied)
      } else if (operation === 'reorder') {
        const order = pageOrder.split(',').map(value => Number(value.trim()))
        if (order.length !== total || new Set(order).size !== total || order.some(value => !Number.isInteger(value) || value < 1 || value > total)) throw new Error(`Enter every page number once, separated by commas. This document has ${total} pages.`)
        output = await PDFDocument.create()
        for (const copied of await output.copyPages(source, order.map(value => value - 1))) output.addPage(copied)
      } else {
        if (!mergeFiles?.length) { mergeRef.current?.click(); return }
        output = await PDFDocument.create()
        for (const input of [opened.file, ...Array.from(mergeFiles)]) {
          const other = await PDFDocument.load(await input.arrayBuffer())
          for (const copied of await output.copyPages(other, other.getPageIndices())) output.addPage(copied)
        }
      }
      const bytes = await output.save()
      const suffix = operation === 'rotate' ? 'rotated' : operation === 'delete' ? 'page-removed' : operation === 'extract' ? 'extracted' : operation === 'reorder' ? 'reordered' : 'merged'
      downloadEditedPdf(bytes, `${opened.name.replace(/\.pdf$/i, '')}-${suffix}.pdf`)
      setEditOpen(false)
      setToast('Edited PDF copy exported. Your library source is unchanged.')
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not edit this PDF. It may be encrypted or damaged.')
    } finally { setBusy(false) }
  }

  const installApp = async () => {
    if (window.saumoDesktop) { setToast('SaumoRead is installed as a Windows desktop app.'); return }
    const prompt = installPrompt.current as (Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }) | null
    if (!prompt) { setToast('In Edge, use ⋯ → Apps → Install SaumoRead.'); return }
    await prompt.prompt()
    const choice = await prompt.userChoice
    if (choice.outcome === 'accepted') setToast('SaumoRead is being installed on this PC.')
    installPrompt.current = null; setInstallReady(false)
  }

  const checkUpdates = async () => {
    const desktop = window.saumoDesktop
    if (!desktop) { await installApp(); return }
    setUpdateStatus('checking'); setUpdateMessage('Checking GitHub for updates…')
    try {
      const result = await desktop.checkForUpdates()
      if (result.status === 'development') { setUpdateStatus('development'); setUpdateMessage(result.message || 'Updates are available in the installed app.'); return }
      setUpdateStatus(result.status)
    } catch (error) {
      setUpdateStatus('error'); setUpdateMessage(error instanceof Error ? error.message : 'Update check failed.')
    }
  }

  const downloadUpdate = async () => {
    try { setUpdateStatus('downloading'); await window.saumoDesktop?.downloadUpdate() }
    catch (error) { setUpdateStatus('error'); setUpdateMessage(error instanceof Error ? error.message : 'Could not download the update.') }
  }

  const installUpdate = async () => { await window.saumoDesktop?.installUpdate() }

  function parsePageSelection(value: string, total: number): number[] {
    const indexes = new Set<number>()
    for (const item of value.split(',').map(part => part.trim()).filter(Boolean)) {
      const match = item.match(/^(\d+)(?:\s*-\s*(\d+))?$/)
      if (!match) throw new Error('Use page numbers like 1, 3-5, 8.')
      const start = Number(match[1]); const end = Number(match[2] || match[1])
      if (start < 1 || end < start || end > total) throw new Error(`Page ranges must be between 1 and ${total}.`)
      for (let index = start; index <= end; index++) indexes.add(index - 1)
    }
    if (!indexes.size) throw new Error('Enter the pages you want to extract.')
    return [...indexes].sort((a, b) => a - b)
  }

  const continueReading = documents[0]
  const title = view === 'home' ? 'A little more room to think.' : view === 'favorites' ? 'Your favorites' : view === 'collections' ? 'Collections' : 'Your library'

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#home" onClick={e => { e.preventDefault(); setView('home'); void leaveReaderIfNeeded() }}><span className="brand-mark"><BookOpen size={19}/></span><span>saumo<span className="brand-read">read</span></span></a>
      <button className="import-button" onClick={() => fileRef.current?.click()}><FilePlus2 size={17}/> Import PDF <span className="plus">+</span></button>
      <button className="folder-pick-button" onClick={() => void selectFolder()}><FolderSync size={15}/><span>Sync a folder</span></button>
      {(folderHandle || desktopFolderPath) && <button className="folder-status" title="Rescan selected folder" onClick={() => desktopFolderPath ? void scanDesktopFolder(desktopFolderPath, true) : folderHandle && void scanFolder(folderHandle, true)}><span className="folder-status-dot"/><span>{folderStatus}</span></button>}
      <div className="nav-label">WORKSPACE</div>
      <nav className="nav-list">
        <NavItem icon={<House/>} label="Home" active={view === 'home'} onClick={() => { void leaveReader(); setView('home') }}/>
        <NavItem icon={<Library/>} label="All documents" active={view === 'library'} onClick={() => { void leaveReader(); setView('library') }} count={documents.length}/>
        <NavItem icon={<Clock3/>} label="Recent" onClick={() => { void leaveReader(); setView('library') }}/>
        <NavItem icon={<Heart/>} label="Favorites" active={view === 'favorites'} onClick={() => { void leaveReader(); setView('favorites') }}/>
        <NavItem icon={<Folder/>} label="Collections" active={view === 'collections'} onClick={() => { void leaveReader(); setView('collections') }}/>
      </nav>
      <div className="sidebar-section"><div className="nav-label">YOUR COLLECTIONS <button className="tiny-plus" onClick={() => setToast('Choose a document to add it to a collection')}>+</button></div>{collections.map(c => <button className="collection-link" key={c.name} onClick={() => { setFilter(c.name); setView('library'); void leaveReader() }}><span className={`collection-dot ${c.color}`}/>{c.name}<span className="collection-count">{documents.filter(d => d.collection === c.name).length || ''}</span></button>)}</div>
      <div className="sidebar-bottom"><div className="local-card"><span className="local-icon"><Check size={13}/></span><div><b>Stored on this device</b><span>Your library is private & local</span></div></div><button className="settings-link" onClick={() => void checkUpdates()}><Settings2 size={17}/> {window.saumoDesktop ? 'Check for updates' : installReady ? 'Install SaumoRead' : 'Install app'}</button><div className="profile"><div className="avatar">S</div><div><b>Saumik</b><span>Personal library</span></div><MoreHorizontal size={18}/></div></div>
    </aside>

    <main className="main-area">
      {opened ? <section className="reader-view">
        <header className="reader-top"><button className="back-button" onClick={() => void leaveReader()}><ArrowLeft size={17}/><span>Library</span></button><div className="reader-doc-title"><FileText size={16}/><span>{opened.name}</span></div><div className="reader-actions"><button className="edit-pdf-button" onClick={() => setEditOpen(true)}><Pencil size={14}/><span>Edit PDF</span></button><button className={`icon-button ${opened.favorite ? 'is-favorite' : ''}`} title="Favorite" onClick={() => void toggleFavorite(opened)}><Heart size={17} fill={opened.favorite ? 'currentColor' : 'none'}/></button><button className="icon-button" title="Find in document" onClick={() => setSearchOpen(!searchOpen)}><Search size={17}/></button><button className={`icon-button ${(opened.bookmarks || []).includes(page) ? 'is-favorite' : ''}`} title="Bookmark page" onClick={async () => { const bookmarks = opened.bookmarks || []; const updated = { ...opened, bookmarks: bookmarks.includes(page) ? bookmarks.filter(p => p !== page) : [...bookmarks, page] }; setOpened(updated); await saveDocument(updated); setToast(bookmarks.includes(page) ? `Removed bookmark from page ${page}` : `Bookmarked page ${page}`) }}><Bookmark size={17} fill={(opened.bookmarks || []).includes(page) ? 'currentColor' : 'none'}/></button></div></header>
        {searchOpen && <div className="reader-search"><Search size={16}/><input autoFocus placeholder="Find in this document…" value={searchText} onChange={e => setSearchText(e.target.value)} onKeyDown={e => e.key === 'Enter' && void runSearch()}/><span>{searchHits.length ? `${searchHits.length} page${searchHits.length === 1 ? '' : 's'} found` : 'Text search'}</span><button onClick={() => void runSearch()}>Find</button><button className="icon-button" onClick={() => setSearchOpen(false)}><X size={16}/></button></div>}
        <div className="reader-body"><div className="reader-canvas-wrap">{busy && <div className="canvas-loading"><span className="spinner"/>Opening document…</div>}{pdfError ? <div className="reader-error"><FileText size={32}/><b>Unable to open this document</b><p>{pdfError}</p></div> : <canvas ref={canvasRef} className="pdf-canvas"/>}</div></div>
        <footer className="reader-footer"><div className="footer-left"><button className="icon-button" title="Zoom out" onClick={() => setZoom(v => Math.max(.5, v - .1))}><ZoomOut size={16}/></button><span>{Math.round(zoom * 100)}%</span><button className="icon-button" title="Zoom in" onClick={() => setZoom(v => Math.min(2.1, v + .1))}><ZoomIn size={16}/></button></div><div className="page-controls"><button className="icon-button" disabled={page <= 1} onClick={() => setPage(v => Math.max(1, v - 1))}><ChevronLeft size={17}/></button><span>Page <input aria-label="Page number" value={page} onChange={e => setPage(Math.max(1, Math.min(pageCount || 1, Number(e.target.value) || 1)))}/> of {pageCount || '—'}</span><button className="icon-button" disabled={page >= pageCount} onClick={() => setPage(v => Math.min(pageCount, v + 1))}><ChevronRight size={17}/></button></div><div className="footer-right"><span className="save-indicator"><span/> Progress saved</span></div></footer>
      </section> : <>
        <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <b>{view === 'home' ? 'Home' : view === 'favorites' ? 'Favorites' : view === 'collections' ? 'Collections' : 'Library'}</b></div><div className="top-actions"><button className="top-search" onClick={() => document.getElementById('library-search')?.focus()}><Search size={15}/><span>Search your library</span><kbd>⌘ K</kbd></button><div className="top-avatar">S</div></div></header>
        <div className="content-scroll"><div className="page-heading"><div><div className="eyebrow">YOUR PERSONAL READING SPACE</div><h1>{title}</h1><p>{view === 'home' ? 'Pick up where you left off, or make space for something new.' : view === 'library' ? `${documents.length} ${documents.length === 1 ? 'document' : 'documents'} in your library` : view === 'favorites' ? 'The documents you want close at hand.' : 'A thoughtful place for every topic.'}</p></div><div className="heading-buttons"><button className="folder-heading-button" onClick={() => void selectFolder()}><FolderSync size={15}/> Add folder</button><button className="primary-button" onClick={() => fileRef.current?.click()}><FilePlus2 size={16}/> Add a document</button></div></div>
        {view === 'home' && <>
          {continueReading ? <section className="continue-card"><div className="continue-copy"><div className="section-kicker"><span className="live-dot"/> PICK UP WHERE YOU LEFT OFF</div><h2>{continueReading.name.replace(/\.pdf$/i, '')}</h2><p>Continue your reading journey right where you left it.</p><div className="continue-meta"><span><FileText size={14}/>{continueReading.pageCount || '—'} pages</span><span><Bookmark size={14}/>Page {continueReading.page || 1}</span></div><button className="continue-button" onClick={() => void openDocument(continueReading)}>Continue reading <ChevronRight size={16}/></button></div><div className="continue-art"><div className="art-glow"/><div className="book-shape"><div className="book-ridge"/><div className="book-title">{continueReading.name.replace(/\.pdf$/i, '').slice(0, 30)}</div><div className="book-lines"><i/><i/><i/><i/></div></div><div className="art-spark spark-one">✳</div><div className="art-spark spark-two">✦</div><div className="art-page">{continueReading.page || 1}</div></div></section> : <section className="welcome-card"><div className="welcome-symbol"><BookOpen size={24}/></div><div><h2>Your next good read starts here.</h2><p>Import a PDF and it will be saved privately on this device.</p></div><button className="continue-button" onClick={() => fileRef.current?.click()}>Import your first PDF <ChevronRight size={16}/></button><div className="welcome-spark">✦</div></section>}
          <section className="collections-section"><div className="section-header"><div><div className="eyebrow">A PLACE FOR EVERYTHING</div><h2>Your collections</h2></div><button className="text-button" onClick={() => setView('collections')}>View all <ChevronRight size={15}/></button></div><div className="collection-cards">{collections.map((c, i) => <button className="collection-card" key={c.name} onClick={() => { setFilter(c.name); setView('library') }}><span className={`collection-card-icon ${c.color}`}><Folder size={19}/></span><span className="collection-card-name">{c.name}</span><span className="collection-card-count">{documents.filter(d => d.collection === c.name).length} documents</span><span className="collection-card-arrow"><ChevronRight size={16}/></span><div className={`collection-decoration dec-${i}`}/></button>)}</div></section>
        </>}
        {view !== 'home' && view === 'collections' && <div className="collection-cards collections-page">{collections.map((c, i) => <button className="collection-card" key={c.name} onClick={() => { setFilter(c.name); setView('library') }}><span className={`collection-card-icon ${c.color}`}><Folder size={19}/></span><span className="collection-card-name">{c.name}</span><span className="collection-card-count">{documents.filter(d => d.collection === c.name).length} documents</span><span className="collection-card-arrow"><ChevronRight size={16}/></span><div className={`collection-decoration dec-${i}`}/></button>)}</div>}
        {(view === 'library' || view === 'favorites' || (view === 'home' && documents.length > 0)) && <section className="library-section"><div className="section-header"><div><div className="eyebrow">{view === 'home' ? 'RECENTLY IN YOUR LIBRARY' : 'YOUR DOCUMENTS'}</div><h2>{view === 'home' ? 'Recently opened' : view === 'favorites' ? 'Saved for later' : 'All documents'} <span className="heading-count">{view === 'home' ? Math.min(documents.length, 4) : filtered.length}</span></h2></div>{view === 'home' && <button className="text-button" onClick={() => setView('library')}>View all <ChevronRight size={15}/></button>}</div>
          {view !== 'home' && <div className="library-toolbar"><label className="library-search"><Search size={15}/><input id="library-search" placeholder="Search by name…" value={query} onChange={e => setQuery(e.target.value)}/><kbd>⌘ F</kbd></label><button className="filter-button" onClick={() => setFilter(filter === 'All documents' ? 'Reading list' : 'All documents')}><ArrowDownWideNarrow size={15}/>{filter}</button><div className="view-toggle"><button className={grid ? 'selected' : ''} onClick={() => setGrid(true)}><Grid2X2 size={15}/></button><button className={!grid ? 'selected' : ''} onClick={() => setGrid(false)}><List size={16}/></button></div></div>}
          {filtered.length ? <div className={grid ? 'document-grid' : 'document-list'}>{(view === 'home' ? documents.slice(0, 4) : filtered).map(doc => <DocumentCard key={doc.id} document={doc} grid={grid} onOpen={() => void openDocument(doc)} onFavorite={() => void toggleFavorite(doc)} onCollection={() => void chooseCollection(doc, doc.collection ? '' : 'Reading list')} onRemove={async () => { await removeDocument(doc.id); await refresh(); setToast('Removed from this library') }}/>)}</div> : <div className="empty-state"><span><FileText size={22}/></span><b>{view === 'favorites' ? 'Nothing saved yet' : 'Your library is ready for a first document'}</b><p>Import a PDF to keep your reading organized here.</p><button className="outline-button" onClick={() => fileRef.current?.click()}><FilePlus2 size={15}/> Import a PDF</button></div>}
        </section>}
        <footer className="page-footer"><span>Made for the way you read.</span><span><span className="privacy-dot"/> Everything stays on this device</span></footer>
        </div>
      </>}
    </main>
    <input ref={fileRef} className="hidden-input" type="file" accept="application/pdf,.pdf" multiple onChange={e => { void importFiles(e.target.files); e.currentTarget.value = '' }}/>
    <input ref={mergeRef} className="hidden-input" type="file" accept="application/pdf,.pdf" multiple onChange={e => { void exportEdit('merge', e.target.files); e.currentTarget.value = '' }}/>
    {editOpen && opened && <div className="modal-shade" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setEditOpen(false) }}><section className="edit-modal" role="dialog" aria-modal="true" aria-labelledby="edit-title"><div className="edit-modal-head"><div><div className="eyebrow">SAFE PDF WORKSPACE</div><h2 id="edit-title">Edit pages</h2></div><button className="icon-button" aria-label="Close" onClick={() => setEditOpen(false)}><X size={18}/></button></div><p className="edit-modal-intro">Every action exports a new PDF copy. Your library file stays unchanged.</p><div className="edit-tool-grid"><button className="edit-tool" onClick={() => void exportEdit('rotate')}><span className="edit-tool-icon">↻</span><b>Rotate this page</b><small>Turn page {page} clockwise</small></button><button className="edit-tool" onClick={() => void exportEdit('delete')}><span className="edit-tool-icon">−</span><b>Remove this page</b><small>Export a copy without page {page}</small></button><button className="edit-tool" onClick={() => mergeRef.current?.click()}><span className="edit-tool-icon">＋</span><b>Merge PDFs</b><small>Choose more PDFs to combine</small></button></div><label className="edit-field"><span>Extract pages</span><input placeholder="Example: 1, 3-5, 8" value={pageRange} onChange={e => setPageRange(e.target.value)}/><button onClick={() => void exportEdit('extract')}>Export selected pages</button></label><label className="edit-field"><span>Reorder all pages</span><input placeholder={`Example: 2,1,3 (all ${pageCount} pages)`} value={pageOrder} onChange={e => setPageOrder(e.target.value)}/><button onClick={() => void exportEdit('reorder')}>Export reordered PDF</button></label><div className="edit-modal-note"><FileText size={15}/><span>Page operations use a local PDF library. Some advanced PDF features like forms, links, or embedded files may not survive a transformed export.</span></div></section></div>}
    {updateStatus !== 'idle' && <div className="update-notice" role="status"><div className="update-notice-copy"><b>{updateStatus === 'checking' ? 'Checking for updates' : updateStatus === 'available' ? 'Update available' : updateStatus === 'downloading' ? 'Downloading update' : updateStatus === 'downloaded' ? 'Ready to update' : updateStatus === 'current' ? 'You’re up to date' : updateStatus === 'development' ? 'Development build' : 'Update check failed'}</b><span>{updateMessage}</span>{updateStatus === 'downloading' && <div className="update-progress"><i style={{ width: `${updatePercent}%` }}/></div>}</div>{updateStatus === 'available' && <button onClick={() => void downloadUpdate()}>Download</button>}{updateStatus === 'downloaded' && <button onClick={() => void installUpdate()}>Restart & update</button>}{updateStatus === 'error' && <button onClick={() => void checkUpdates()}>Retry</button>}<button className="update-close" aria-label="Dismiss" onClick={() => setUpdateStatus('idle')}><X size={15}/></button></div>}
    {toast && <div className="toast"><Check size={15}/>{toast}<button onClick={() => setToast('')}><X size={14}/></button></div>}
  </div>

  async function leaveReaderIfNeeded() { if (opened) await leaveDocument() }
  async function leaveDocument() { await leaveReader() }
}

function NavItem({ icon, label, active, count, onClick }: { icon: React.ReactNode; label: string; active?: boolean; count?: number; onClick: () => void }) { return <button className={`nav-item ${active ? 'active' : ''}`} onClick={onClick}><span className="nav-icon">{icon}</span><span>{label}</span>{count ? <span className="nav-count">{count}</span> : null}</button> }

function DocumentCard({ document, grid, onOpen, onFavorite, onCollection, onRemove }: { document: LibraryDocument; grid: boolean; onOpen: () => void; onFavorite: () => void; onCollection: () => void; onRemove: () => void }) {
  const [menu, setMenu] = useState(false)
  return <article className={`document-card ${grid ? '' : 'list-card'}`}><button className="document-open" onClick={onOpen}><div className={`document-cover cover-${Math.abs(document.name.length % 4)}`}><div className="cover-sheet"><span className="cover-brand"><BookOpen size={11}/> SAUMOREAD</span><span className="cover-lines"><i/><i/><i/><i/><i/></span><span className="cover-page">{document.pageCount || 'PDF'}</span></div><span className="pdf-chip">PDF</span></div><span className="doc-name">{document.name}</span><span className="doc-meta">{formatSize(document.size)} <i/> {document.pageCount ? `${document.pageCount} pages` : 'PDF document'}</span><span className="progress-track"><span style={{ width: document.pageCount ? `${Math.max(8, (document.page / document.pageCount) * 100)}%` : '5%' }}/></span><span className="progress-label">{document.pageCount ? `Page ${document.page} of ${document.pageCount}` : 'Ready to read'}</span></button><button className={`card-favorite ${document.favorite ? 'is-favorite' : ''}`} title="Toggle favorite" onClick={onFavorite}><Heart size={15} fill={document.favorite ? 'currentColor' : 'none'}/></button><div className="card-menu-wrap"><button className="card-menu" title="Document options" onClick={() => setMenu(!menu)}><MoreHorizontal size={17}/></button>{menu && <div className="card-menu-pop"><button onClick={() => { onCollection(); setMenu(false) }}>{document.collection ? 'Remove from collection' : 'Add to Reading list'}</button><button className="danger" onClick={() => { onRemove(); setMenu(false) }}>Remove from library</button></div>}</div><button className="document-open-overlay" aria-label={`Open ${document.name}`} onClick={onOpen}/></article>
}
