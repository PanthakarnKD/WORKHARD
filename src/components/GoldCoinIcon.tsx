import { useId, type CSSProperties } from 'react'

export default function GoldCoinIcon({
  size = 18,
  className = '',
  style,
}: {
  size?: number
  className?: string
  style?: CSSProperties
}) {
  const uid = useId().replace(/:/g, '')
  const rimId = `gcRim-${uid}`
  const faceId = `gcFace-${uid}`

  return (
    <svg
      className={`gold-coin-icon ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      style={{
        display: 'inline-block',
        verticalAlign: 'middle',
        flexShrink: 0,
        ...style,
      }}
    >
      <defs>
        <linearGradient id={rimId} x1="2" y1="2" x2="26" y2="26">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <radialGradient id={faceId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="32%" stopColor="#fde047" />
          <stop offset="72%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </radialGradient>
      </defs>
      <ellipse cx="14" cy="15.4" rx="11.5" ry="11.2" fill="#92400e" />
      <circle
        cx="14"
        cy="13.5"
        r="11.5"
        fill={`url(#${rimId})`}
        stroke="#78350f"
        strokeWidth="0.7"
      />
      <circle
        cx="14"
        cy="13.5"
        r="9.2"
        fill={`url(#${faceId})`}
        stroke="#fef08a"
        strokeWidth="0.9"
      />
      <ellipse
        cx="10.8"
        cy="9.2"
        rx="3.4"
        ry="1.7"
        transform="rotate(-28 10.8 9.2)"
        fill="#ffffff"
        opacity="0.65"
      />
      <path
        d="M14 7.8L15.45 11.1L19 11.45L16.3 13.8L17.1 17.3L14 15.45L10.9 17.3L11.7 13.8L9 11.45L12.55 11.1L14 7.8Z"
        fill="#b45309"
        opacity="0.85"
      />
      <path
        d="M14 8.3L15.2 11.1L18.2 11.4L15.9 13.4L16.6 16.4L14 14.8L11.4 16.4L12.1 13.4L9.8 11.4L12.8 11.1L14 8.3Z"
        fill="#fef08a"
      />
    </svg>
  )
}
