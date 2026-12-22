import { useRef, useState } from 'react'
import { useLocale } from './locale'
import { useLocalWorkspace } from './localWorkspace'

type Gift = { id: number; x: number; y: number; coins: 25 | 50 | 100 }

export default function ChristmasAtmosphere() {
  const { t } = useLocale()
  const { collectGift } = useLocalWorkspace()
  const [gifts, setGifts] = useState<Gift[]>([])
  const [message, setMessage] = useState('')
  const nextId = useRef(0)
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
        className="sleigh-flight"
        aria-label={t('santaGift')}
        onClick={(event) => {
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
            coins: ([25, 50, 100] as const)[Math.floor(Math.random() * 3)],
          }
          setGifts((current) => [...current.slice(-4), gift])
          setMessage('')
        }}
      >
        <svg viewBox="0 0 180 58" className="sleigh-art" aria-hidden="true">
          <path
            d="M4 49q17 8 43 0"
            fill="none"
            stroke="#d9a33f"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M10 43q4-3 7-10h28q-1 12-13 14H18q-6 0-8-4"
            fill="#c94848"
            stroke="#a7353b"
            strokeWidth="1.5"
          />
          <path d="M17 39h22" stroke="#f5cc70" strokeWidth="2" />
          <path d="M20 46v4m15-5v5" stroke="#c38c35" strokeWidth="2" />
          <path d="M20 32q1-10 9-10t10 11" fill="#d74748" />
          <circle cx="29" cy="19" r="7" fill="#f3c39e" />
          <path d="M22 21q7 13 14 0-2 9-7 9t-7-9" fill="#fff9ef" />
          <path d="M21 14q3-11 13-10l4 8-15 3z" fill="#d74748" />
          <path
            d="M21 14l16-3"
            stroke="#fff9ef"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="37" cy="5" r="3" fill="#fff9ef" />
          <path
            d="M39 35q27 13 58 0m-54 1q45 17 86-2"
            fill="none"
            stroke="#b38348"
            strokeWidth="1.2"
          />
          {[83, 130].map((x, index) => (
            <g key={x} transform={`translate(${x} ${index ? 0 : 5})`}>
              <ellipse cx="13" cy="30" rx="15" ry="7" fill="#b9825d" />
              <path d="M23 30l5-13 7 1-2 15z" fill="#b9825d" />
              <ellipse cx="34" cy="18" rx="8" ry="5" fill="#c79269" />
              <path
                d="M28 15l-4-8m4 8 2-10m-5 5-4-3m9 3 4-5"
                stroke="#805637"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M1 28l-5-4m10 12-5 8m12-8 5 7m5-9 6 7"
                stroke="#906142"
                strokeWidth="2.5"
                fill="none"
                strokeLinecap="round"
              />
              <circle cx="37" cy="17" r="1.3" fill="#392c2b" />
              <circle
                cx="42"
                cy="19"
                r="2.3"
                fill={index ? '#d84949' : '#805637'}
              />
              <path d="M25 25l7 3" stroke="#cc4c4b" strokeWidth="3" />
            </g>
          ))}
        </svg>
      </button>
      {gifts.map((gift) => (
        <button
          key={gift.id}
          className="falling-gift"
          style={{ left: gift.x + '%', top: gift.y + '%' }}
          aria-label={t('collectGift')}
          onClick={() => {
            collectGift(gift.coins)
            setGifts((current) => current.filter((item) => item.id !== gift.id))
            setMessage(t('giftCollected') + ' +' + gift.coins + ' 🪙')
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
