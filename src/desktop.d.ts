import type { FolderPdf } from './storage'

declare global {
  type DesktopPdfMetadata = { sourcePath: string; name: string; size: number; modifiedAt: number }
  interface Window {
    saumoDesktop?: {
      chooseFolder: () => Promise<{ path: string; files: DesktopPdfMetadata[] } | null>
      scanFolder: (path: string) => Promise<DesktopPdfMetadata[]>
      readFolderFile: (root: string, filePath: string) => Promise<Uint8Array>
      watchFolder: (path: string) => Promise<boolean>
      onFolderChanged: (callback: () => void) => () => void
      onFolderError: (callback: () => void) => () => void
      checkForUpdates: () => Promise<{ status: string; message?: string }>
      downloadUpdate: () => Promise<unknown>
      installUpdate: () => Promise<void>
      onUpdateStatus: (callback: (details: { status: string; message?: string; version?: string; percent?: number }) => void) => () => void
    }
  }
}

export {}
