/**
 * TextInput - Component for editing text shapes inline
 */

import { useEffect, useRef, useState } from 'react'
import type { Editor } from '../lib/editor/Editor'
import type { TextShape } from '../lib/store/types'

interface TextInputProps {
  editor: Editor
  shape: TextShape
}

export function TextInput({ editor, shape }: TextInputProps) {
  const [value, setValue] = useState(shape.content || '')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // Focus input when mounted
    if (inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [])

  const handleBlur = () => {
    // Commit text editing
    const textTool = editor.getTextTool()
    textTool.commitEditing(value)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleBlur()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      const textTool = editor.getTextTool()
      textTool.cancelEditing()
    }
  }

  // Convert image-space position to screen position
  const screenPos = editor.imageToScreen({ x: shape.x, y: shape.y })

  return (
    <input
      ref={inputRef}
      type="text"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      style={{
        position: 'absolute',
        left: `${screenPos.x}px`,
        top: `${screenPos.y}px`,
        fontSize: `${shape.fontSize}px`,
        color: shape.color,
        border: '2px solid #646cff',
        borderRadius: '4px',
        padding: '2px 4px',
        backgroundColor: 'white',
        outline: 'none',
        fontFamily: 'inherit',
        minWidth: '100px'
      }}
    />
  )
}

