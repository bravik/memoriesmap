import { useState, useEffect } from 'react'
import { PhotoMetadata } from '../types'
import './PhotoList.css'

interface PhotoListProps {
  directoryPath: string | null
  onPhotoSelect: (photo: PhotoMetadata) => void
  onPhotosLoaded?: (photos: PhotoMetadata[]) => void
}

export default function PhotoList({ directoryPath, onPhotoSelect, onPhotosLoaded }: PhotoListProps) {
  const [photos, setPhotos] = useState<PhotoMetadata[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [selectedPhoto, setSelectedPhoto] = useState<PhotoMetadata | null>(null)

  useEffect(() => {
    if (directoryPath) {
      loadPhotos(directoryPath)
    }
  }, [directoryPath])

  const loadPhotos = async (path: string) => {
    setIsLoading(true)
    try {
      const photoList = await window.electronAPI.scanDirectory(path)
      setPhotos(photoList)
      onPhotosLoaded?.(photoList)
      if (photoList.length > 0) {
        // Auto-select first photo
        setSelectedPhoto(photoList[0])
        onPhotoSelect(photoList[0])
      }
    } catch (error) {
      console.error('Error loading photos:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handlePhotoClick = (photo: PhotoMetadata) => {
    setSelectedPhoto(photo)
    onPhotoSelect(photo)
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  return (
    <div className="photo-list">
      <div className="photo-list-header">
        <h3>Photos</h3>
        <span className="photo-count">
          {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
        </span>
      </div>
      <div className="photo-list-content">
        {isLoading ? (
          <div className="loading-state">
            <p>Scanning directory...</p>
          </div>
        ) : photos.length === 0 ? (
          <div className="empty-state">
            <p>No photos found</p>
            <p className="hint">Select a folder with images</p>
          </div>
        ) : (
          <div className="photo-grid">
            {photos.map((photo, index) => (
              <div
                key={`${photo.path}-${index}`}
                className={`photo-item ${selectedPhoto?.path === photo.path ? 'selected' : ''}`}
                onClick={() => handlePhotoClick(photo)}
              >
                <div className="photo-thumbnail">
                  <img src={`local-image://${encodeURIComponent(photo.path)}`} alt={photo.filename} />
                </div>
                <div className="photo-info">
                  <div className="photo-name" title={photo.filename}>
                    {photo.filename}
                  </div>
                  <div className="photo-meta">
                    <span>{formatFileSize(photo.size)}</span>
                    {photo.hasGPS && <span className="gps-badge">📍 GPS</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
