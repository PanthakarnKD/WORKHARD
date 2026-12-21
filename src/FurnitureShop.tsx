import { useState } from 'react'
import { Coins } from 'lucide-react'
import { furnitureCatalog } from './furnitureCatalog'
import { useLocale, type MessageKey } from './locale'
import { useLocalWorkspace } from './localWorkspace'

const names: Record<string, MessageKey> = {
  basic: 'furnitureBasic',
  modern: 'furnitureModern',
  studio: 'furnitureStudio',
  executive: 'furnitureExecutive',
  luxury: 'furnitureLuxury',
  coffeeTable: 'coffeeTable',
  fan: 'fan',
  plant: 'plant',
  flowers: 'flowers',
  rug: 'rug',
  lamp: 'lamp',
  sofa: 'sofa',
}

export default function FurnitureShop({ roomId }: { roomId: string }) {
  const { t, locale } = useLocale()
  const { data, purchaseFurniture } = useLocalWorkspace()
  const [message, setMessage] = useState<MessageKey | null>(null)
  const format = (amount: number) => amount.toLocaleString(locale)
  return (
    <section className="furniture-shop">
      <div className="shop-heading">
        <h2>{t('furnitureShop')}</h2>
        <span className="coin-balance">
          <Coins size={18} /> {format(data.goldCoins)} {t('goldCoins')}
        </span>
      </div>
      <p>{t('shopNote')}</p>
      <div className="shop-grid">
        {furnitureCatalog.map((item) => (
          <article className="shop-card" key={item.id}>
            <span className="shop-icon" aria-hidden="true">
              {item.icon}
            </span>
            <strong>{t(names[item.id])}</strong>
            <span className="shop-price">
              <Coins size={15} /> {format(item.price)}
            </span>
            <button
              disabled={data.goldCoins < item.price}
              onClick={() =>
                setMessage(
                  purchaseFurniture(roomId, item.id)
                    ? 'purchaseDone'
                    : 'insufficientCoins',
                )
              }
            >
              {t('buyPlace')}
            </button>
          </article>
        ))}
      </div>
      <div role="status" className="shop-status">
        {message && t(message)}
      </div>
    </section>
  )
}
