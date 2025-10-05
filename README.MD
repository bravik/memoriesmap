# PhotoMap

A desktop application for geotagging and organizing your photo collection on an interactive map.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Platform](https://img.shields.io/badge/platform-Windows-lightgrey.svg)

## Overview

PhotoMap is an Electron-based desktop application that allows you to visualize, organize, and geotag your photo library on an interactive map. Inspired by Adobe Lightroom's interface, it provides a professional full-screen workspace designed for efficiently managing large photo collections.

## Key Features

### 🗺️ Interactive Map View
- **Multiple Map Providers**: Switch between OpenStreetMap, Mapbox, and other tile providers
- **Photo Markers**: Photos displayed as thumbnail previews on the map
- **Smart Bounds**: Automatically fits map viewport to show all geotagged photos
- **Configurable Marker Limit**: Prevent performance issues with large collections (default: 1000 photos)

### 📁 Directory Browser
- **File Tree Navigation**: Collapsible left panel with local drive directory tree
- **Recursive Scanning**: Automatically finds all photos in selected directory and subdirectories
- **Progress Indicator**: Real-time progress bar during directory scanning
- **Remember Last Location**: Automatically reopens last selected directory
- **Auto-expand Tree**: Directory tree expands to show previously selected folder

### 📸 Photo Management
- **Photo Grid**: Right panel displays all photos from selected directory
- **GPS Filtering**: Filter to show only photos without location data
- **Multi-Select**: Select multiple photos using Ctrl+Click or Shift+Click
- **Photo Details**: View EXIF metadata including camera info, GPS coordinates (DMS & DD), and more
- **Statistics**: See count of photos with/without GPS data

### 🎯 Drag & Drop Geotagging
- **Single Photo Tagging**: Drag photos without GPS to map to assign location
- **Batch Geotagging**: Select and drag multiple photos to assign same location
- **Marker Dragging**: Move existing photo markers on map to update location
- **Browse/Edit Mode**: Toggle to prevent accidental edits while browsing
- **Clear Location**: Remove GPS data from photos with one click (Edit mode only)

### ⚡ Performance Features
- **Non-blocking Scanning**: Directory scanning runs without freezing UI
- **Cancellable Operations**: Switch directories mid-scan to cancel current operation
- **Progress Tracking**: Visual progress bar shows scanning status
- **Optimized Rendering**: Efficient map marker and photo grid rendering
- **Smart Viewport**: Map viewport stays stable when editing photo locations

### 🎨 User Experience
- **Full-Screen Interface**: Lightroom-inspired dark theme
- **Collapsible Panels**: Hide/show left and right panels as needed
- **Visual Feedback**: Drag-over indicators, progress bars, and status messages
- **Keyboard Support**: Ctrl/Shift for multi-select, keyboard shortcuts (planned)
- **Responsive UI**: Smooth interactions even with large photo sets

## Technology Stack

- **Framework**: Electron (desktop app with web technologies)
- **Frontend**: React with TypeScript
- **Mapping**: Leaflet with react-leaflet
- **EXIF Processing**:
  - ExifReader for reading metadata
  - piexifjs for writing GPS coordinates
- **Build Tool**: Vite
- **Styling**: CSS with dark theme

## Installation

### Prerequisites
- Node.js 16+ and npm
- Windows (primary platform)

### Setup
```bash
# Clone the repository
git clone <repository-url>
cd photomap

# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build

# Package as executable
npm run package
```

## Usage

### Quick Start
1. **Launch PhotoMap** - Opens in full-screen mode
2. **Browse for Directory** - Use left panel to navigate to your photos folder
3. **View Photos on Map** - Photos with GPS coordinates appear as thumbnail markers
4. **Enable Edit Mode** - Toggle Browse/Edit switch at top of map
5. **Geotag Photos** - Drag photos without GPS from right panel to map
6. **Batch Tagging** - Select multiple photos (Ctrl+Click) and drag together

### Geotagging Workflow
1. Select a directory containing photos
2. Filter for photos without GPS using the checkbox in right panel
3. Switch to Edit mode
4. Select one or more photos
5. Drag to map location
6. Photos automatically save with new GPS coordinates

### Keyboard Shortcuts
- **Ctrl+Click** - Toggle photo selection
- **Shift+Click** - Select range of photos
- **Regular Click** - Select single photo (clears others)

## Features in Detail

### Browse/Edit Mode
- **Browse Mode**: Safe viewing, markers and photos cannot be dragged
- **Edit Mode**: Enable dragging to update GPS coordinates
- Visual indicator at top of map shows current mode

### Photo Filtering
- Show all photos
- Show only photos without GPS coordinates
- Statistics display (X with GPS, Y without GPS)

### GPS Coordinate Formats
PhotoDetails panel shows coordinates in both:
- **DMS** (Degrees, Minutes, Seconds): `51° 30' 26.4" N`
- **DD** (Decimal Degrees): `51.507333`

### Map Controls
- Zoom in/out
- Pan to navigate
- Click photo marker to select and view details
- Auto-fit bounds when loading new directory
- Configurable marker display limit

## Project Status

### ✅ Completed Features
- Core application architecture
- Directory tree browser with lazy loading
- Recursive photo scanning with progress
- Interactive map with OpenStreetMap
- Photo markers with thumbnails
- Drag & drop geotagging (single and batch)
- Photo details panel with EXIF data
- GPS coordinate filtering
- Browse/Edit mode toggle
- Multi-select for batch operations
- Clear location functionality
- Remember last directory
- Auto-fit map to photo bounds
- Cancellable directory scanning

### 🚧 Planned Features
See [TODO.MD](TODO.MD) for complete list. Highlights include:

**Performance Optimizations**:
- SQLite database for photo indexing
- Virtual scrolling for large photo sets
- Marker clustering for map performance
- Thumbnail caching system
- Viewport-based marker loading

**UI/UX Enhancements**:
- Multiple map provider support (Mapbox, Google Maps)
- Keyboard shortcuts
- Settings panel
- Context menu (Show in Explorer)
- Smooth animations

**Advanced Features**:
- GPX track import for automatic geotagging
- Search and filter by date, camera, location
- Export geotagged collections
- Map bookmarks

See [Performance.MD](Performance.MD) for detailed scaling strategy for large photo libraries (10,000+ photos).

## Architecture

```
photomap/
├── electron/           # Electron main process
│   ├── main.ts        # App initialization, IPC handlers
│   ├── preload.ts     # IPC bridge to renderer
│   └── fileSystem.ts  # Photo scanning, EXIF reading/writing
├── src/               # React renderer process
│   ├── components/    # UI components
│   │   ├── DirectoryTree.tsx
│   │   ├── PhotoList.tsx
│   │   ├── PhotoDetails.tsx
│   │   ├── MapView.tsx
│   │   └── ModeToggle.tsx
│   ├── App.tsx        # Main application component
│   └── types.ts       # TypeScript interfaces
└── dist/              # Build output
```

## Development

### File Protocols
- `local-image://` - Load photos from filesystem
- `photomap://thumbnail` - Load map marker thumbnails

### IPC Channels
- `file:getRootDrives` - Get system drives
- `file:scanDirectory` - Scan directory for photos
- `file:scanProgress` - Real-time scanning progress
- `file:cancelScan` - Cancel active scan
- `file:updatePhotoLocation` - Write GPS to EXIF
- `file:clearPhotoLocation` - Remove GPS from EXIF

### Supported Image Formats
- JPEG/JPG (full EXIF support)
- PNG, TIFF, HEIC (read-only)

## Performance Considerations

### Current Limits
- **Photo Grid**: All photos loaded (virtual scrolling planned)
- **Map Markers**: Configurable limit (default: 1000)
- **Directory Scanning**: Progress-tracked, cancellable

### Optimization Strategy
For large collections (10,000+ photos), see [Performance.MD](Performance.MD) for:
- Database-backed photo indexing
- Virtual scrolling implementation
- Marker clustering strategy
- Thumbnail caching system
- Background processing architecture

## Contributing

Contributions are welcome! Areas of interest:
- Performance optimizations for large libraries
- Additional map providers
- UI/UX improvements
- Cross-platform testing (macOS, Linux)
- Documentation

## License

MIT License - See LICENSE file for details

## Acknowledgments

- **Leaflet** - Interactive map library
- **ExifReader** & **piexifjs** - EXIF metadata handling
- **Electron** - Cross-platform desktop framework
- **React** - UI framework

## Support

For issues, feature requests, or questions, please open an issue on GitHub.

---

**PhotoMap** - Organize your photo memories on the map where they belong.
