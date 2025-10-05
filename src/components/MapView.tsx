import { useEffect, useState, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { PhotoMetadata } from '../types'
import './MapView.css'

// Fix for default marker icons in React-Leaflet
import icon from 'leaflet/dist/images/marker-icon.png'
import iconShadow from 'leaflet/dist/images/marker-shadow.png'

const DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
})

L.Marker.prototype.options.icon = DefaultIcon

interface MapViewProps {
  photos: PhotoMetadata[]
  selectedPhoto: PhotoMetadata | null
  focusPhoto?: PhotoMetadata | null
  onPhotoClick: (photo: PhotoMetadata) => void
  onPhotoLocationUpdate?: (photo: PhotoMetadata, lat: number, lng: number) => void
  mode: 'browse' | 'edit'
  markerLimit?: number
}

// Component to handle map updates
function MapUpdater({
  selectedPhoto,
  focusPhoto,
  photos
}: {
  selectedPhoto: PhotoMetadata | null;
  focusPhoto?: PhotoMetadata | null;
  photos: PhotoMetadata[];
}) {
  const map = useMap()

  // Fit map bounds to all photos with GPS on initial load only
  useEffect(() => {
    const photosWithGPS = photos.filter(p => p.latitude && p.longitude)

    if (photosWithGPS.length === 0) return

    // Only auto-fit once when photos first load (not on updates)
    // We can detect initial load by checking if this is a significant change
    // (e.g., going from 0 to many photos, or complete photo list change)
    if (photosWithGPS.length === 1) {
      // If only one photo, center on it with reasonable zoom
      const photo = photosWithGPS[0]
      map.setView([photo.latitude!, photo.longitude!], 13)
    } else if (photosWithGPS.length > 1) {
      // Calculate bounds to fit all photos
      const bounds = L.latLngBounds(
        photosWithGPS.map(p => [p.latitude!, p.longitude!] as [number, number])
      )

      // Fit bounds with padding/margin
      map.fitBounds(bounds, {
        padding: [50, 50], // 50px margin on all sides
        maxZoom: 15 // Don't zoom in too much
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos.length, map]) // Only trigger when photo count changes, not individual photo updates

  useEffect(() => {
    if (selectedPhoto?.latitude && selectedPhoto?.longitude) {
      map.flyTo([selectedPhoto.latitude, selectedPhoto.longitude], 15, {
        duration: 1,
      })
    }
  }, [selectedPhoto, map])

  useEffect(() => {
    if (focusPhoto?.latitude && focusPhoto?.longitude) {
      map.flyTo([focusPhoto.latitude, focusPhoto.longitude], 16, {
        duration: 0.8,
      })
    }
  }, [focusPhoto, map])

  return null
}

// Component to handle drop events on map
function MapDropHandler({ mode, onPhotoDrop }: { mode: 'browse' | 'edit', onPhotoDrop: (photo: PhotoMetadata, lat: number, lng: number) => void }) {
  const map = useMap()

  useEffect(() => {
    if (mode !== 'edit') return

    const container = map.getContainer()

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'move'
      }

      // Try to get count of photos being dragged
      try {
        const data = e.dataTransfer?.getData('application/json')
        if (data) {
          const parsedData = JSON.parse(data)
          if (parsedData.batch && Array.isArray(parsedData.batch)) {
            container.setAttribute('data-batch-count', parsedData.batch.length.toString())
          }
        }
      } catch {
        // Ignore errors during dragover
      }

      container.classList.add('drag-over')
    }

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault()
      container.classList.remove('drag-over')
    }

    const handleDrop = (e: DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      container.classList.remove('drag-over')

      try {
        const data = e.dataTransfer?.getData('application/json')
        if (!data) return

        const parsedData = JSON.parse(data)

        // Get the map coordinates from the drop position
        const point = map.mouseEventToLatLng(e as any)

        // Check if it's a batch drop or single photo
        if (parsedData.batch && Array.isArray(parsedData.batch)) {
          // Batch drop: assign same location to all photos
          parsedData.batch.forEach((photo: PhotoMetadata) => {
            onPhotoDrop(photo, point.lat, point.lng)
          })
        } else {
          // Single photo drop
          const photo = parsedData as PhotoMetadata
          onPhotoDrop(photo, point.lat, point.lng)
        }
      } catch (error) {
        console.error('Error handling drop:', error)
      }
    }

    container.addEventListener('dragover', handleDragOver)
    container.addEventListener('dragleave', handleDragLeave)
    container.addEventListener('drop', handleDrop)

    return () => {
      container.removeEventListener('dragover', handleDragOver)
      container.removeEventListener('dragleave', handleDragLeave)
      container.removeEventListener('drop', handleDrop)
    }
  }, [map, mode, onPhotoDrop])

  return null
}

