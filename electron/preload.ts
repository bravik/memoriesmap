import { contextBridge, ipcRenderer } from 'electron'

export interface PhotoMetadata {
  path: string
  filename: string
  size: number
  modifiedDate: Date
  latitude?: number
  longitude?: number
  hasGPS: boolean
  exifData?: {
    cameraMake?: string
    cameraModel?: string
    dateTimeOriginal?: string
    altitude?: number
  }
}

export interface DirectoryNode {
  name: string
  path: string
  isDirectory: boolean
  children?: DirectoryNode[]
}

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // File system APIs
  getRootDrives: () => ipcRenderer.invoke('file:getRootDrives'),
  getDirectoryChildren: (dirPath: string) => ipcRenderer.invoke('file:getDirectoryChildren', dirPath),
  getDirectoryTree: (dirPath: string) => ipcRenderer.invoke('file:getDirectoryTree', dirPath),
  scanDirectory: (dirPath: string) => ipcRenderer.invoke('file:scanDirectory', dirPath),
  cancelScan: (scanId: number) => ipcRenderer.invoke('file:cancelScan', scanId),
  onScanProgress: (callback: (data: { scanId: number, current: number, total: number, photo: PhotoMetadata }) => void) => {
    const listener = (_event: any, data: any) => callback(data)
    ipcRenderer.on('file:scanProgress', listener)
    return () => ipcRenderer.removeListener('file:scanProgress', listener)
  },
  readExif: (filePath: string) => ipcRenderer.invoke('file:readExif', filePath),
  updatePhotoLocation: (filePath: string, latitude: number, longitude: number) =>
    ipcRenderer.invoke('file:updatePhotoLocation', filePath, latitude, longitude),
  clearPhotoLocation: (filePath: string) =>
    ipcRenderer.invoke('file:clearPhotoLocation', filePath)
})

// Type definitions for window object
export interface IElectronAPI {
  getRootDrives: () => Promise<DirectoryNode[]>
  getDirectoryChildren: (dirPath: string) => Promise<DirectoryNode[]>
  getDirectoryTree: (dirPath: string) => Promise<DirectoryNode>
  scanDirectory: (dirPath: string) => Promise<{ scanId: number, photos: PhotoMetadata[], cancelled: boolean }>
  cancelScan: (scanId: number) => Promise<boolean>
  onScanProgress: (callback: (data: { scanId: number, current: number, total: number, photo: PhotoMetadata }) => void) => () => void
  readExif: (filePath: string) => Promise<PhotoMetadata>
  updatePhotoLocation: (filePath: string, latitude: number, longitude: number) => Promise<PhotoMetadata>
  clearPhotoLocation: (filePath: string) => Promise<PhotoMetadata>
}

declare global {
  interface Window {
    electronAPI: IElectronAPI
  }
}
