import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDownWideNarrow, ArrowLeft, Bookmark, BookOpen, Check, ChevronLeft, ChevronRight, Clock3, FilePlus2, FileText, Folder, Grid2X2, Heart, House, Library, List, MoreHorizontal, Search, Settings2, X, ZoomIn, ZoomOut } from 'lucide-react'
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { allDocuments, formatSize, removeDocument, saveDocument } from './storage'
import type { LibraryDocument } from './storage'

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
  const fileRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pdfRef = useRef<pdfjs.PDFDocumentProxy | null>(null)

  const refresh = useCallback(async () => setDocuments(await allDocuments()), [])
  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => { if (toast) { const timer = window.setTimeout(() => setToast(''), 2800); return () => window.clearTimeout(timer) } }, [toast])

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

  const continueReading = documents[0]
  const title = view === 'home' ? 'A little more room to think.' : view === 'favorites' ? 'Your favorites' : view === 'collections' ? 'Collections' : 'Your library'

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#home" onClick={e => { e.preventDefault(); setView('home'); void leaveReaderIfNeeded() }}><span className="brand-mark"><BookOpen size={19}/></span><span>saumo<span className="brand-read">read</span></span></a>
      <button className="import-button" onClick={() => fileRef.current?.click()}><FilePlus2 size={17}/> Import PDF <span className="plus">+</span></button>
      <div className="nav-label">WORKSPACE</div>
      <nav className="nav-list">
        <NavItem icon={<House/>} label="Home" active={view === 'home'} onClick={() => { void leaveReader(); setView('home') }}/>
        <NavItem icon={<Library/>} label="All documents" active={view === 'library'} onClick={() => { void leaveReader(); setView('library') }} count={documents.length}/>
        <NavItem icon={<Clock3/>} label="Recent" onClick={() => { void leaveReader(); setView('library') }}/>
        <NavItem icon={<Heart/>} label="Favorites" active={view === 'favorites'} onClick={() => { void leaveReader(); setView('favorites') }}/>
        <NavItem icon={<Folder/>} label="Collections" active={view === 'collections'} onClick={() => { void leaveReader(); setView('collections') }}/>
      </nav>
      <div className="sidebar-section"><div className="nav-label">YOUR COLLECTIONS <button className="tiny-plus" onClick={() => setToast('Choose a document to add it to a collection')}>+</button></div>{collections.map(c => <button className="collection-link" key={c.name} onClick={() => { setFilter(c.name); setView('library'); void leaveReader() }}><span className={`collection-dot ${c.color}`}/>{c.name}<span className="collection-count">{documents.filter(d => d.collection === c.name).length || ''}</span></button>)}</div>
      <div className="sidebar-bottom"><div className="local-card"><span className="local-icon"><Check size={13}/></span><div><b>Stored on this device</b><span>Your library is private & local</span></div></div><button className="settings-link" onClick={() => setToast('Your PDFs and library data stay in this browser.') }><Settings2 size={17}/> Settings</button><div className="profile"><div className="avatar">S</div><div><b>Saumik</b><span>Personal library</span></div><MoreHorizontal size={18}/></div></div>
    </aside>

    <main className="main-area">
      {opened ? <section className="reader-view">
        <header className="reader-top"><button className="back-button" onClick={() => void leaveReader()}><ArrowLeft size={17}/><span>Library</span></button><div className="reader-doc-title"><FileText size={16}/><span>{opened.name}</span></div><div className="reader-actions"><button className={`icon-button ${opened.favorite ? 'is-favorite' : ''}`} title="Favorite" onClick={() => void toggleFavorite(opened)}><Heart size={17} fill={opened.favorite ? 'currentColor' : 'none'}/></button><button className="icon-button" title="Find in document" onClick={() => setSearchOpen(!searchOpen)}><Search size={17}/></button><button className={`icon-button ${(opened.bookmarks || []).includes(page) ? 'is-favorite' : ''}`} title="Bookmark page" onClick={async () => { const bookmarks = opened.bookmarks || []; const updated = { ...opened, bookmarks: bookmarks.includes(page) ? bookmarks.filter(p => p !== page) : [...bookmarks, page] }; setOpened(updated); await saveDocument(updated); setToast(bookmarks.includes(page) ? `Removed bookmark from page ${page}` : `Bookmarked page ${page}`) }}><Bookmark size={17} fill={(opened.bookmarks || []).includes(page) ? 'currentColor' : 'none'}/></button></div></header>
        {searchOpen && <div className="reader-search"><Search size={16}/><input autoFocus placeholder="Find in this document…" value={searchText} onChange={e => setSearchText(e.target.value)} onKeyDown={e => e.key === 'Enter' && void runSearch()}/><span>{searchHits.length ? `${searchHits.length} page${searchHits.length === 1 ? '' : 's'} found` : 'Text search'}</span><button onClick={() => void runSearch()}>Find</button><button className="icon-button" onClick={() => setSearchOpen(false)}><X size={16}/></button></div>}
        <div className="reader-body"><div className="reader-canvas-wrap">{busy && <div className="canvas-loading"><span className="spinner"/>Opening document…</div>}{pdfError ? <div className="reader-error"><FileText size={32}/><b>Unable to open this document</b><p>{pdfError}</p></div> : <canvas ref={canvasRef} className="pdf-canvas"/>}</div></div>
        <footer className="reader-footer"><div className="footer-left"><button className="icon-button" title="Zoom out" onClick={() => setZoom(v => Math.max(.5, v - .1))}><ZoomOut size={16}/></button><span>{Math.round(zoom * 100)}%</span><button className="icon-button" title="Zoom in" onClick={() => setZoom(v => Math.min(2.1, v + .1))}><ZoomIn size={16}/></button></div><div className="page-controls"><button className="icon-button" disabled={page <= 1} onClick={() => setPage(v => Math.max(1, v - 1))}><ChevronLeft size={17}/></button><span>Page <input aria-label="Page number" value={page} onChange={e => setPage(Math.max(1, Math.min(pageCount || 1, Number(e.target.value) || 1)))}/> of {pageCount || '—'}</span><button className="icon-button" disabled={page >= pageCount} onClick={() => setPage(v => Math.min(pageCount, v + 1))}><ChevronRight size={17}/></button></div><div className="footer-right"><span className="save-indicator"><span/> Progress saved</span></div></footer>
      </section> : <>
        <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <b>{view === 'home' ? 'Home' : view === 'favorites' ? 'Favorites' : view === 'collections' ? 'Collections' : 'Library'}</b></div><div className="top-actions"><button className="top-search" onClick={() => document.getElementById('library-search')?.focus()}><Search size={15}/><span>Search your library</span><kbd>⌘ K</kbd></button><div className="top-avatar">S</div></div></header>
        <div className="content-scroll"><div className="page-heading"><div><div className="eyebrow">YOUR PERSONAL READING SPACE</div><h1>{title}</h1><p>{view === 'home' ? 'Pick up where you left off, or make space for something new.' : view === 'library' ? `${documents.length} ${documents.length === 1 ? 'document' : 'documents'} in your library` : view === 'favorites' ? 'The documents you want close at hand.' : 'A thoughtful place for every topic.'}</p></div><button className="primary-button" onClick={() => fileRef.current?.click()}><FilePlus2 size={16}/> Add a document</button></div>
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
