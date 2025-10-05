import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'
import ExifReader from 'exifreader'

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

const SUPPORTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.tiff', '.tif', '.heic']

/**
 * Check if file is a supported image format
 */
export function isSupportedImage(filename: string): boolean {
  const ext = path.extname(filename).toLowerCase()
  return SUPPORTED_EXTENSIONS.includes(ext)
}

/**
 * Read EXIF data from an image file
 */
export async function readExifData(filePath: string): Promise<PhotoMetadata> {
  const stats = fs.statSync(filePath)

  const metadata: PhotoMetadata = {
    path: filePath,
    filename: path.basename(filePath),
    size: stats.size,
    modifiedDate: stats.mtime,
    hasGPS: false
  }

  try {
    const buffer = fs.readFileSync(filePath)
    const tags = ExifReader.load(buffer)

    // Extract GPS coordinates
    if (tags.GPSLatitude && tags.GPSLongitude) {
      metadata.latitude = convertDMSToDD(
        tags.GPSLatitude.description,
        tags.GPSLatitudeRef?.value?.[0] || 'N'
      )
      metadata.longitude = convertDMSToDD(
        tags.GPSLongitude.description,
        tags.GPSLongitudeRef?.value?.[0] || 'E'
      )
      metadata.hasGPS = true
    }

    // Extract additional EXIF data
    metadata.exifData = {
      cameraMake: tags.Make?.description,
      cameraModel: tags.Model?.description,
      dateTimeOriginal: tags.DateTimeOriginal?.description,
      altitude: tags.GPSAltitude?.description ? parseFloat(tags.GPSAltitude.description) : undefined
    }
  } catch (error) {
    console.error(`Error reading EXIF from ${filePath}:`, error)
  }

  return metadata
}

/**
 * Convert GPS coordinates from DMS (Degrees, Minutes, Seconds) to Decimal Degrees
 */
function convertDMSToDD(dmsString: string, direction: string): number {
  // Parse formats like "51° 30' 26.4''" or already decimal
  const decimal = parseFloat(dmsString)
  if (!isNaN(decimal)) {
    // Already in decimal format
    return (direction === 'S' || direction === 'W') ? -decimal : decimal
  }

  // Parse DMS format
  const parts = dmsString.match(/(\d+)°\s*(\d+)'\s*([\d.]+)''?/)
  if (parts) {
    const degrees = parseFloat(parts[1])
    const minutes = parseFloat(parts[2])
    const seconds = parseFloat(parts[3])

    let dd = degrees + minutes / 60 + seconds / 3600
    if (direction === 'S' || direction === 'W') {
      dd = -dd
    }
    return dd
  }

  return 0
}

/**
 * Recursively scan directory for image files
 */
export async function scanDirectory(dirPath: string): Promise<PhotoMetadata[]> {
  const photos: PhotoMetadata[] = []

  async function scan(currentPath: string) {
    try {
      const entries = fs.readdirSync(currentPath, { withFileTypes: true })

      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name)

        if (entry.isDirectory()) {
          // Recursively scan subdirectories
          await scan(fullPath)
        } else if (entry.isFile() && isSupportedImage(entry.name)) {
          // Read EXIF data for supported images
          const metadata = await readExifData(fullPath)
          photos.push(metadata)
        }
      }
    } catch (error) {
      console.error(`Error scanning directory ${currentPath}:`, error)
    }
  }

  await scan(dirPath)
  return photos
}

/**
 * Get directory tree structure
 */
export interface DirectoryNode {
  name: string
  path: string
  isDirectory: boolean
  children?: DirectoryNode[]
}

/**
 * Get available drives (Windows) or root (Unix)
 */
export function getRootDrives(): DirectoryNode[] {
  const platform = os.platform()

  if (platform === 'win32') {
    // Windows: Get all drive letters
    const drives: DirectoryNode[] = []
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

    for (const letter of letters) {
      const drivePath = `${letter}:\\`
      try {
        // Check if drive exists by trying to access it
        fs.accessSync(drivePath, fs.constants.F_OK)
        drives.push({
          name: `${letter}:`,
          path: drivePath,
          isDirectory: true,
          children: undefined // Lazy load children
        })
      } catch (error) {
        // Drive doesn't exist or is not accessible
      }
    }

    return drives
  } else {
    // Unix/Linux/Mac: Start from root
    return [{
      name: '/',
      path: '/',
      isDirectory: true,
      children: undefined
    }]
  }
}

/**
 * Get immediate children of a directory (lazy loading)
 */
export function getDirectoryChildren(dirPath: string): DirectoryNode[] {
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true })
    return entries
      .filter(entry => entry.isDirectory())
      .map(entry => ({
        name: entry.name,
        path: path.join(dirPath, entry.name),
        isDirectory: true,
        children: undefined // Lazy load
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
  } catch (error) {
    console.error(`Error reading directory ${dirPath}:`, error)
    return []
  }
}

export function getDirectoryTree(dirPath: string, depth: number = 3): DirectoryNode {
  const stats = fs.statSync(dirPath)
  const node: DirectoryNode = {
    name: path.basename(dirPath) || dirPath,
    path: dirPath,
    isDirectory: stats.isDirectory()
  }

  if (stats.isDirectory() && depth > 0) {
    try {
      const entries = fs.readdirSync(dirPath, { withFileTypes: true })
      node.children = entries
        .filter(entry => entry.isDirectory())
        .map(entry => getDirectoryTree(path.join(dirPath, entry.name), depth - 1))
        .sort((a, b) => a.name.localeCompare(b.name))
    } catch (error) {
      console.error(`Error reading directory ${dirPath}:`, error)
      node.children = []
    }
  }

  return node
}
