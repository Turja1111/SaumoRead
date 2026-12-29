const { app, BrowserWindow, dialog, ipcMain } = require('electron')
const { autoUpdater } = require('electron-updater')
const fs = require('node:fs/promises')
const nativeFs = require('node:fs')
const path = require('node:path')

let mainWindow
let folderWatcher
let watchedFolder
let scanTimer

autoUpdater.autoDownload = false
autoUpdater.autoInstallOnAppQuit = false
autoUpdater.allowPrerelease = false

function sendUpdateStatus(status, details = {}) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('update:status', { status, ...details })
}

autoUpdater.on('checking-for-update', () => sendUpdateStatus('checking', { message: 'Checking GitHub for SaumoRead updates…' }))
autoUpdater.on('update-available', info => sendUpdateStatus('available', { version: info.version, message: `Version ${info.version} is ready to download.` }))
autoUpdater.on('update-not-available', info => sendUpdateStatus('current', { version: info.version, message: 'SaumoRead is up to date.' }))
autoUpdater.on('download-progress', progress => sendUpdateStatus('downloading', { percent: Math.round(progress.percent), message: `Downloading update · ${Math.round(progress.percent)}%` }))
autoUpdater.on('update-downloaded', info => sendUpdateStatus('downloaded', { version: info.version, message: `Version ${info.version} is ready to install.` }))
autoUpdater.on('error', error => sendUpdateStatus('error', { message: error.message || 'Update check failed.' }))

async function scanPdfFolder(root) {
  const files = []
  async function walk(directory) {
    let entries
    try { entries = await fs.readdir(directory, { withFileTypes: true }) } catch { return }
    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name)
      if (entry.isDirectory()) await walk(fullPath)
      else if (entry.isFile() && entry.name.toLowerCase().endsWith('.pdf')) {
        try {
          const stat = await fs.stat(fullPath)
          const handle = await fs.open(fullPath, 'r')
          const header = Buffer.alloc(5)
          try { await handle.read(header, 0, 5, 0) } finally { await handle.close() }
          if (header.toString('ascii') === '%PDF-') files.push({ sourcePath: fullPath, name: entry.name, modifiedAt: stat.mtimeMs, size: stat.size })
        } catch { /* Ignore files that disappear or become unreadable during a scan. */ }
      }
    }
  }
  await walk(root)
  return files
}

function watchFolder(root) {
  if (folderWatcher) folderWatcher.close()
  watchedFolder = root
  try {
    folderWatcher = nativeFs.watch(root, { recursive: true }, () => {
      clearTimeout(scanTimer)
      scanTimer = setTimeout(() => mainWindow?.webContents.send('folder:changed'), 900)
    })
    folderWatcher.on('error', () => mainWindow?.webContents.send('folder:error'))
  } catch {
    mainWindow?.webContents.send('folder:error')
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 900,
    minHeight: 620,
    show: false,
    backgroundColor: '#f7f8f6',
    title: 'SaumoRead',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  mainWindow.once('ready-to-show', () => mainWindow.show())
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  if (process.env.VITE_DEV_SERVER_URL) mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
  else mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
}

app.whenReady().then(() => {
  ipcMain.handle('folder:choose', async () => {
    const result = await dialog.showOpenDialog(mainWindow, { title: 'Choose a folder of PDFs', properties: ['openDirectory'] })
    if (result.canceled || !result.filePaths[0]) return null
    watchFolder(result.filePaths[0])
    return { path: result.filePaths[0], files: await scanPdfFolder(result.filePaths[0]) }
  })
  ipcMain.handle('folder:scan', async (_event, root) => {
    if (typeof root !== 'string' || !root) throw new Error('Invalid folder path')
    if (root !== watchedFolder) watchFolder(root)
    return scanPdfFolder(root)
  })
  ipcMain.handle('folder:read', async (_event, root, filePath) => {
    if (typeof root !== 'string' || typeof filePath !== 'string' || !root || !filePath) throw new Error('Invalid PDF path')
    const relative = path.relative(root, filePath)
    if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) throw new Error('PDF path is outside the selected folder')
    const bytes = await fs.readFile(filePath)
    if (bytes.subarray(0, 5).toString('ascii') !== '%PDF-') throw new Error('File is no longer a PDF')
    return new Uint8Array(bytes)
  })
  ipcMain.handle('folder:watch', (_event, root) => {
    if (typeof root !== 'string' || !root) return false
    watchFolder(root)
    return true
  })
  ipcMain.handle('update:check', async () => {
    if (!app.isPackaged) return { status: 'development', message: 'Updates are available in the installed app.' }
    await autoUpdater.checkForUpdates()
    return { status: 'checking' }
  })
  ipcMain.handle('update:download', async () => {
    await autoUpdater.downloadUpdate()
    return true
  })
  ipcMain.handle('update:install', () => autoUpdater.quitAndInstall(false, true))
  createWindow()
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
})

app.on('before-quit', () => { if (folderWatcher) folderWatcher.close(); clearTimeout(scanTimer) })
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
