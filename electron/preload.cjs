const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('saumoDesktop', {
  chooseFolder: () => ipcRenderer.invoke('folder:choose'),
  scanFolder: root => ipcRenderer.invoke('folder:scan', root),
  readFolderFile: (root, filePath) => ipcRenderer.invoke('folder:read', root, filePath),
  watchFolder: root => ipcRenderer.invoke('folder:watch', root),
  onFolderChanged: callback => {
    const listener = () => callback()
    ipcRenderer.on('folder:changed', listener)
    return () => ipcRenderer.removeListener('folder:changed', listener)
  },
  onFolderError: callback => {
    const listener = () => callback()
    ipcRenderer.on('folder:error', listener)
    return () => ipcRenderer.removeListener('folder:error', listener)
  },
  checkForUpdates: () => ipcRenderer.invoke('update:check'),
  downloadUpdate: () => ipcRenderer.invoke('update:download'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onUpdateStatus: callback => {
    const listener = (_event, details) => callback(details)
    ipcRenderer.on('update:status', listener)
    return () => ipcRenderer.removeListener('update:status', listener)
  },
})
