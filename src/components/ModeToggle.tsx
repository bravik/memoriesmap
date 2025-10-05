import './ModeToggle.css'

interface ModeToggleProps {
  mode: 'browse' | 'edit'
  onModeChange: (mode: 'browse' | 'edit') => void
}

function ModeToggle({ mode, onModeChange }: ModeToggleProps) {
  return (
    <div className="mode-toggle">
      <button
        className={`mode-button ${mode === 'browse' ? 'active' : ''}`}
        onClick={() => onModeChange('browse')}
      >
        <span className="mode-icon">👁️</span>
        Browse
      </button>
      <button
        className={`mode-button ${mode === 'edit' ? 'active' : ''}`}
        onClick={() => onModeChange('edit')}
      >
        <span className="mode-icon">✏️</span>
        Edit
      </button>
    </div>
  )
}

export default ModeToggle
