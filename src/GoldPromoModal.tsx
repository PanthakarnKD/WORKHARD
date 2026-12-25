import GoldStoreModal from './GoldStoreModal'

export default function GoldPromoModal({ onClose }: { onClose: () => void }) {
  return <GoldStoreModal onClose={onClose} initialTab="member" />
}
