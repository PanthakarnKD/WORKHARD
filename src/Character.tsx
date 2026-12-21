import { AnimalFace } from './AnimalAvatar'
import {
  bottomStyles,
  hatStyles,
  topStyles,
  type Outfit,
} from './characterStyle'
import type { Animal } from './localWorkspace'

export default function Character({
  animal,
  outfit,
  walking = false,
}: {
  animal: Animal
  outfit: Outfit
  walking?: boolean
}) {
  const top = topStyles[outfit.top]
  const bottom = bottomStyles[outfit.bottom]
  const hat = hatStyles[outfit.hat]
  return (
    <svg
      viewBox="0 0 100 150"
      className={`dress-character ${walking ? 'walking' : ''}`}
      aria-hidden="true"
    >
      <ellipse cx="50" cy="144" rx="27" ry="5" fill="#34445d" opacity=".17" />
      <g className="character-leg leg-left">
        <rect
          x="32"
          y="108"
          width="14"
          height="30"
          rx="5"
          fill={bottom.shape === 'pants' ? bottom.color : '#e7b591'}
        />
        <path d="M31 134h15v8H27q0-7 4-8" fill="#465675" />
      </g>
      <g className="character-leg leg-right">
        <rect
          x="54"
          y="108"
          width="14"
          height="30"
          rx="5"
          fill={bottom.shape === 'pants' ? bottom.color : '#e7b591'}
        />
        <path d="M54 134h15q4 1 4 8H54z" fill="#465675" />
      </g>
      {bottom.shape === 'skirt' || bottom.shape === 'pleats' ? (
        <>
          <path d="M34 96h32l14 30q-30 8-60 0z" fill={bottom.color} />
          {bottom.shape === 'pleats' && (
            <path
              d="m40 102-6 23m16-23v25m10-25 6 23"
              stroke="#ffffff"
              strokeOpacity=".45"
              strokeWidth="2"
            />
          )}
        </>
      ) : (
        <path
          d={
            bottom.shape === 'shorts'
              ? 'M32 96h36l2 23H53l-3-10-3 10H30z'
              : 'M32 96h36l2 23H53l-3-10-3 10H30z'
          }
          fill={bottom.color}
        />
      )}
      <g className="character-arms">
        <path
          d="M32 77q-12 5-15 27l10 3 12-23m29-7q12 5 15 27l-10 3-12-23"
          fill={top.color}
        />
        <circle cx="21" cy="108" r="6" fill="#e7b591" />
        <circle cx="79" cy="108" r="6" fill="#e7b591" />
      </g>
      <path d="M34 75q16-7 32 0l6 27q-22 7-44 0z" fill={top.color} />
      {top.detail === 'stripe' && (
        <path
          d="M32 84h36m-38 8h38m-39 8h40"
          stroke="#fff1dd"
          strokeWidth="3"
        />
      )}
      {top.detail === 'hood' && (
        <path
          d="M35 76q15 15 30 0m-18 7v10m6-10v10"
          stroke="#ac7832"
          strokeWidth="2"
          fill="none"
        />
      )}
      {top.detail === 'collar' && (
        <path
          d="m35 75 15 11 15-11m-15 11v8"
          stroke="#e6f5e9"
          strokeWidth="3"
          fill="none"
        />
      )}
      {top.detail === 'knit' && (
        <path
          d="m34 84 8 5 8-5 8 5 8-5m-34 10 8 5 9-5 8 5 10-5"
          stroke="#e9dafb"
          strokeWidth="2"
          fill="none"
        />
      )}
      {['zip', 'cardigan', 'lapel'].includes(top.detail) && (
        <path
          d="M50 75v30m-13-29 13 13 13-13"
          stroke="#f6e9db"
          strokeWidth="2"
          fill="none"
        />
      )}
      {top.detail === 'buttons' &&
        [84, 92, 100].map((y) => (
          <circle key={y} cx="50" cy={y} r="2" fill="#fce7dd" />
        ))}
      {top.detail === 'badge' && (
        <path d="m61 82 5 2-1 6-4 2-4-2-1-6z" fill="#f3cf78" />
      )}
      <svg x="16" y="15" width="68" height="64" viewBox="0 0 64 64">
        <AnimalFace animal={animal} />
      </svg>
      {hat?.shape === 'cap' && (
        <g fill={hat.color}>
          <path d="M26 35q1-23 24-24 22 0 24 24z" />
          <path d="M47 32q22-4 34 4-16 6-34 1z" />
        </g>
      )}
      {hat?.shape === 'beanie' && (
        <g fill={hat.color}>
          <path d="M25 33q0-24 25-24t25 24z" />
          <rect x="23" y="29" width="54" height="9" rx="4" />
          <circle cx="50" cy="9" r="6" />
        </g>
      )}
      {hat?.shape === 'crown' && (
        <g fill={hat.color} stroke="#b4802e" strokeWidth="1.5">
          <path d="m29 31-4-17 14 8 11-15 11 15 14-8-4 17z" />
          <rect x="29" y="28" width="42" height="7" rx="3" />
        </g>
      )}
    </svg>
  )
}
