import type { TopStyleDef } from '../characterStyle'

/** Front torso base pattern (paired with real 3D extruded pockets/buttons/lapels/emblems) */
export function TorsoFrontGraphic({
  top,
  skinColor,
}: {
  top: TopStyleDef
  skinColor: string
}) {
  return (
    <svg
      viewBox="0 0 42 48"
      className="v3d-face-svg"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d="M12 0 Q21 8 30 0 Z" fill={skinColor} />
      {top.detail === 'stripe' && (
        <path
          d="M0 14h42 M0 24h42 M0 34h42"
          stroke={top.accent}
          strokeWidth="3.5"
        />
      )}
      {top.detail === 'hood' && (
        <path
          d="M7 2 Q21 12 35 2"
          stroke={top.accent}
          strokeWidth="2.2"
          fill="none"
        />
      )}
      {top.detail === 'collar' && (
        <polygon points="9,0 21,12 33,0" fill={top.accent} />
      )}
      {top.detail === 'knit' && (
        <path
          d="M1 14 l7 5 7-5 6 5 6-5 7 5 7-5 M1 28 l7 5 7-5 6 5 6-5 7 5 7-5"
          stroke={top.accent}
          strokeWidth="2.3"
          fill="none"
        />
      )}
      {top.detail === 'lapel' && (
        <g>
          <polygon points="5,0 21,24 37,0" fill="#450a0a" />
          <path
            d="M5 0 L21 24 L37 0"
            fill="none"
            stroke={top.accent}
            strokeWidth="2.8"
          />
        </g>
      )}
    </svg>
  )
}

export function TorsoBackGraphic({ top }: { top: TopStyleDef }) {
  if (top.detail === 'stripe') {
    return (
      <svg
        viewBox="0 0 42 48"
        className="v3d-face-svg"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 14h42 M0 24h42 M0 34h42"
          stroke={top.accent}
          strokeWidth="3.5"
        />
      </svg>
    )
  }
  if (top.detail === 'knit') {
    return (
      <svg
        viewBox="0 0 42 48"
        className="v3d-face-svg"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M1 14 l7 5 7-5 6 5 6-5 7 5 7-5 M1 28 l7 5 7-5 6 5 6-5 7 5 7-5"
          stroke={top.accent}
          strokeWidth="2.3"
          fill="none"
        />
      </svg>
    )
  }
  return null
}
