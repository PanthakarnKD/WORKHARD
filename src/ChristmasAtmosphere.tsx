import { useEffect, useRef, useState } from 'react'
import { useLocale } from './locale'
import { useLocalWorkspace } from './localWorkspace'
import { localDate } from './roomProcessDates'

type Gift = { id: number; x: number; y: number; coins: 1 | 2 }

const MIN_DROP_MS = 5 * 60 * 1000 // 5 minutes
const MAX_DROP_MS = 10 * 60 * 1000 // 10 minutes
const SANTA_DAILY_CAP = 20

function randomDropCoins(): 1 | 2 {
  return Math.random() < 0.5 ? 1 : 2
}

export default function ChristmasAtmosphere() {
  const { t, locale } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const { data, collectGift } = useLocalWorkspace()
  const [gifts, setGifts] = useState<Gift[]>([])
  const [message, setMessage] = useState('')
  const nextId = useRef(0)
  const sleighRef = useRef<HTMLButtonElement | null>(null)

  const today = localDate()
  const earnedToday = data.santaGoldDate === today ? data.santaGoldToday : 0
  const reachedCap = earnedToday >= SANTA_DAILY_CAP

  // Automatic random Santa gift drop every 5-10 minutes (1-2 Gold, max 20 Gold/day)
  useEffect(() => {
    if (reachedCap) return
    let timer: number | null = null
    const scheduleNext = () => {
      const delay =
        MIN_DROP_MS + Math.floor(Math.random() * (MAX_DROP_MS - MIN_DROP_MS))
      timer = window.setTimeout(() => {
        const rect = sleighRef.current?.getBoundingClientRect()
        const x =
          rect && window.innerWidth > 0
            ? Math.max(
                8,
                Math.min(
                  92,
                  ((rect.left + rect.width / 2) / window.innerWidth) * 100,
                ),
              )
            : 18 + Math.random() * 64
        const gift: Gift = {
          id: nextId.current++,
          x,
          y: 26 + Math.random() * 34,
          coins: randomDropCoins(),
        }
        setGifts((current) => [...current.slice(-3), gift])
        scheduleNext()
      }, delay)
    }
    scheduleNext()
    return () => {
      if (timer !== null) window.clearTimeout(timer)
    }
  }, [reachedCap])

  return (
    <div className="christmas-atmosphere">
      <div className="snowfall" aria-hidden="true">
        {Array.from({ length: 42 }, (_, index) => (
          <i
            key={index}
            style={
              {
                left: `${(index * 37 + 3) % 100}%`,
                '--size': `${3 + (index % 4) * 1.3}px`,
                '--duration': `${12 + (index % 7) * 2.4}s`,
                '--delay': `-${(index * 1.73) % 24}s`,
                '--drift': `${index % 2 ? 42 : -38}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <button
        ref={sleighRef}
        className="sleigh-flight"
        aria-label={t('santaGift')}
        onClick={(event) => {
          if (reachedCap) {
            setMessage(
              l(
                'รับครบ 20 Gold จากซานต้าวันนี้แล้ว พรุ่งนี้มาใหม่นะ!',
                'Daily 20 Gold Santa limit reached. Come back tomorrow!',
              ),
            )
            return
          }
          const rect = event.currentTarget.getBoundingClientRect()
          const gift: Gift = {
            id: nextId.current++,
            x: Math.max(
              4,
              Math.min(
                96,
                ((rect.left + rect.width / 2) / window.innerWidth) * 100,
              ),
            ),
            y: 30 + Math.random() * 38,
            coins: randomDropCoins(),
          }
          setGifts((current) => [...current.slice(-4), gift])
          setMessage('')
        }}
      >
        <svg viewBox="0 0 200 70" className="sleigh-art" aria-hidden="true">
          <defs>
            <filter id="s3dShadow" x="-15%" y="-15%" width="130%" height="145%">
              <feDropShadow
                dx="0"
                dy="3"
                stdDeviation="2.5"
                floodColor="#1e293b"
                floodOpacity="0.28"
              />
            </filter>
            <linearGradient id="s3dRed" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff6b6b" />
              <stop offset="50%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#991b1b" />
            </linearGradient>
            <linearGradient id="s3dGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <radialGradient id="s3dSkin" cx="38%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#ffe4cc" />
              <stop offset="65%" stopColor="#f5be96" />
              <stop offset="100%" stopColor="#d99264" />
            </radialGradient>
            <radialGradient id="s3dFur" cx="40%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#e2e8f0" />
            </radialGradient>
            <linearGradient id="s3dDeer" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d8a378" />
              <stop offset="55%" stopColor="#a86f46" />
              <stop offset="100%" stopColor="#6f4324" />
            </linearGradient>
            <radialGradient id="s3dNose" cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#ff9a9a" />
              <stop offset="50%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#991b1b" />
            </radialGradient>
          </defs>

          <g filter="url(#s3dShadow)">
            {/* Metallic 3D sleigh runners */}
            <path
              d="M6 56q22 9 54 0c5-1.5 8-5 5-8"
              fill="none"
              stroke="url(#s3dGold)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path d="M22 50v7m22-7v7" stroke="url(#s3dGold)" strokeWidth="2.6" />

            {/* Gift sack behind Santa (3D volume) */}
            <ellipse cx="18" cy="34" rx="10" ry="11" fill="#854d0e" />
            <ellipse cx="16.5" cy="32.5" rx="8.5" ry="9.5" fill="#ca8a04" />
            <rect x="13" y="21" width="6" height="4" rx="1.5" fill="#dc2626" />

            {/* 3D Sculpted Sleigh Body */}
            <path
              d="M10 47q5-5 8-15h34q-2 15-16 19H19q-7 0-9-4Z"
              fill="url(#s3dRed)"
              stroke="#7f1d1d"
              strokeWidth="1.4"
            />
            {/* Gold trim highlight on sleigh */}
            <path
              d="M16 41q14 3 31-2"
              fill="none"
              stroke="url(#s3dGold)"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d="M18 33h32"
              stroke="#fca5a5"
              strokeWidth="1.2"
              strokeOpacity="0.7"
            />

            {/* 3D Santa torso & belt */}
            <ellipse cx="34" cy="34" rx="11" ry="10" fill="url(#s3dRed)" />
            <path d="M24 36h20" stroke="#1e293b" strokeWidth="3" />
            <rect
              x="31.5"
              y="33.8"
              width="5"
              height="4.4"
              rx="1"
              fill="url(#s3dGold)"
            />

            {/* 3D Santa head, rosy cheeks & fluffy beard */}
            <circle cx="34" cy="21" r="8.2" fill="url(#s3dSkin)" />
            <circle cx="30.5" cy="22" r="1.6" fill="#fda4af" opacity="0.7" />
            <circle cx="37.5" cy="22" r="1.6" fill="#fda4af" opacity="0.7" />
            <circle cx="31.8" cy="19.5" r="1.1" fill="#1e293b" />
            <circle cx="36.2" cy="19.5" r="1.1" fill="#1e293b" />
            <path
              d="M25.5 22.5q8.5 14 17 0-2.5 10.5-8.5 10.5t-8.5-10.5Z"
              fill="url(#s3dFur)"
            />

            {/* 3D Santa Hat with glossy highlight & pom-pom */}
            <path
              d="M25 16q4-13 16-11l4 9-18 3Z"
              fill="url(#s3dRed)"
            />
            <path
              d="M24.5 16.2l19.5-3.2"
              stroke="url(#s3dFur)"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <circle cx="44" cy="6.5" r="3.6" fill="url(#s3dFur)" />

            {/* Golden reins */}
            <path
              d="M46 39q30 14 64 0m-60 2q50 18 96-3"
              fill="none"
              stroke="url(#s3dGold)"
              strokeWidth="1.4"
            />

            {/* 3D Reindeer pair (front reindeer is Rudolph with glowing red nose) */}
            {[94, 146].map((x, index) => (
              <g key={x} transform={`translate(${x} ${index ? 2 : 7})`}>
                {/* Back legs */}
                <path
                  d="M6 34l-5 11m14-10l5 10"
                  stroke="#6f4324"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                {/* 3D Body */}
                <ellipse cx="14" cy="31" rx="16" ry="8.5" fill="url(#s3dDeer)" />
                {/* Belly highlight */}
                <ellipse
                  cx="13"
                  cy="28"
                  rx="11"
                  ry="3.5"
                  fill="#f3cba5"
                  opacity="0.35"
                />
                {/* Front legs */}
                <path
                  d="M22 36l6 9m-2-10l7 7"
                  stroke="#85512c"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                {/* Neck & 3D Head */}
                <path d="M23 31l6-14 8 1-3 16Z" fill="url(#s3dDeer)" />
                <ellipse cx="36" cy="18" rx="9" ry="6" fill="url(#s3dDeer)" />
                {/* Red harness collar + golden bell */}
                <path
                  d="M25 26l9 3.5"
                  stroke="url(#s3dRed)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <circle cx="33" cy="30.5" r="2.2" fill="url(#s3dGold)" />
                {/* Antlers */}
                <path
                  d="M30 14l-5-9m5 9l2-11m-5 6l-4-3m10 3l5-5"
                  stroke="#5c361a"
                  strokeWidth="2.2"
                  fill="none"
                  strokeLinecap="round"
                />
                {/* Eye + highlight */}
                <circle cx="39" cy="17" r="1.5" fill="#1e293b" />
                <circle cx="39.5" cy="16.5" r="0.5" fill="#ffffff" />
                {/* Glowing 3D Rudolph Nose */}
                <circle
                  cx="45"
                  cy="19.5"
                  r={index ? 3.2 : 2.2}
                  fill={index ? 'url(#s3dNose)' : '#5c361a'}
                />
                {index === 1 && (
                  <circle
                    cx="45"
                    cy="19.5"
                    r="6"
                    fill="#ef4444"
                    opacity="0.25"
                  />
                )}
              </g>
            ))}
          </g>
        </svg>
      </button>
      {gifts.map((gift) => (
        <button
          key={gift.id}
          className="falling-gift"
          style={{ left: gift.x + '%', top: gift.y + '%' }}
          aria-label={t('collectGift')}
          onClick={() => {
            const res = collectGift(gift.coins)
            setGifts((current) => current.filter((item) => item.id !== gift.id))
            if (res.awarded > 0) {
              setMessage(t('giftCollected') + ' +' + res.awarded + ' 🪙')
            } else {
              setMessage(
                l(
                  'รับครบ 20 Gold จากซานต้าวันนี้แล้ว!',
                  'Daily 20 Gold Santa limit reached!',
                ),
              )
            }
          }}
        >
          🎁
        </button>
      ))}
      <div className="gift-message" role="status">
        {message}
      </div>
    </div>
  )
}
