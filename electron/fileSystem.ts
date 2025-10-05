import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'
import ExifReader from 'exifreader'
import piexif from 'piexifjs'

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
 * Recursively scan directory for image files with progress updates
 */
export async function scanDirectory(
  dirPath: string,
  progressCallback?: (current: number, total: number, photo: PhotoMetadata) => void,
  shouldCancel?: () => boolean
): Promise<PhotoMetadata[]> {
  const photos: PhotoMetadata[] = []
  let processedCount = 0
  let totalFiles = 0

  // First pass: count total image files
  function countFiles(currentPath: string): number {
    let count = 0
    try {
      const entries = fs.readdirSync(currentPath, { withFileTypes: true })
      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name)
        if (entry.isDirectory()) {
          count += countFiles(fullPath)
        } else if (entry.isFile() && isSupportedImage(entry.name)) {
          count++
        }
      }
    } catch (error) {
      console.error(`Error counting files in ${currentPath}:`, error)
    }
    return count
  }

  totalFiles = countFiles(dirPath)

  async function scan(currentPath: string): Promise<boolean> {
    try {
      const entries = fs.readdirSync(currentPath, { withFileTypes: true })

      for (const entry of entries) {
        // Check if scan should be cancelled
        if (shouldCancel && shouldCancel()) {
          return false // Cancelled
        }

        const fullPath = path.join(currentPath, entry.name)

        if (entry.isDirectory()) {
          // Recursively scan subdirectories
          const shouldContinue = await scan(fullPath)
          if (!shouldContinue) return false
        } else if (entry.isFile() && isSupportedImage(entry.name)) {
          // Read EXIF data for supported images
          const metadata = await readExifData(fullPath)
          photos.push(metadata)
          processedCount++

          // Send progress update
          if (progressCallback) {
            progressCallback(processedCount, totalFiles, metadata)
          }

          // Yield to event loop every few files to prevent blocking
          if (processedCount % 10 === 0) {
            await new Promise(resolve => setImmediate(resolve))
          }
        }
      }
      return true // Continue scanning
    } catch (error) {
      console.error(`Error scanning directory ${currentPath}:`, error)
      return true // Continue despite error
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

/**
 * Convert decimal degrees to DMS format for EXIF
 */
function convertDDToDMS(decimal: number): [number, number, number] {
  const absolute = Math.abs(decimal)
  const degrees = Math.floor(absolute)
  const minutesDecimal = (absolute - degrees) * 60
  const minutes = Math.floor(minutesDecimal)
  const seconds = (minutesDecimal - minutes) * 60

  return [degrees, minutes, seconds]
}

/**
 * Update GPS location in photo EXIF data
 */
export async function clearPhotoLocation(filePath: string): Promise<void> {
  try {
    const ext = path.extname(filePath).toLowerCase()

    // Only JPEG files support EXIF writing with piexifjs
    if (!['.jpg', '.jpeg'].includes(ext)) {
      throw new Error('EXIF writing is only supported for JPEG files')
    }

    // Read the image file
    const imageData = fs.readFileSync(filePath)
    const dataUrl = 'data:image/jpeg;base64,' + imageData.toString('base64')

    // Try to load existing EXIF data
    let exifObj: any
    try {
      exifObj = piexif.load(dataUrl)
    } catch (error) {
      // No existing EXIF data, nothing to clear
      return
    }

    // Remove all GPS data
    exifObj.GPS = {}

    // Dump EXIF data back to binary
    const exifBytes = piexif.dump(exifObj)

    // Insert EXIF data into image
    const newImageData = piexif.insert(exifBytes, dataUrl)

    // Convert base64 back to binary and write to file
    const base64Data = newImageData.replace(/^data:image\/jpeg;base64,/, '')
    const binaryData = Buffer.from(base64Data, 'base64')

    // Create backup
    const backupPath = filePath + '.bak'
    fs.copyFileSync(filePath, backupPath)

    try {
      fs.writeFileSync(filePath, binaryData)
      // Remove backup on success
      fs.unlinkSync(backupPath)
    } catch (writeError) {
      // Restore backup on failure
      fs.copyFileSync(backupPath, filePath)
      fs.unlinkSync(backupPath)
      throw writeError
    }

    console.log(`Cleared GPS location from: ${filePath}`)
  } catch (error) {
    console.error('Error clearing photo location:', error)
    throw error
  }
}

export async function updatePhotoLocation(filePath: string, latitude: number, longitude: number): Promise<void> {
  try {
    const ext = path.extname(filePath).toLowerCase()

    // Only JPEG files support EXIF writing with piexifjs
    if (!['.jpg', '.jpeg'].includes(ext)) {
      throw new Error('EXIF writing is only supported for JPEG files')
    }

    // Read the image file
    const imageData = fs.readFileSync(filePath)
    const dataUrl = 'data:image/jpeg;base64,' + imageData.toString('base64')

    // Try to load existing EXIF data
    let exifObj: any
    try {
      exifObj = piexif.load(dataUrl)
    } catch (error) {
      // No existing EXIF data, create new
      exifObj = { '0th': {}, 'Exif': {}, 'GPS': {}, 'Interop': {}, '1st': {}, thumbnail: null }
    }

    // Convert coordinates to DMS format
    const [latDeg, latMin, latSec] = convertDDToDMS(latitude)
    const [lngDeg, lngMin, lngSec] = convertDDToDMS(longitude)

    // Update GPS data
    exifObj.GPS = exifObj.GPS || {}
    exifObj.GPS[piexif.GPSIFD.GPSLatitudeRef] = latitude >= 0 ? 'N' : 'S'
    exifObj.GPS[piexif.GPSIFD.GPSLatitude] = [
      [latDeg, 1],
      [latMin, 1],
      [Math.round(latSec * 100), 100]
    ]
    exifObj.GPS[piexif.GPSIFD.GPSLongitudeRef] = longitude >= 0 ? 'E' : 'W'
    exifObj.GPS[piexif.GPSIFD.GPSLongitude] = [
      [lngDeg, 1],
      [lngMin, 1],
      [Math.round(lngSec * 100), 100]
    ]

    // Dump EXIF data back to binary
    const exifBytes = piexif.dump(exifObj)

    // Insert EXIF data into image
    const newImageData = piexif.insert(exifBytes, dataUrl)

    // Convert base64 back to binary and write to file
    const base64Data = newImageData.replace(/^data:image\/jpeg;base64,/, '')
    const binaryData = Buffer.from(base64Data, 'base64')

    // Create backup
    const backupPath = filePath + '.bak'
    fs.copyFileSync(filePath, backupPath)

    try {
      fs.writeFileSync(filePath, binaryData)
      // Remove backup on success
      fs.unlinkSync(backupPath)
    } catch (writeError) {
      // Restore backup on failure
      fs.copyFileSync(backupPath, filePath)
      fs.unlinkSync(backupPath)
      throw writeError
    }
  } catch (error) {
    console.error(`Error updating photo location for ${filePath}:`, error)
    throw error
  }
}
