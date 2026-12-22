import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import { useLocale } from './locale'
import type { RoomScene } from './roomScene'
import type { DeskStyle, DecorKind } from './furnitureCatalog'
import Character from './Character'
import {
  defaultOutfit,
  type Outfit,
  type CharacterGender,
} from './characterStyle'

type Person = {
  id: string
  name: string
  gender?: CharacterGender
  outfit?: Outfit
}
type Drag = { id: string; x: number; y: number }
type FloorAction = 'sitAtDesk' | 'drinkingCoffee'

function DecorArt({ kind }: { kind: DecorKind }) {
  if (kind === 'coffeeTable')
    return (
      <svg viewBox="0 0 70 50" aria-hidden="true">
        <path
          d="M12 28v17m44-17v17"
          stroke="#926449"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <rect x="3" y="14" width="64" height="22" rx="11" fill="#a77453" />
        <rect x="3" y="10" width="64" height="22" rx="11" fill="#d9a47c" />
        <ellipse cx="43" cy="20" rx="8" ry="4" fill="#f7eadb" />
        <path d="M38 14h9v6q-5 4-9 0z" fill="#fffaf0" />
      </svg>
    )
  if (kind === 'fan')
    return (
      <svg viewBox="0 0 60 64" aria-hidden="true">
        <ellipse cx="30" cy="58" rx="19" ry="5" fill="#839bb4" />
        <path d="M30 54V31" stroke="#839bb4" strokeWidth="6" />
        <circle
          cx="30"
          cy="23"
          r="20"
          fill="#dcebf5"
          stroke="#839bb4"
          strokeWidth="3"
        />
        <g className="fan-blades">
          <path
            d="M30 23q-18-19 0-18 12 2 0 18m0 0q24-9 17 7-7 11-17-7m0 0q-5 24-16 11-7-11 16-11"
            fill="#82b5da"
          />
        </g>
        <circle cx="30" cy="23" r="4" fill="#607b9d" />
      </svg>
    )
  if (kind === 'flowers')
    return (
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <path
          d="M30 42V16m0 20L16 22m14 12 14-15"
          stroke="#65a779"
          strokeWidth="3"
          fill="none"
        />
        {[
          [16, 20, '#ef9b99'],
          [30, 13, '#f0c260'],
          [45, 19, '#bb9cdd'],
        ].map(([x, y, color]) => (
          <g key={String(x)} transform={`translate(${x} ${y})`}>
            <circle cx="-5" cy="0" r="5" fill={String(color)} />
            <circle cx="5" cy="0" r="5" fill={String(color)} />
            <circle cx="0" cy="-5" r="5" fill={String(color)} />
            <circle cx="0" cy="5" r="5" fill={String(color)} />
            <circle r="3" fill="#f5d56e" />
          </g>
        ))}
        <path d="M17 40h26l-4 17H21z" fill="#ca8e75" />
        <rect x="15" y="38" width="30" height="6" rx="3" fill="#e1aa8f" />
      </svg>
    )
  return (
    <span aria-hidden="true">
      {{ plant: '🪴', sofa: '🛋️', lamp: '💡', rug: '▦' }[kind]}
    </span>
  )
}

function DeskArt({ style }: { style: DeskStyle }) {
  const palette = {
    basic: ['#edc49d', '#b48564', '#7587ac'],
    modern: ['#b9d8ed', '#668cac', '#6591ae'],
    studio: ['#edaa9e', '#ad716d', '#a9788e'],
    executive: ['#98735d', '#654b40', '#65748b'],
    luxury: ['#f4da91', '#b48a43', '#bc9952'],
  }[style]
  return (
    <svg viewBox="0 0 100 76" aria-hidden="true">
      <rect x="34" y="4" width="32" height="31" rx="10" fill={palette[2]} />
      <rect x="12" y="53" width="8" height="19" rx="3" fill="#a37a5e" />
      <rect x="80" y="53" width="8" height="19" rx="3" fill="#a37a5e" />
      <rect x="5" y="25" width="90" height="37" rx="9" fill={palette[1]} />
      <rect
        x="5"
        y="21"
        width="90"
        height="36"
        rx={style === 'modern' ? 3 : 9}
        fill={palette[0]}
      />
      <rect x="34" y="25" width="32" height="19" rx="3" fill="#526581" />
      <rect x="37" y="28" width="26" height="13" rx="2" fill="#a8d8f4" />
      <rect x="33" y="46" width="34" height="5" rx="2" fill="#f8f3e9" />
      <circle cx="78" cy="39" r="5" fill="#fff3ce" />
      {style === 'studio' && (
        <rect x="12" y="29" width="16" height="16" rx="3" fill="#f8dc99" />
      )}
      {(style === 'executive' || style === 'luxury') && (
        <rect x="9" y="48" width="20" height="5" rx="2" fill="#f7e9ce" />
      )}
      {style === 'luxury' && (
        <path d="M12 24h76" stroke="#fff4c8" strokeWidth="3" />
      )}
    </svg>
  )
}

