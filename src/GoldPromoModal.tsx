import { lazy, Suspense } from 'react'

const GoldStoreModal = lazy(() => import('./GoldStoreModal'))

export default function GoldPromoModal({ onClose }: { onClose: () => void }) {
  return (
    <Suspense fallback={null}>
      <GoldStoreModal onClose={onClose} initialTab="member" />
    </Suspense>
  )
}