function MapView({ photos, selectedPhoto, focusPhoto, onPhotoClick, onPhotoLocationUpdate, mode, markerLimit = 1000 }: MapViewProps) {
  const [center, setCenter] = useState<[number, number]>([0, 0])
  const [zoom, setZoom] = useState(2)
  const mapRef = useRef<L.Map | null>(null)

  const handleMarkerDragEnd = async (photo: PhotoMetadata, event: L.DragEndEvent) => {
    const marker = event.target
    const position = marker.getLatLng()

    if (onPhotoLocationUpdate) {
      try {
        await window.electronAPI.updatePhotoLocation(photo.path, position.lat, position.lng)
        onPhotoLocationUpdate(photo, position.lat, position.lng)
      } catch (error) {
        console.error('Error updating photo location:', error)
        // Revert marker position on error
        if (photo.latitude && photo.longitude) {
          marker.setLatLng([photo.latitude, photo.longitude])
        }
      }
    }
  }

  const handlePhotoDrop = async (photo: PhotoMetadata, lat: number, lng: number) => {
    if (onPhotoLocationUpdate) {
      try {
        await window.electronAPI.updatePhotoLocation(photo.path, lat, lng)
        // Update with new coordinates immediately
        onPhotoLocationUpdate(photo, lat, lng)
      } catch (error) {
        console.error('Error updating photo location:', error)
      }
    }
  }

  // Initial center/zoom will be overridden by MapUpdater when photos are loaded

  // Filter photos with GPS and apply marker limit
  const photosWithGPS = photos
    .filter(p => p.latitude && p.longitude)
    .slice(0, markerLimit)

  // Create custom marker icon with photo thumbnail
  const createPhotoIcon = (photo: PhotoMetadata) => {
    const iconHtml = `
      <div class="photo-marker ${selectedPhoto?.path === photo.path ? 'selected' : ''}">
        <img src="photomap://thumbnail?path=${encodeURIComponent(photo.path)}" alt="${photo.filename}" />
      </div>
    `
    return L.divIcon({
      html: iconHtml,
      className: 'photo-marker-container',
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    })
  }

  return (
    <div className="map-view">
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        ref={mapRef}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {photosWithGPS.map((photo) => (
          <Marker
            key={photo.path}
            position={[photo.latitude!, photo.longitude!]}
            icon={createPhotoIcon(photo)}
            draggable={mode === 'edit'}
            eventHandlers={{
              click: () => onPhotoClick(photo),
              dragend: (e: L.DragEndEvent) => handleMarkerDragEnd(photo, e),
            }}
          >
            <Popup>
              <div className="marker-popup">
                <img
                  src={`photomap://thumbnail?path=${encodeURIComponent(photo.path)}`}
                  alt={photo.filename}
                  style={{ width: '100%', maxWidth: '200px' }}
                />
                <p><strong>{photo.filename}</strong></p>
                <p>Lat: {photo.latitude?.toFixed(6)}</p>
                <p>Lng: {photo.longitude?.toFixed(6)}</p>
                {mode === 'edit' && <p className="edit-hint">💡 Drag to reposition</p>}
              </div>
            </Popup>
          </Marker>
        ))}

        <MapUpdater selectedPhoto={selectedPhoto} focusPhoto={focusPhoto} photos={photos} />
        <MapDropHandler mode={mode} onPhotoDrop={handlePhotoDrop} />
      </MapContainer>

      {photosWithGPS.length >= markerLimit && (
        <div className="marker-limit-warning">
          Showing {markerLimit} of {photos.filter(p => p.latitude && p.longitude).length} photos with GPS data
        </div>
      )}
    </div>
  )
}

export default MapView
