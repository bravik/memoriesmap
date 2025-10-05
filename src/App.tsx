import { useState } from 'react'
import DirectoryTree from './components/DirectoryTree'
import PhotoList from './components/PhotoList'
import PhotoDetails from './components/PhotoDetails'
import { PhotoMetadata } from './types'
import './App.css'

function App() {
  const [selectedDirectory, setSelectedDirectory] = useState<string | null>(null)
  const [selectedPhoto, setSelectedPhoto] = useState<PhotoMetadata | null>(null)

  return (
    <div className="app">
      <div className="app-header">
        <h1>PhotoMap</h1>
        <span className="subtitle">Photo Geotagging Tool</span>
      </div>
      <div className="app-content">
        <div className="left-panel">
          <DirectoryTree onDirectorySelect={setSelectedDirectory} />
        </div>
        <div className="center-panel">
          <div className="map-placeholder">
            <h2>Map View</h2>
            <p>Map integration coming in Phase 4</p>
          </div>
        </div>
        <div className="right-panel">
          <div className="right-panel-top">
            <PhotoDetails photo={selectedPhoto} />
          </div>
          <div className="right-panel-bottom">
            <PhotoList
              directoryPath={selectedDirectory}
              onPhotoSelect={setSelectedPhoto}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
