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
})
