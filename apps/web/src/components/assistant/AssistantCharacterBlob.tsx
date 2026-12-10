import { Hand } from 'lucide-react'
import { ASSISTANT_NAME } from '@/lib/assistant-brand'
import { cn } from '@/lib/utils'
import './assistant-character-blob.css'

export type AssistantBlobDragMode = 'handle' | 'blob' | 'none'

type AssistantCharacterBlobProps = {
  sizePx?: number
  glowEnabled?: boolean
  dragMode?: AssistantBlobDragMode
  onDragPointerDown?: (event: React.PointerEvent<HTMLElement>) => void
  className?: string
  onClick?: () => void
  ariaLabel?: string
}

function BlobVisual() {
  return (
    <div className="assistant-character-blob__morph">
      <div className="assistant-character-blob__highlight" />
      <div className="assistant-character-blob__eyes">
        <span className="assistant-character-blob__eye" />
        <span className="assistant-character-blob__eye" />
      </div>
    </div>
  )
}

export function AssistantCharacterBlob({
  sizePx = 56,
  glowEnabled = true,
  dragMode = 'none',
  onDragPointerDown,
  className,
  onClick,
  ariaLabel = `Open ${ASSISTANT_NAME}`,
}: AssistantCharacterBlobProps) {
  const blobClassName = cn(
    'assistant-character-blob',
    glowEnabled && 'assistant-character-blob--glow',
  )
  const blobStyle = { width: sizePx, height: sizePx }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (!onClick) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onClick()
    }
  }

  if (dragMode === 'blob' && onDragPointerDown) {
    return (
      <button
        type="button"
        onClick={onClick}
        onPointerDown={onDragPointerDown}
        aria-label={ariaLabel}
        title="Drag to move, tap to open"
        className={cn(
          'assistant-character-blob-wrap assistant-character-blob-wrap--blob-drag relative overflow-visible rounded-full border-0 bg-transparent p-0 cursor-grab active:cursor-grabbing touch-none',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--apple-primary-focus)]',
          className,
        )}
      >
        <div className={blobClassName} style={blobStyle}>
          <BlobVisual />
        </div>
      </button>
    )
  }

  if (onClick && dragMode === 'none') {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        className={cn(
          'assistant-character-blob-wrap relative cursor-pointer overflow-visible rounded-full border-0 bg-transparent p-0',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--apple-primary-focus)]',
          className,
        )}
      >
        <div className={blobClassName} style={blobStyle}>
          <BlobVisual />
        </div>
      </button>
    )
  }

  return (
    <div className={cn('assistant-character-blob-wrap relative overflow-visible', className)}>
      {dragMode === 'handle' && onDragPointerDown ? (
        <button
          type="button"
          className="assistant-character-blob__drag-handle"
          aria-label="Drag assistant to reposition"
          onPointerDown={onDragPointerDown}
          onClick={(event) => event.stopPropagation()}
        >
          <Hand className="assistant-character-blob__drag-handle-icon" aria-hidden />
        </button>
      ) : null}
      <div
        className={cn(
          blobClassName,
          onClick &&
            'cursor-pointer rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--apple-primary-focus)]',
        )}
        style={blobStyle}
        {...(onClick
          ? {
              role: 'button',
              tabIndex: 0,
              onClick,
              onKeyDown: handleKeyDown,
              'aria-label': ariaLabel,
            }
          : {})}
      >
        <BlobVisual />
      </div>
    </div>
  )
}