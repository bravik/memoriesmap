import { useState, useEffect } from 'react'
import DirectoryTree from './components/DirectoryTree'
import PhotoList from './components/PhotoList'
import PhotoDetails from './components/PhotoDetails'
import MapView from './components/MapView'
import ModeToggle from './components/ModeToggle'
import { PhotoMetadata } from './types'
import './App.css'

const STORAGE_KEY_LAST_DIRECTORY = 'photomap_last_directory'

function App() {
  const [selectedDirectory, setSelectedDirectory] = useState<string | null>(() => {
    // Restore last directory from localStorage
    try {
      return localStorage.getItem(STORAGE_KEY_LAST_DIRECTORY)
    } catch {
      return null
    }
  })
  const [selectedPhoto, setSelectedPhoto] = useState<PhotoMetadata | null>(null)
  const [photos, setPhotos] = useState<PhotoMetadata[]>([])
  const [mode, setMode] = useState<'browse' | 'edit'>('browse')
  const [focusPhoto, setFocusPhoto] = useState<PhotoMetadata | null>(null)

  // Save selected directory to localStorage whenever it changes
  useEffect(() => {
    if (selectedDirectory) {
      try {
        localStorage.setItem(STORAGE_KEY_LAST_DIRECTORY, selectedDirectory)
      } catch (error) {
        console.error('Error saving last directory:', error)
      }
    }
  }, [selectedDirectory])

  const handlePhotoSelect = (photo: PhotoMetadata) => {
    setSelectedPhoto(photo)
  }

  const handlePhotosLoaded = (loadedPhotos: PhotoMetadata[]) => {
    setPhotos(loadedPhotos)
  }

  const handlePhotoLocationUpdate = (photo: PhotoMetadata, lat: number, lng: number) => {
    // Update the photo in the photos array
    setPhotos((prevPhotos) =>
      prevPhotos.map((p) =>
        p.path === photo.path
          ? { ...p, latitude: lat, longitude: lng, hasGPS: true }
          : p
      )
    )

    // Update selected photo if it's the one being updated
    if (selectedPhoto?.path === photo.path) {
      setSelectedPhoto({ ...selectedPhoto, latitude: lat, longitude: lng, hasGPS: true })
    }
  }

  const handlePhotoFocus = (photo: PhotoMetadata) => {
    // Trigger map to focus on this photo's location
    setFocusPhoto(photo)
    // Reset after triggering
    setTimeout(() => setFocusPhoto(null), 100)
  }

  const handleClearLocation = async (photo: PhotoMetadata) => {
    try {
      await window.electronAPI.clearPhotoLocation(photo.path)
      // Update the photo in the photos array
      setPhotos((prevPhotos) =>
        prevPhotos.map((p) =>
          p.path === photo.path
            ? { ...p, latitude: undefined, longitude: undefined, hasGPS: false }
            : p
        )
      )

      // Update selected photo if it's the one being updated
      if (selectedPhoto?.path === photo.path) {
        setSelectedPhoto({ ...selectedPhoto, latitude: undefined, longitude: undefined, hasGPS: false })
      }
    } catch (error) {
      console.error('Error clearing photo location:', error)
    }
  }

  return (
    <div className="app">
      <div className="app-header">
        <h1>PhotoMap</h1>
        <span className="subtitle">Photo Geotagging Tool</span>
        <div className="header-controls">
          <ModeToggle mode={mode} onModeChange={setMode} />
        </div>
      </div>
      <div className="app-content">
        <div className="left-panel">
          <DirectoryTree
            onDirectorySelect={setSelectedDirectory}
            selectedPath={selectedDirectory}
          />
        </div>
        <div className="center-panel">
          <MapView
            photos={photos}
            selectedPhoto={selectedPhoto}
            focusPhoto={focusPhoto}
            onPhotoClick={handlePhotoSelect}
            onPhotoLocationUpdate={handlePhotoLocationUpdate}
            mode={mode}
            markerLimit={1000}
          />
        </div>
        <div className="right-panel">
          <div className="right-panel-top">
            <PhotoDetails
              photo={selectedPhoto}
              onClearLocation={handleClearLocation}
              mode={mode}
            />
          </div>
          <div className="right-panel-bottom">
            <PhotoList
              directoryPath={selectedDirectory}
              photos={photos}
              onPhotoSelect={handlePhotoSelect}
              onPhotosLoaded={handlePhotosLoaded}
              onPhotoFocus={handlePhotoFocus}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
