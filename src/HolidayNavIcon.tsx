import type { MessageKey } from './locale'

export default function HolidayNavIcon({ name }: { name: MessageKey }) {
  return (
    <svg viewBox="0 0 32 32" width="23" height="23" aria-hidden="true">
      {name === 'dashboard' && (
        <>
          <path
            d="M9 24h14l3 5H6z"
            fill="#d8a555"
            stroke="#a57533"
            strokeWidth="1.2"
          />
          <circle
            cx="16"
            cy="14"
            r="11"
            fill="#a9d9f4"
            stroke="#639fc4"
            strokeWidth="1.5"
          />
          <path d="M7 18q5-5 10 0 5-4 8 0-3 7-9 7t-9-7" fill="#f8fcff" />
          <path d="m15 8-5 10h10z" fill="#4a9b74" />
          <circle cx="10" cy="10" r="1.4" fill="white" />
          <circle cx="21" cy="11" r="1.2" fill="white" />
        </>
      )}
      {name === 'tasks' && (
        <>
          <rect
            x="5"
            y="8"
            width="22"
            height="20"
            rx="4"
            fill="#e77d78"
            stroke="#b94e51"
            strokeWidth="1.3"
          />
          <rect
            x="3"
            y="6"
            width="26"
            height="6"
            rx="2"
            fill="#f29b8c"
            stroke="#b94e51"
            strokeWidth="1.2"
          />
          <path d="M16 6v22" stroke="#f7d27c" strokeWidth="4" />
          <path
            d="M16 6Q6 8 8 3q3-4 8 3 5-7 8-3 2 5-8 3"
            fill="#f4ca70"
            stroke="#b58a37"
            strokeWidth="1.2"
          />
        </>
      )}
      {name === 'rooms' && (
        <>
          <path
            d="M5 15 16 5l11 10v13H5z"
            fill="#c78d63"
            stroke="#96613f"
            strokeWidth="1.3"
          />
          <path
            d="M2 15 16 3l14 12-3 3L16 9 5 18z"
            fill="#fff9ee"
            stroke="#c6ddeb"
            strokeWidth="1.2"
          />
          <path
            d="M12 28v-9q4-5 8 0v9"
            fill="#a85848"
            stroke="#87523b"
            strokeWidth="1.2"
          />
          <circle cx="18" cy="23" r="1" fill="#f9d474" />
        </>
      )}
      {name === 'notifications' && (
        <>
          <path
            d="M7 23q4-4 4-12a5 5 0 0 1 10 0q0 8 4 12z"
            fill="#f3c35c"
            stroke="#b3812c"
            strokeWidth="1.5"
          />
          <path d="M13 25q3 5 6 0" fill="#c28b31" />
          <path
            d="M16 8Q7 10 8 5q3-4 8 3 5-7 8-3 1 5-8 3"
            fill="#de6260"
            stroke="#b84348"
            strokeWidth="1.2"
          />
        </>
      )}
    </svg>
  )
}
