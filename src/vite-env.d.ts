/// <reference types="vite/client" />

interface PhotoMetadata {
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

interface DirectoryNode {
  name: string
  path: string
  isDirectory: boolean
  children?: DirectoryNode[]
}

interface IElectronAPI {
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

export {}
