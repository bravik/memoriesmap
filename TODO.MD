# Photo Geotagging Electron App - Implementation Plan

## Project Overview
Electron desktop app for Windows that allows drag-and-drop geotagging of photos on an interactive map, with a Lightroom-inspired full-screen interface.

## Technology Stack
- **Electron**: Desktop application framework
- **Mapping Library**: Leaflet or Mapbox GL JS (configurable providers)
- **Image Processing**: exif-parser or exifreader for reading metadata, piexifjs for writing
- **UI Framework**: React
- **File System**: Node.js fs/path modules with recursive directory scanning
- **State Management**: Redux/Zustand or Pinia (depending on framework choice)

## Core Architecture

### 1. Electron Main Process
- Window management (full-screen capabilities)
- File system access and directory traversal
- EXIF metadata reading/writing operations
- IPC communication with renderer process

### 2. Renderer Process
- Map component with provider switching capability
- Directory tree navigation panel (left sidebar)
- Photo grid/list panel (right sidebar)
- Drag-and-drop event handling
- Photo preview thumbnails on map

### 3. Data Layer
- Photo metadata cache (location, path, dimensions, EXIF data)
- Directory tree structure
- Performance optimization: virtual scrolling, lazy loading

## Implementation Phases

### Phase 1: Project Setup & Core Infrastructure
- [✅] Initialize Electron project with build configuration
- [✅] Set up chosen UI framework (React)
- [✅] Configure development and production builds
- [✅] Implement main process window creation (full-screen support)
- [✅] Set up IPC communication channels between main and renderer

### Phase 2: File System & EXIF Management
- [✅] Implement recursive directory scanning in main process
- [✅] Create file watcher for directory changes
- [✅] Implement EXIF reading (GPS coordinates extraction)
- [✅] Implement EXIF writing (GPS coordinate updates)
- [✅] Build photo metadata cache system
- [✅] Filter supported image formats (JPEG, PNG, etc.)

### Phase 3: Left Panel - Directory Tree
- [✅] Create collapsible left sidebar component
- [✅] Implement directory tree visualization
- [✅] Add directory selection handling
- [✅] Trigger recursive photo scan on directory selection
- [✅] Display loading states during scanning

### Phase 4: Map Component
- [✅] Integrate base mapping library (Leaflet/Mapbox)
- [✅] Implement map provider switcher (OSM, Mapbox, Google Maps, etc.)
- [✅] Create photo marker component (small square previews)
- [✅] Implement marker clustering for performance
- [✅] Add configurable display limit for markers
- [✅] Create browse/edit mode toggle at top of map
- [✅] Disable dragging in browse mode, enable in edit mode

### Phase 5: Right Panel - Photo Grid
- [✅] Create collapsible right sidebar component
- [✅] Implement photo grid with virtual scrolling
- [✅] Add "no location" filter toggle at top
- [✅] Implement photo click handler (focus map + zoom) (if photo has location)
- [✅] Display photo metadata on selection
- [✅] Show loading states during photo loading

### Phase 6: Drag & Drop Functionality
- [✅] Implement drag source from right panel photos only for photos without location
- [✅] Implement drop target on map (only in edit mode) only for photos without location
- [✅] Calculate lat/lng from drop coordinates
- [✅] Update EXIF data when photo dropped
- [✅] Implement marker dragging on map (edit mode only)
- [✅] Update EXIF data when marker moved
- [✅] Add visual feedback during drag operations
- [✅] Update UI (PhotoList and PhotoDetails) after location changes
- [ ] Implement undo/redo for location changes (optional)
- [✅] Add a button to clear location data for a photo

### Phase 7: Performance Optimization
- [ ] If i select a directory with too many photos, the app will freeze until loaded all. Can we make it not freeze. Show some progress indicator of reading files in directory. Cancel current operation when I select another dir.
- [ ] Implement photo marker limit configuration
- [ ] Add marker clustering/aggregation
- [ ] Implement viewport-based marker loading
- [ ] Optimize thumbnail generation and caching
- [ ] Add debouncing for map movement events
- [ ] Implement lazy loading for right panel photos

### Phase 8: UI/UX Polish
- [✅] Remember last directory selection
- [ ] Add keyboard shortcuts (toggle panels, modes)
- [ ] Implement smooth map transitions and animations
- [ ] Add confirmation dialogs for bulk operations
- [ ] Create settings panel for configuration
- [ ] Add error handling and user notifications
- [ ] When selected directory has photos with location tag, zoom the map to the frame, which contains all photos with location tag, but with max zoom level. Leave some margin around the frame.

### Phase 9: Additional Features
- [ ] Batch geotagging (assign same location to multiple photos)
- [ ] Search/filter photos by location, date, or name
- [ ] Export geotagged photos or location data
- [ ] Import GPX tracks for automatic geotagging
- [ ] Map bookmarks/saved locations

### Phase 10: Testing & Packaging
- [ ] Test with large photo libraries (performance testing)
- [ ] Test EXIF writing across different image formats
- [ ] Cross-platform testing (if applicable)
- [ ] Build production Electron package
- [ ] Create installer for Windows

## Key Technical Considerations

### EXIF Handling
- Use piexifjs or exiftool-vendored for reliable GPS writing
- GPS format: latitude/longitude in degrees, minutes, seconds
- Preserve existing EXIF data when updating location
- Handle images without EXIF data gracefully

### Performance Constraints
- Limit visible markers (default: 1000, configurable)
- Use marker clustering when count exceeds limit
- Generate thumbnails asynchronously
- Cache processed photo metadata in memory/IndexedDB

### Map Providers
- OpenStreetMap (free, default)
- Mapbox (requires API key)
- Google Maps (requires API key)
- Satellite/terrain layer options

### File Operations
- Read-only operations in browse mode
- Require edit mode for any metadata changes
- Create backup of original files (optional setting)
- Handle file permission errors gracefully

## UI Layout Structure

```
┌─────────────────────────────────────────────────────────────┐
│  [Browse/Edit Toggle]              [Settings]               │
├───────┬─────────────────────────────────────────────┬───────┤
│       │                                             │       │
│ Dir   │                                             │ ┌───┐ │
│ Tree  │              MAP COMPONENT                  │ │ F │ │
│       │         (with photo markers)                │ │ i │ │
│ [+/-] │                                             │ │ l │ │
│       │                                             │ │ t │ │
│       │                                             │ │ e │ │
│       │                                             │ │ r │ │
│       │                                             │ └───┘ │
│       │                                             │       │
│       │                                             │ Photo │
│       │                                             │ Grid  │
└───────┴─────────────────────────────────────────────┴───────┘
```

## Development Commands
*To be determined based on chosen build setup*
- `npm install` - Install dependencies
- `npm run dev` - Start development mode with hot reload
- `npm run build` - Build production app
- `npm run package` - Create distributable package

## Next Steps
1. Choose UI framework (React recommended for Electron ecosystem)
2. Choose mapping library (Leaflet for simplicity, Mapbox for features)
3. Set up initial Electron + framework boilerplate
4. Begin Phase 1 implementation
