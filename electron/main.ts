import { app, BrowserWindow, ipcMain, dialog, protocol } from 'electron'
import path from 'path'
import * as fs from 'fs'
import { scanDirectory, getDirectoryTree, readExifData, getRootDrives, getDirectoryChildren, updatePhotoLocation, clearPhotoLocation, PhotoMetadata, DirectoryNode } from './fileSystem'

let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true
    },
    // Enable full-screen capabilities
    fullscreenable: true,
    fullscreen: false
  })

  // In development, load from Vite dev server
  // In production, load from built files
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    // Open DevTools in development
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// Create window when Electron is ready
app.whenReady().then(() => {
  // Register custom protocol for loading local images
  protocol.registerFileProtocol('local-image', (request, callback) => {
    const url = request.url.replace('local-image://', '')
    const decodedPath = decodeURIComponent(url)

    try {
      // Ensure the file exists and is accessible
      if (fs.existsSync(decodedPath)) {
        callback({ path: decodedPath })
      } else {
        callback({ error: -6 }) // FILE_NOT_FOUND
      }
    } catch (error) {
      console.error('Error loading image:', error)
      callback({ error: -2 }) // FAILED
    }
  })

  // Register custom protocol for thumbnails (used by map markers)
  protocol.registerFileProtocol('photomap', (request, callback) => {
    const url = new URL(request.url)

    if (url.hostname === 'thumbnail') {
      const imagePath = url.searchParams.get('path')
      if (imagePath) {
        const decodedPath = decodeURIComponent(imagePath)
        try {
          if (fs.existsSync(decodedPath)) {
            callback({ path: decodedPath })
          } else {
            callback({ error: -6 }) // FILE_NOT_FOUND
          }
        } catch (error) {
          console.error('Error loading thumbnail:', error)
          callback({ error: -2 }) // FAILED
        }
      } else {
        callback({ error: -2 }) // FAILED
      }
    } else {
      callback({ error: -2 }) // FAILED
    }
  })

  createWindow()

  app.on('activate', () => {
    // On macOS, re-create window when dock icon is clicked
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

// Quit when all windows are closed (except on macOS)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// IPC Handlers

// Get root drives (C:\, D:\, etc. on Windows or / on Unix)
ipcMain.handle('file:getRootDrives', async () => {
  try {
    const drives = getRootDrives()
    return drives
  } catch (error) {
    console.error('Error getting root drives:', error)
    throw error
  }
})

// Get immediate children of a directory (for lazy loading)
ipcMain.handle('file:getDirectoryChildren', async (event, dirPath: string) => {
  try {
    const children = getDirectoryChildren(dirPath)
    return children
  } catch (error) {
    console.error('Error getting directory children:', error)
    throw error
  }
})

// Get directory tree structure
ipcMain.handle('file:getDirectoryTree', async (event, dirPath: string) => {
  try {
    const tree = getDirectoryTree(dirPath)
    return tree
  } catch (error) {
    console.error('Error getting directory tree:', error)
    throw error
  }
})

// Track active scan operations for cancellation
const activeScanOperations = new Map<number, { cancelled: boolean }>()
let scanIdCounter = 0

// Scan directory for photos with progress updates
ipcMain.handle('file:scanDirectory', async (event, dirPath: string) => {
  const scanId = scanIdCounter++
  const scanState = { cancelled: false }
  activeScanOperations.set(scanId, scanState)

  try {
    const photos = await scanDirectory(
      dirPath,
      (current, total, photo) => {
        // Send progress update to renderer
        event.sender.send('file:scanProgress', {
          scanId,
          current,
          total,
          photo
        })
      },
      () => scanState.cancelled // Check if scan should be cancelled
    )

    activeScanOperations.delete(scanId)
    return { scanId, photos, cancelled: scanState.cancelled }
  } catch (error) {
    activeScanOperations.delete(scanId)
    console.error('Error scanning directory:', error)
    throw error
  }
})

// Cancel an active scan operation
ipcMain.handle('file:cancelScan', async (event, scanId: number) => {
  const scanState = activeScanOperations.get(scanId)
  if (scanState) {
    scanState.cancelled = true
    return true
  }
  return false
})

// Read EXIF data from a single photo
ipcMain.handle('file:readExif', async (event, filePath: string) => {
  try {
    const metadata = await readExifData(filePath)
    return metadata
  } catch (error) {
    console.error('Error reading EXIF:', error)
    throw error
  }
})

// Update photo GPS location
ipcMain.handle('file:updatePhotoLocation', async (event, filePath: string, latitude: number, longitude: number) => {
  try {
    await updatePhotoLocation(filePath, latitude, longitude)
    // Return updated metadata
    const metadata = await readExifData(filePath)
    return metadata
  } catch (error) {
    console.error('Error updating photo location:', error)
    throw error
  }
})

// Clear photo GPS location
ipcMain.handle('file:clearPhotoLocation', async (event, filePath: string) => {
  try {
    await clearPhotoLocation(filePath)
    // Return updated metadata
    const metadata = await readExifData(filePath)
    return metadata
  } catch (error) {
    console.error('Error clearing photo location:', error)
    throw error
  }
})