export default function RoomFloor({
  scene,
  people,
  editing,
  selected,
  onSelect,
  onMove,
}: {
  scene: RoomScene
  people: Person[]
  editing: boolean
  selected: string | null
  onSelect: (id: string) => void
  onMove: (id: string, x: number, y: number) => void
}) {
  const { t } = useLocale()
  const floor = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const [moving, setMoving] = useState<Drag | null>(null)
  const [destination, setDestination] = useState<{
    x: number
    y: number
  } | null>(null)
  const [walking, setWalking] = useState(false)
  const [activity, setActivity] = useState<FloorAction | null>(null)
  const walkTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (walkTimer.current) clearTimeout(walkTimer.current)
    },
    [],
  )
  const walkTo = (x: number, y: number, action: FloorAction | null = null) => {
    setDestination({
      x: Math.max(4, Math.min(96, x)),
      y: Math.max(6, Math.min(94, y)),
    })
    setWalking(true)
    setActivity(null)
    if (walkTimer.current) clearTimeout(walkTimer.current)
    walkTimer.current = setTimeout(() => {
      setWalking(false)
      setActivity(action)
    }, 750)
  }
  const clamp = (n: number) => Math.max(9, Math.min(91, n))
  const move = (event: PointerEvent<HTMLButtonElement>) => {
    if (!drag.current || !floor.current) return
    const rect = floor.current.getBoundingClientRect()
    const next = {
      id: drag.current.id,
      x: clamp(((event.clientX - rect.left) / rect.width) * 100),
      y: clamp(((event.clientY - rect.top) / rect.height) * 100),
    }
    drag.current = next
    setMoving(next)
  }
  const finish = () => {
    if (drag.current) onMove(drag.current.id, drag.current.x, drag.current.y)
    drag.current = null
    setMoving(null)
  }
  const position = (item: Drag): CSSProperties => {
    const current = moving?.id === item.id ? moving : item
    return { left: `${current.x}%`, top: `${current.y}%` }
  }
  const controls = (item: Drag, action?: FloorAction) => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      if (!editing) return
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = item
      setMoving(item)
      onSelect(item.id)
    },
    onPointerMove: move,
    onPointerUp: finish,
    onPointerCancel: () => {
      drag.current = null
      setMoving(null)
    },
    onClick: () => {
      if (editing) onSelect(item.id)
      else if (action) walkTo(item.x, item.y + 7, action)
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (!editing) return
      const delta: Record<string, [number, number]> = {
        ArrowLeft: [-2, 0],
        ArrowRight: [2, 0],
        ArrowUp: [0, -2],
        ArrowDown: [0, 2],
      }
      const direction = delta[event.key]
      if (direction) {
        event.preventDefault()
        onSelect(item.id)
        onMove(
          item.id,
          clamp(item.x + direction[0]),
          clamp(item.y + direction[1]),
        )
      }
    },
  })
  const deskFor = (id: string, index: number) =>
    scene.desks.find((desk) => desk.occupant === id) ?? {
      x: 15 + (index % 6) * 13,
      y: 80,
    }
  return (
    <div className="room-floor-scroll">
      <div
        className={`room-floor ${editing ? 'editing' : ''}`}
        ref={floor}
        role="region"
        aria-label={t('moveOnFloor')}
        tabIndex={editing ? -1 : 0}
        onClick={(event) => {
          if (
            editing ||
            (event.target as HTMLElement).closest('.floor-item') ||
            !floor.current
          )
            return
          const rect = floor.current.getBoundingClientRect()
          if (!rect.width || !rect.height) return
          walkTo(
            ((event.clientX - rect.left) / rect.width) * 100,
            ((event.clientY - rect.top) / rect.height) * 100,
          )
        }}
        onKeyDown={(event) => {
          if (editing || event.target !== event.currentTarget) return
          const delta: Record<string, [number, number]> = {
            ArrowLeft: [-5, 0],
            ArrowRight: [5, 0],
            ArrowUp: [0, -5],
            ArrowDown: [0, 5],
          }
          const direction = delta[event.key]
          if (!direction) return
          event.preventDefault()
          const current = destination ?? deskFor('owner', 0)
          walkTo(current.x + direction[0], current.y + direction[1])
        }}
      >
        {scene.decor.map((item) => (
          <button
            key={item.id}
            className={`floor-item floor-decor ${item.kind} ${selected === item.id && editing ? 'selected' : ''}`}
            style={position(item)}
            {...controls(
              item,
              item.kind === 'coffeeTable' ? 'drinkingCoffee' : undefined,
            )}
            aria-label={
              item.kind === 'coffeeTable' && !editing
                ? t('drinkingCoffee')
                : `${t(item.kind)} · ${t('moveItem')}`
            }
            tabIndex={editing || item.kind === 'coffeeTable' ? 0 : -1}
          >
            <DecorArt kind={item.kind} />
          </button>
        ))}
        {scene.desks.map((desk) => (
          <button
            key={desk.id}
            className={`floor-item floor-desk ${selected === desk.id && editing ? 'selected' : ''}`}
            style={position(desk)}
            {...controls(desk, 'sitAtDesk')}
            aria-label={
              editing ? `${t('assignDesk')} ${desk.id}` : t('sitAtDesk')
            }
            tabIndex={0}
          >
            <DeskArt style={desk.style} />
          </button>
        ))}
        {people.map((person, index) => {
          const spot =
            person.id === 'owner' && destination
              ? destination
              : deskFor(person.id, index)
          return (
            <div
              className={`floor-worker ${person.id === 'owner' ? 'owner-worker ' + (activity ?? '') : ''}`}
              key={person.id}
              style={
                {
                  left: `${Math.max(5, spot.x - (person.id === 'owner' && destination ? 0 : 7))}%`,
                  top: `${Math.min(95, spot.y + (person.id === 'owner' && destination ? 0 : 10))}%`,
                  '--worker-delay': `${-index * 0.8}s`,
                  '--walk-x': `${spot.x > 65 ? -32 : 32}px`,
                } as CSSProperties
              }
            >
              <Character
                gender={person.gender ?? (index % 2 ? 'female' : 'male')}
                outfit={
                  person.outfit ?? {
                    ...defaultOutfit,
                    top: index % 10,
                    bottom: index % 10,
                  }
                }
                walking={person.id === 'owner' ? walking : true}
              />
              <span>{person.name}</span>
              {person.id === 'owner' && activity === 'drinkingCoffee' && (
                <b className="coffee-cup" aria-hidden="true">
                  ☕
                </b>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
