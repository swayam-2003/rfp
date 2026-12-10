import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { EyeOff } from 'lucide-react'
import { AssistantCharacterBlob } from '@/components/assistant/AssistantCharacterBlob'
import { useAssistant } from '@/context/assistant-context'
import { useFabDrag } from '@/hooks/use-fab-drag'
import { ASSISTANT_NAME } from '@/lib/assistant-brand'
import {
  clampMenuPosition,
  type FabPlacement,
  type FabSafeArea,
} from '@/lib/fab-placement'
import { cn } from '@/lib/utils'
import './assistant-chrome.css'

type AssistantFabProps = {
  placement: FabPlacement
  setPlacement: (placement: FabPlacement) => void
  safeArea: FabSafeArea
  userId: string
  blobSizePx: number
  isMobile: boolean
}

export function AssistantFab({
  placement,
  setPlacement,
  safeArea,
  userId,
  blobSizePx,
  isMobile,
}: AssistantFabProps) {
  const { fabVisible, setFabVisibleState, openAssistant } = useAssistant()

  const anchorRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const [menuPos, setMenuPos] = useState<{ left: number; top: number } | null>(null)

  const { startDrag, suppressClickRef } = useFabDrag({
    anchorRef,
    setPlacement,
    userId,
    safeArea,
    blobSizePx,
    deferPreventDefault: isMobile,
  })

  const handleFabClick = useCallback(() => {
    if (suppressClickRef.current) return
    openAssistant()
  }, [openAssistant, suppressClickRef])

  useEffect(() => {
    if (!menu) return
    function onPointerDown(e: PointerEvent) {
      if (menuRef.current?.contains(e.target as Node)) return
      setMenu(null)
    }
    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [menu])

  useLayoutEffect(() => {
    if (!menu || !menuRef.current) {
      setMenuPos(null)
      return
    }
    const { width, height } = menuRef.current.getBoundingClientRect()
    setMenuPos(clampMenuPosition(menu.x, menu.y, width, height))
  }, [menu])

  if (!fabVisible) return null

  const anchorStyle: CSSProperties = {
    bottom: placement.bottomPx,
    right: placement.rightPx,
    width: blobSizePx,
    height: blobSizePx,
  }

  return (
    <>
      <div
        ref={anchorRef}
        className={cn('assistant-fab-anchor', placement.isCustom && 'assistant-fab-anchor--custom')}
        style={anchorStyle}
        onContextMenu={(e) => {
          e.preventDefault()
          setMenu({ x: e.clientX, y: e.clientY })
        }}
      >
        <AssistantCharacterBlob
          sizePx={blobSizePx}
          glowEnabled
          dragMode={isMobile ? 'blob' : 'handle'}
          onDragPointerDown={startDrag}
          onClick={handleFabClick}
          ariaLabel={`Open ${ASSISTANT_NAME}`}
          className="assistant-fab__blob"
        />
      </div>

      {menu ? (
        <div
          ref={menuRef}
          className="fixed z-[80] min-w-[10rem] max-w-[min(14rem,calc(100vw-1rem))] rounded-lg border border-border bg-card py-1 shadow-lg"
          style={
            menuPos
              ? { left: menuPos.left, top: menuPos.top }
              : { left: menu.x, top: menu.y, visibility: 'hidden' }
          }
          role="menu"
        >
          <button
            type="button"
            role="menuitem"
            className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted/60"
            onClick={() => {
              setFabVisibleState(false)
              setMenu(null)
            }}
          >
            <EyeOff className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            Hide {ASSISTANT_NAME}
          </button>
          <p className="border-t border-border px-3 py-2 text-[length:var(--font-size-micro)] leading-snug text-muted-foreground">
            Search <strong>{ASSISTANT_NAME}</strong> or open Assistant in Settings to show again.
          </p>
        </div>
      ) : null}
    </>
  )
}