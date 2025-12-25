import { useState } from 'react'
import { BanannotateStore } from '../lib/store/Store'
import { loadImageFromFile } from '../lib/store/ImageAssets'

interface ImageUploadProps {
  store: BanannotateStore
}

/**
 * ImageUpload component
 * Handles drag-and-drop and file picker for image uploads
 * Creates a new page for each uploaded image
 */
export function ImageUpload({ store }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return

    setUploading(true)
    setError(null)

    try {
      for (const file of Array.from(files)) {
        const asset = await loadImageFromFile(file)
        store.addPage(asset)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred')
    } finally {
      setUploading(false)
    }
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    handleFiles(e.dataTransfer.files)
  }

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files)
    // Reset input so same file can be selected again
    e.target.value = ''
  }

  return (
    <div style={{ width: '100%' }}>
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        style={{
          width: '100%',
          border: `2px dashed ${isDragging ? '#646cff' : '#ccc'}`,
          borderRadius: '8px',
          padding: '2rem',
          textAlign: 'center',
          backgroundColor: isDragging ? '#f0f0ff' : '#fafafa',
          transition: 'all 0.2s',
          cursor: 'pointer',
          boxSizing: 'border-box'
        }}
      >
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          onChange={handleFileInput}
          disabled={uploading}
          style={{ display: 'none' }}
          id="image-upload-input"
        />
        <label
          htmlFor="image-upload-input"
          style={{
            cursor: uploading ? 'not-allowed' : 'pointer',
            display: 'block'
          }}
        >
          {uploading ? (
            <div>
              <div>Uploading...</div>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>
                📁 Drop images here or click to browse
              </div>
              <div style={{ fontSize: '0.9rem', color: '#666' }}>
                Supports PNG, JPG, WebP (max 50MB, 8192px per side)
              </div>
            </div>
          )}
        </label>
      </div>

      {error && (
        <div
          style={{
            marginTop: '1rem',
            padding: '0.75rem',
            backgroundColor: '#ffebee',
            color: '#c62828',
            borderRadius: '4px',
            border: '1px solid #ef5350'
          }}
        >
          <strong>Error:</strong> {error}
        </div>
      )}
    </div>
  )
}

