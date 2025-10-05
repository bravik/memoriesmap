import { useState, useEffect } from 'react'
import { PhotoMetadata } from '../types'
import './PhotoList.css'

interface PhotoListProps {
  directoryPath: string | null
  photos?: PhotoMetadata[]
  onPhotoSelect: (photo: PhotoMetadata) => void
  onPhotosLoaded?: (photos: PhotoMetadata[]) => void
  onPhotoFocus?: (photo: PhotoMetadata) => void
}

export default function PhotoList({
  directoryPath,
  photos: photosProp,
  onPhotoSelect,
  onPhotosLoaded,
  onPhotoFocus
}: PhotoListProps) {
  const [photos, setPhotos] = useState<PhotoMetadata[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [selectedPhoto, setSelectedPhoto] = useState<PhotoMetadata | null>(null)
  const [selectedPhotos, setSelectedPhotos] = useState<Set<string>>(new Set())
  const [filterNoLocation, setFilterNoLocation] = useState(false)
  const [scanProgress, setScanProgress] = useState<{ current: number, total: number } | null>(null)
  const [currentScanId, setCurrentScanId] = useState<number | null>(null)

  // Update local photos when prop changes
  useEffect(() => {
    if (photosProp) {
      setPhotos(photosProp)
    }
  }, [photosProp])

  useEffect(() => {
    if (directoryPath) {
      loadPhotos(directoryPath)
    } else {
      setPhotos([])
      setSelectedPhoto(null)
      setScanProgress(null)
    }
  }, [directoryPath])

  // Subscribe to scan progress events
  useEffect(() => {
    const unsubscribe = window.electronAPI.onScanProgress((data) => {
      if (data.scanId === currentScanId) {
        setScanProgress({ current: data.current, total: data.total })
      }
    })

    return () => {
      unsubscribe()
    }
  }, [currentScanId])

  const loadPhotos = async (path: string) => {
    // Cancel previous scan if any
    if (currentScanId !== null) {
      await window.electronAPI.cancelScan(currentScanId)
    }

    setIsLoading(true)
    setScanProgress({ current: 0, total: 0 })

    try {
      const result = await window.electronAPI.scanDirectory(path)
      setCurrentScanId(result.scanId)

      if (!result.cancelled) {
        setPhotos(result.photos)
        onPhotosLoaded?.(result.photos)
        if (result.photos.length > 0) {
          // Auto-select first photo
          setSelectedPhoto(result.photos[0])
          onPhotoSelect(result.photos[0])
        }
      }
    } catch (error) {
      console.error('Error loading photos:', error)
    } finally {
      setIsLoading(false)
      setScanProgress(null)
      setCurrentScanId(null)
    }
  }

  const handlePhotoClick = (photo: PhotoMetadata, event: React.MouseEvent) => {
    if (event.ctrlKey || event.metaKey) {
      // Ctrl/Cmd+Click: Toggle selection
      setSelectedPhotos(prev => {
        const newSet = new Set(prev)
        if (newSet.has(photo.path)) {
          newSet.delete(photo.path)
        } else {
          newSet.add(photo.path)
        }
        return newSet
      })
    } else if (event.shiftKey && selectedPhoto) {
      // Shift+Click: Select range
      const currentIndex = filteredPhotos.findIndex(p => p.path === photo.path)
      const lastIndex = filteredPhotos.findIndex(p => p.path === selectedPhoto.path)
      const start = Math.min(currentIndex, lastIndex)
      const end = Math.max(currentIndex, lastIndex)

      const newSet = new Set<string>()
      for (let i = start; i <= end; i++) {
        newSet.add(filteredPhotos[i].path)
      }
      setSelectedPhotos(newSet)
    } else {
      // Regular click: Select single photo
      setSelectedPhotos(new Set([photo.path]))
      setSelectedPhoto(photo)
      onPhotoSelect(photo)

      // If photo has GPS coordinates and focus callback exists, trigger it
      if (photo.hasGPS && photo.latitude && photo.longitude && onPhotoFocus) {
        onPhotoFocus(photo)
      }
    }
  }

  const handleDragStart = (e: React.DragEvent, photo: PhotoMetadata) => {
    // Check if we're dragging multiple photos
    const photosToD = selectedPhotos.has(photo.path)
      ? Array.from(selectedPhotos).map(path => filteredPhotos.find(p => p.path === path)!).filter(Boolean)
      : [photo]

    // Only allow dragging photos without GPS
    const hasGPS = photosToD.some(p => p.hasGPS)
    if (hasGPS) {
      e.preventDefault()
      return
    }

    // Set drag data (single photo or array)
    e.dataTransfer.effectAllowed = 'move'
    if (photosToD.length === 1) {
      e.dataTransfer.setData('application/json', JSON.stringify(photo))
    } else {
      e.dataTransfer.setData('application/json', JSON.stringify({ batch: photosToD }))
    }

    // Add visual feedback
    const target = e.currentTarget as HTMLElement
    target.classList.add('dragging')
  }

  const handleDragEnd = (e: React.DragEvent) => {
    const target = e.currentTarget as HTMLElement
    target.classList.remove('dragging')
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  // Filter photos based on location filter
  const filteredPhotos = filterNoLocation
    ? photos.filter(photo => !photo.hasGPS)
    : photos

  const photosWithLocation = photos.filter(p => p.hasGPS).length
  const photosWithoutLocation = photos.length - photosWithLocation

  return (
    <div className="photo-list">
      <div className="photo-list-header">
        <div className="header-top">
          <h3>Photos</h3>
          <span className="photo-count">
            {selectedPhotos.size > 0 ? (
              <>
                {selectedPhotos.size} selected
              </>
            ) : (
              <>
                {filteredPhotos.length} {filteredPhotos.length === 1 ? 'photo' : 'photos'}
              </>
            )}
          </span>
        </div>

        {photos.length > 0 && (
          <div className="photo-stats">
            <span className="stat-item">
              <span className="stat-icon">📍</span>
              {photosWithLocation} with GPS
            </span>
            <span className="stat-item">
              <span className="stat-icon">📍</span>
              {photosWithoutLocation} without GPS
            </span>
          </div>
        )}

        {photos.length > 0 && (
          <div className="filter-controls">
            <label className="filter-checkbox">
              <input
                type="checkbox"
                checked={filterNoLocation}
                onChange={(e) => setFilterNoLocation(e.target.checked)}
              />
              <span>Show only photos without location</span>
            </label>
          </div>
        )}
      </div>

      <div className="photo-list-content">
        {isLoading ? (
          <div className="loading-state">
            <p>Scanning directory...</p>
            {scanProgress && scanProgress.total > 0 && (
              <>
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${(scanProgress.current / scanProgress.total) * 100}%` }}
                  />
                </div>
                <p className="progress-text">
                  {scanProgress.current} of {scanProgress.total} photos
                </p>
              </>
            )}
          </div>
        ) : filteredPhotos.length === 0 ? (
          <div className="empty-state">
            {photos.length === 0 ? (
              <>
                <p>No photos found</p>
                <p className="hint">Select a folder with images</p>
              </>
            ) : (
              <>
                <p>No photos without location</p>
                <p className="hint">All photos have GPS coordinates</p>
              </>
            )}
          </div>
        ) : (
          <div className="photo-grid">
            {filteredPhotos.map((photo, index) => {
              const isSelected = selectedPhotos.has(photo.path)
              const canDrag = !photo.hasGPS || (isSelected && Array.from(selectedPhotos).every(path => {
                const p = filteredPhotos.find(fp => fp.path === path)
                return p && !p.hasGPS
              }))

              return (
              <div
                key={`${photo.path}-${index}`}
                className={`photo-item ${isSelected ? 'selected' : ''} ${canDrag ? 'draggable' : ''}`}
                onClick={(e) => handlePhotoClick(photo, e)}
                draggable={canDrag}
                onDragStart={(e) => handleDragStart(e, photo)}
                onDragEnd={handleDragEnd}
              >
                <div className="photo-thumbnail">
                  <img src={`local-image://${encodeURIComponent(photo.path)}`} alt={photo.filename} />
                  {!photo.hasGPS && <div className="no-gps-indicator">No GPS</div>}
                </div>
                <div className="photo-info">
                  <div className="photo-name" title={photo.filename}>
                    {photo.filename}
                  </div>
                  <div className="photo-meta">
                    <span>{formatFileSize(photo.size)}</span>
                    {photo.hasGPS && <span className="gps-badge">📍</span>}
                  </div>
                </div>
              </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
