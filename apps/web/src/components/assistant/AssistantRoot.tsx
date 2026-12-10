import { AssistantFab } from './AssistantFab'
import { AssistantPanel } from './AssistantPanel'
import { useAuth } from '@/context/auth-context'
import { useFabPlacement } from '@/hooks/use-fab-placement'
import { useIsMobile } from '@/hooks/use-mobile'
import { layoutRem, remToPx } from '@/lib/rem'

export function AssistantRoot() {
  const { user } = useAuth()
  const userId = user?.userId ?? 'default'
  const isMobile = useIsMobile()
  const blobSizePx = remToPx(layoutRem.fabBlobSize)
  const fabPlacement = useFabPlacement(userId, blobSizePx)

  return (
    <>
      <AssistantFab
        {...fabPlacement}
        userId={userId}
        blobSizePx={blobSizePx}
        isMobile={isMobile}
      />
      <AssistantPanel
        {...fabPlacement}
        blobSizePx={blobSizePx}
        isMobile={isMobile}
      />
    </>
  )
}