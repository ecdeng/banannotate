/**
 * Toolbar - UI for selecting tools
 */

import { useStore } from '../lib/store/useStore'
import type { Editor } from '../lib/editor/Editor'
import type { ToolType } from '../lib/editor/Editor'

interface ToolbarProps {
  editor: Editor
}

export function Toolbar({ editor }: ToolbarProps) {
  const currentTool = editor.getCurrentTool()

  const tools: { type: ToolType; label: string; shortcut: string }[] = [
    { type: 'select', label: 'Select', shortcut: 'V' },
    { type: 'circle', label: 'Circle', shortcut: 'C' },
    { type: 'arrow', label: 'Arrow', shortcut: 'A' },
    { type: 'text', label: 'Text', shortcut: 'T' }
  ]

  return (
    <div style={{ display: 'flex', gap: '0.5rem', padding: '1rem', borderBottom: '1px solid #ccc' }}>
      {tools.map(tool => (
        <button
          key={tool.type}
          onClick={() => editor.setTool(tool.type)}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid #ccc',
            borderRadius: '4px',
            backgroundColor: currentTool === tool.type ? '#646cff' : 'white',
            color: currentTool === tool.type ? 'white' : 'black',
            cursor: 'pointer',
            fontWeight: currentTool === tool.type ? 'bold' : 'normal'
          }}
          title={`${tool.label} (${tool.shortcut})`}
        >
          {tool.label} ({tool.shortcut})
        </button>
      ))}
    </div>
  )
}

