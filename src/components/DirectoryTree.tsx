import { useState, useEffect } from 'react'
import { DirectoryNode } from '../types'
import './DirectoryTree.css'

interface DirectoryTreeProps {
  onDirectorySelect: (path: string) => void
  selectedPath?: string | null
}

interface TreeNodeProps {
  node: DirectoryNode
  onSelect: (path: string) => void
  level: number
  selectedPath?: string | null
  initialExpandPath?: string | null
}

function TreeNode({ node, onSelect, level, selectedPath, initialExpandPath }: TreeNodeProps) {
  // Check if this node is on the path to the initially selected directory
  const isOnExpandPath = initialExpandPath?.startsWith(node.path) || false
  const [isExpanded, setIsExpanded] = useState(isOnExpandPath)
  const [children, setChildren] = useState<DirectoryNode[]>(node.children || [])
  const [isLoading, setIsLoading] = useState(false)
  const [hasLoadedChildren, setHasLoadedChildren] = useState(!!node.children)
  const isSelected = selectedPath === node.path

  // Auto-load children if this node is on the expand path
  useEffect(() => {
    if (isOnExpandPath && !hasLoadedChildren) {
      const loadChildren = async () => {
        setIsLoading(true)
        try {
          const loadedChildren = await window.electronAPI.getDirectoryChildren(node.path)
          setChildren(loadedChildren)
          setHasLoadedChildren(true)
        } catch (error) {
          console.error('Error loading directory children:', error)
          setChildren([])
        } finally {
          setIsLoading(false)
        }
      }
      loadChildren()
    }
  }, [isOnExpandPath, hasLoadedChildren, node.path])

  const handleToggle = async (e: React.MouseEvent) => {
    e.stopPropagation()

    // If not expanded, expand and load children if needed
    if (!isExpanded) {
      setIsExpanded(true)

      // Lazy load children if not already loaded
      if (!hasLoadedChildren) {
        setIsLoading(true)
        try {
          const loadedChildren = await window.electronAPI.getDirectoryChildren(node.path)
          setChildren(loadedChildren)
          setHasLoadedChildren(true)
        } catch (error) {
          console.error('Error loading directory children:', error)
          setChildren([])
        } finally {
          setIsLoading(false)
        }
      }
    } else {
      // Collapse
      setIsExpanded(false)
    }
  }

  const handleSelect = () => {
    onSelect(node.path)
  }

  const hasChildren = children.length > 0 || !hasLoadedChildren

  return (
    <div className="tree-node">
      <div
        className={`tree-node-label ${isSelected ? 'selected' : ''}`}
        style={{ paddingLeft: `${level * 16}px` }}
      >
        <span
          className="tree-icon"
          onClick={handleToggle}
          style={{ visibility: hasChildren ? 'visible' : 'hidden' }}
        >
          {isLoading ? '⏳' : isExpanded ? '▼' : '▶'}
        </span>
        <span className="folder-icon" onClick={handleSelect}>
          {level === 0 ? '💾' : '📁'}
        </span>
        <span className="node-name" onClick={handleSelect}>{node.name}</span>
      </div>
      {isExpanded && children.length > 0 && (
        <div className="tree-children">
          {children.map((child, index) => (
            <TreeNode
              key={`${child.path}-${index}`}
              node={child}
              onSelect={onSelect}
              level={level + 1}
              selectedPath={selectedPath}
              initialExpandPath={initialExpandPath}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default function DirectoryTree({ onDirectorySelect, selectedPath }: DirectoryTreeProps) {
  const [drives, setDrives] = useState<DirectoryNode[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [initialExpandPath] = useState(selectedPath)

  useEffect(() => {
    loadRootDrives()
  }, [])

  const loadRootDrives = async () => {
    setIsLoading(true)
    try {
      const rootDrives = await window.electronAPI.getRootDrives()
      setDrives(rootDrives)
    } catch (error) {
      console.error('Error loading root drives:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="directory-tree">
      <div className="directory-tree-header">
        <h3>File Browser</h3>
      </div>
      <div className="directory-tree-content">
        {isLoading ? (
          <div className="loading-state">
            <p>Loading drives...</p>
          </div>
        ) : drives.length === 0 ? (
          <div className="empty-state">
            <p>No drives found</p>
          </div>
        ) : (
          drives.map((drive, index) => (
            <TreeNode
              key={`${drive.path}-${index}`}
              node={drive}
              onSelect={onDirectorySelect}
              level={0}
              selectedPath={selectedPath}
              initialExpandPath={initialExpandPath}
            />
          ))
        )}
      </div>
    </div>
  )
}
