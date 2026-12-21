import type { Animal, Avatar } from './localWorkspace'

export const animals: Animal[] = ['cat', 'bunny', 'bear', 'fox', 'panda', 'dog']
const colors: Record<Animal, [string, string]> = {
  cat: ['#efb98b', '#fff0df'],
  bunny: ['#e9b7cb', '#fff0f5'],
  bear: ['#bb8967', '#f6d9b9'],
  fox: ['#ec9259', '#fff0d9'],
  panda: ['#e9e8e4', '#ffffff'],
  dog: ['#d4a36b', '#fff0d8'],
}

export function AnimalFace({ animal }: { animal: Animal }) {
  const [base, light] = colors[animal]
  const pointed = animal === 'cat' || animal === 'fox'
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className="animal-face">
      {animal === 'bunny' ? (
        <>
          <ellipse cx="23" cy="16" rx="7" ry="15" fill={base} />
          <ellipse cx="41" cy="16" rx="7" ry="15" fill={base} />
          <path
            d="M23 7v13m18-13v13"
            stroke="#d88da9"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      ) : pointed ? (
        <>
          <path
            d="M10 27 12 7 29 21M35 21 52 7 54 27"
            fill={base}
            stroke={base}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="m15 13 3 12 8-5m23-7-3 12-8-5" fill="#f5b1a9" />
        </>
      ) : (
        <>
          <circle
            cx="15"
            cy="22"
            r="10"
            fill={animal === 'panda' ? '#444653' : base}
          />
          <circle
            cx="49"
            cy="22"
            r="10"
            fill={animal === 'panda' ? '#444653' : base}
          />
        </>
      )}
      <ellipse cx="32" cy="38" rx="24" ry="21" fill={base} />
      {animal === 'panda' && (
        <>
          <ellipse
            cx="22"
            cy="35"
            rx="7"
            ry="9"
            fill="#444653"
            transform="rotate(25 22 35)"
          />
          <ellipse
            cx="42"
            cy="35"
            rx="7"
            ry="9"
            fill="#444653"
            transform="rotate(-25 42 35)"
          />
        </>
      )}
      <ellipse cx="32" cy="46" rx="14" ry="10" fill={light} />
      <circle cx="22" cy="35" r="2.4" fill="#38303a" />
      <circle cx="42" cy="35" r="2.4" fill="#38303a" />
      <path d="M28 42q4-4 8 0l-4 4z" fill="#72505a" />
      <path
        d="M32 46q-3 5-7 1m7-1q3 5 7 1"
        fill="none"
        stroke="#72505a"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <ellipse cx="14" cy="43" rx="4" ry="2.5" fill="#f28d7e" opacity=".7" />
      <ellipse cx="50" cy="43" rx="4" ry="2.5" fill="#f28d7e" opacity=".7" />
    </svg>
  )
}

export default function AnimalAvatar({ avatar }: { avatar: Avatar }) {
  return avatar.type === 'photo' ? (
    <img className="avatar-photo" src={avatar.url} alt="" />
  ) : (
    <AnimalFace animal={avatar.animal} />
  )
}
