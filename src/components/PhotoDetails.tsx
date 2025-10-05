import { PhotoMetadata } from '../types'
import './PhotoDetails.css'

interface PhotoDetailsProps {
  photo: PhotoMetadata | null
  onClearLocation?: (photo: PhotoMetadata) => void
  mode?: 'browse' | 'edit'
}

export default function PhotoDetails({ photo, onClearLocation, mode = 'browse' }: PhotoDetailsProps) {
  const handleClearLocation = () => {
    if (photo && onClearLocation) {
      onClearLocation(photo)
    }
  }

  if (!photo) {
    return (
      <div className="photo-details">
        <div className="empty-state">
          <p>No photo selected</p>
          <p className="hint">Select a photo to view its GPS coordinates</p>
        </div>
      </div>
    )
  }

  const formatCoordinate = (value: number | undefined, isLatitude: boolean): string => {
    if (value === undefined) return 'N/A'

    const absolute = Math.abs(value)
    const degrees = Math.floor(absolute)
    const minutesDecimal = (absolute - degrees) * 60
    const minutes = Math.floor(minutesDecimal)
    const seconds = ((minutesDecimal - minutes) * 60).toFixed(2)

    const direction = isLatitude
      ? value >= 0 ? 'N' : 'S'
      : value >= 0 ? 'E' : 'W'

    return `${degrees}° ${minutes}' ${seconds}" ${direction}`
  }

  const formatDecimal = (value: number | undefined): string => {
    if (value === undefined) return 'N/A'
    return value.toFixed(6)
  }

  return (
    <div className="photo-details">
      <div className="details-header">
        <h3>GPS Coordinates</h3>
        {photo.hasGPS && <span className="gps-status available">📍 Available</span>}
        {!photo.hasGPS && <span className="gps-status unavailable">❌ Not Available</span>}
      </div>

      <div className="details-content">
        <div className="details-section">
          <h4>Photo Information</h4>
          <div className="detail-row">
            <span className="label">Filename:</span>
            <span className="value">{photo.filename}</span>
          </div>
          {photo.exifData?.dateTimeOriginal && (
            <div className="detail-row">
              <span className="label">Date Taken:</span>
              <span className="value">{photo.exifData.dateTimeOriginal}</span>
            </div>
          )}
          {photo.exifData?.cameraMake && (
            <div className="detail-row">
              <span className="label">Camera:</span>
              <span className="value">
                {photo.exifData.cameraMake} {photo.exifData.cameraModel}
              </span>
            </div>
          )}
        </div>

        <div className="details-section">
          <div className="section-header">
            <h4>GPS Location</h4>
            {photo.hasGPS && mode === 'edit' && (
              <button className="clear-location-btn" onClick={handleClearLocation}>
                Clear Location
              </button>
            )}
          </div>
          {photo.hasGPS ? (
            <>
              <div className="detail-row">
                <span className="label">Latitude (DMS):</span>
                <span className="value coordinate">
                  {formatCoordinate(photo.latitude, true)}
                </span>
              </div>
              <div className="detail-row">
                <span className="label">Latitude (DD):</span>
                <span className="value coordinate">
                  {formatDecimal(photo.latitude)}
                </span>
              </div>
              <div className="detail-row">
                <span className="label">Longitude (DMS):</span>
                <span className="value coordinate">
                  {formatCoordinate(photo.longitude, false)}
                </span>
              </div>
              <div className="detail-row">
                <span className="label">Longitude (DD):</span>
                <span className="value coordinate">
                  {formatDecimal(photo.longitude)}
                </span>
              </div>
              {photo.exifData?.altitude !== undefined && (
                <div className="detail-row">
                  <span className="label">Altitude:</span>
                  <span className="value">{photo.exifData.altitude.toFixed(1)} m</span>
                </div>
              )}
            </>
          ) : (
            <div className="no-gps-message">
              <p>This photo does not contain GPS coordinates.</p>
              <p className="hint">You can add location data by dragging the photo onto the map.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
