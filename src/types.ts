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
