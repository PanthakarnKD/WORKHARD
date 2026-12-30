import {
  memo,
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import { RotateCcw } from 'lucide-react'
import {
  bottomStyles,
  earringStyles,
  faceStyles,
  glassesStyles,
  hairColors,
  hairStyles,
  hatStyles,
  heldStyles,
  necklaceStyles,
  rarityMeta,
  rarityOrder,
  shoeStyles,
  skinTones,
  topStyles,
  wingsStyles,
  wristStyles,
  type CharacterGender,
  type Outfit,
  type Rarity,
  type TopStyleDef,
} from './characterStyle'

function VoxelBox({
  w,
  h,
  d,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  front,
  back,
  side,
  top,
  bottom,
  frontContent,
  backContent,
  leftContent,
  rightContent,
  topContent,
  skipTop = false,
  skipBottom = false,
  className = '',
}: {
  w: number
  h: number
  d: number
  x?: number
  y?: number
  z?: number
  rx?: number
  ry?: number
  rz?: number
  front: string
  back?: string
  side: string
  top?: string
  bottom?: string
  frontContent?: React.ReactNode
  backContent?: React.ReactNode
  leftContent?: React.ReactNode
  rightContent?: React.ReactNode
  topContent?: React.ReactNode
  skipTop?: boolean
  skipBottom?: boolean
  className?: string
}) {
  const rotate =
    rx || ry || rz ? ` rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)` : ''
  const style = {
    width: w,
    height: h,
    transform: `translate3d(${x - w / 2}px, ${y - h / 2}px, ${z}px)${rotate}`,
  } as CSSProperties

  return (
    <div className={`v3d-box ${className}`} style={style}>
      <div
        className={`v3d-face${frontContent ? ' has-content' : ''}`}
        style={{
          width: w,
          height: h,
          background: front,
          transform: `translateZ(${d / 2}px)`,
        }}
      >
        {frontContent}
      </div>
      <div
        className={`v3d-face${backContent ? ' has-content' : ''}`}
        style={{
          width: w,
          height: h,
          background: back ?? front,
          transform: `rotateY(180deg) translateZ(${d / 2}px)`,
        }}
      >
        {backContent}
      </div>
      <div
        className={`v3d-face${rightContent ? ' has-content' : ''}`}
        style={{
          width: d,
          height: h,
          background: side,
          left: (w - d) / 2,
          transform: `rotateY(90deg) translateZ(${w / 2}px)`,
        }}
      >
        {rightContent}
      </div>
      <div
        className={`v3d-face${leftContent ? ' has-content' : ''}`}
        style={{
          width: d,
          height: h,
          background: side,
          left: (w - d) / 2,
          transform: `rotateY(-90deg) translateZ(${w / 2}px)`,
        }}
      >
        {leftContent}
      </div>
      {!skipTop && (
        <div
          className={`v3d-face${topContent ? ' has-content' : ''}`}
          style={{
            width: w,
            height: d,
            background: top ?? front,
            top: (h - d) / 2,
            transform: `rotateX(90deg) translateZ(${h / 2}px)`,
          }}
        >
          {topContent}
        </div>
      )}
      {!skipBottom && (
        <div
          className="v3d-face"
          style={{
            width: w,
            height: d,
            background: bottom ?? side,
            top: (h - d) / 2,
            transform: `rotateX(-90deg) translateZ(${h / 2}px)`,
          }}
        />
      )}
    </div>
  )
}

/**
 * Watertight 3D triangular prism / wedge extending smoothly outward from a flat body plane.
 * Used for the female bust silhouette.
 */
function VoxelWedge({
  w,
  h,
  d,
  x = 0,
  y = 0,
  z = 0,
  dir = 1,
  apexOffsetY = 0,
  topColor,
  bottomColor,
  sideColor,
  topContent,
  bottomContent,
}: {
  w: number
  h: number
  d: number
  x?: number
  y?: number
  z?: number
  dir?: 1 | -1
  apexOffsetY?: number
  topColor: string
  bottomColor: string
  sideColor: string
  topContent?: React.ReactNode
  bottomContent?: React.ReactNode
}) {
  const hTop = Math.max(1, h / 2 + apexOffsetY)
  const hBot = Math.max(1, h / 2 - apexOffsetY)
  const lenTop = Math.hypot(hTop, d)
  const lenBot = Math.hypot(hBot, d)
  const yMidTop = (-h / 2 + apexOffsetY) / 2
  const yMidBot = (apexOffsetY + h / 2) / 2
  const zMid = (dir * d) / 2
  const degTop = (dir * Math.atan2(d, hTop) * 180) / Math.PI
  const degBot = (-dir * Math.atan2(d, hBot) * 180) / Math.PI
  const apexPct = Math.round(((h / 2 + apexOffsetY) / h) * 100)

  const rightClip =
    dir === 1
      ? `polygon(100% 0%, 0% ${apexPct}%, 100% 100%)`
      : `polygon(0% 0%, 100% ${apexPct}%, 0% 100%)`
  const leftClip =
    dir === 1
      ? `polygon(0% 0%, 100% ${apexPct}%, 0% 100%)`
      : `polygon(100% 0%, 0% ${apexPct}%, 100% 100%)`

  const style = {
    width: w,
    height: h,
    transform: `translate3d(${x - w / 2}px, ${y - h / 2}px, ${z}px)`,
  } as CSSProperties

  return (
    <div className="v3d-box" style={style}>
      <div
        className={`v3d-face${topContent ? ' has-content' : ''}`}
        style={{
          width: w,
          height: lenTop,
          top: h / 2 + yMidTop - lenTop / 2,
          left: 0,
          background: topColor,
          transform: `translateZ(${zMid}px) rotateX(${degTop}deg)`,
        }}
      >
        {topContent}
      </div>
      <div
        className={`v3d-face${bottomContent ? ' has-content' : ''}`}
        style={{
          width: w,
          height: lenBot,
          top: h / 2 + yMidBot - lenBot / 2,
          left: 0,
          background: bottomColor,
          transform: `translateZ(${zMid}px) rotateX(${degBot}deg)`,
        }}
      >
        {bottomContent}
      </div>
      <div
        className="v3d-face"
        style={{
          width: d,
          height: h,
          top: 0,
          left: (w - d) / 2,
          background: sideColor,
          clipPath: rightClip,
          WebkitClipPath: rightClip,
          transform: `translateZ(${zMid}px) rotateY(90deg) translateZ(${w / 2}px)`,
        }}
      />
      <div
        className="v3d-face"
        style={{
          width: d,
          height: h,
          top: 0,
          left: (w - d) / 2,
          background: sideColor,
          clipPath: leftClip,
          WebkitClipPath: leftClip,
          transform: `translateZ(${zMid}px) rotateY(-90deg) translateZ(${w / 2}px)`,
        }}
      />
    </div>
  )
}

/** Front torso base pattern (paired with real 3D extruded pockets/buttons/lapels/emblems) */
function TorsoFrontGraphic({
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

function TorsoBackGraphic({ top }: { top: TopStyleDef }) {
  if (top.detail === 'stripe') {
    return (
      <svg viewBox="0 0 42 48" className="v3d-face-svg" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 14h42 M0 24h42 M0 34h42" stroke={top.accent} strokeWidth="3.5" />
      </svg>
    )
  }
  if (top.detail === 'knit') {
    return (
      <svg viewBox="0 0 42 48" className="v3d-face-svg" preserveAspectRatio="none" aria-hidden="true">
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

function Character3DInner({
  gender,
  outfit,
  compact = false,
  fullStage = false,
  hideControls = false,
}: {
  gender: CharacterGender
  outfit: Outfit
  compact?: boolean
  fullStage?: boolean
  hideControls?: boolean
}) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const rigRef = useRef<HTMLDivElement>(null)
  const baseZoom = fullStage ? 1.42 : compact ? 0.96 : 1.05

  // Smooth damped physics state — 0% CPU when idle!
  const cur = useRef({ rotY: -26, rotX: -10, zoom: baseZoom })
  const target = useRef({ rotY: -26, rotX: -10, zoom: baseZoom })
  const vel = useRef({ rotY: 0, rotX: 0 })
  const dragging = useRef(false)
  const lastPointer = useRef({ x: 0, y: 0 })
  const rafId = useRef<number | null>(null)
  const lastFrameTime = useRef(0)

  const writeTransform = useCallback(() => {
    const el = rigRef.current
    if (!el) return
    const { zoom, rotX, rotY } = cur.current
    el.style.transform = `scale3d(${zoom.toFixed(4)}, ${zoom.toFixed(4)}, ${zoom.toFixed(4)}) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`
  }, [])

  const startLoop = useCallback(() => {
    if (rafId.current !== null) return
    lastFrameTime.current = performance.now()
    const step = (now: number) => {
      const dt = Math.min(32, Math.max(4, now - lastFrameTime.current)) / 16.667
      lastFrameTime.current = now

      const ease = 1 - Math.pow(1 - (dragging.current ? 0.46 : 0.18), dt)
      const c = cur.current
      const t = target.current

      c.rotY += (t.rotY - c.rotY) * ease
      c.rotX += (t.rotX - c.rotX) * ease
      c.zoom += (t.zoom - c.zoom) * ease

      writeTransform()

      const settled =
        !dragging.current &&
        Math.abs(t.rotY - c.rotY) < 0.04 &&
        Math.abs(t.rotX - c.rotX) < 0.04 &&
        Math.abs(t.zoom - c.zoom) < 0.002

      if (settled) {
        c.rotY = t.rotY
        c.rotX = t.rotX
        c.zoom = t.zoom
        writeTransform()
        rafId.current = null
      } else {
        rafId.current = window.requestAnimationFrame(step)
      }
    }
    rafId.current = window.requestAnimationFrame(step)
  }, [writeTransform])

  useEffect(() => {
    cur.current.zoom = baseZoom
    target.current.zoom = baseZoom
    writeTransform()
  }, [baseZoom, writeTransform])

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const factor = event.deltaY < 0 ? 1.09 : 0.91
      target.current.zoom = Math.max(
        0.72,
        Math.min(2.25, target.current.zoom * factor),
      )
      startLoop()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      el.removeEventListener('wheel', onWheel)
      if (rafId.current !== null) {
        window.cancelAnimationFrame(rafId.current)
        rafId.current = null
      }
    }
  }, [startLoop])

  const rotateBy = (deltaY: number) => {
    target.current.rotY += deltaY
    startLoop()
  }

  const resetView = () => {
    target.current = { rotY: -26, rotX: -10, zoom: baseZoom }
    vel.current = { rotY: 0, rotX: 0 }
    startLoop()
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    dragging.current = true
    vel.current = { rotY: 0, rotX: 0 }
    lastPointer.current = { x: e.clientX, y: e.clientY }
    target.current.rotY = cur.current.rotY
    target.current.rotX = cur.current.rotX
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return
    const dx = e.clientX - lastPointer.current.x
    const dy = e.clientY - lastPointer.current.y
    lastPointer.current = { x: e.clientX, y: e.clientY }

    const stepY = dx * 0.72
    const stepX = -dy * 0.42
    target.current.rotY += stepY
    target.current.rotX = Math.max(-32, Math.min(22, target.current.rotX + stepX))

    vel.current.rotY = Math.max(
      -14,
      Math.min(14, vel.current.rotY * 0.55 + stepY * 0.45),
    )
    vel.current.rotX = Math.max(
      -6,
      Math.min(6, vel.current.rotX * 0.55 + stepX * 0.45),
    )
    startLoop()
  }

  const onPointerUp = () => {
    if (!dragging.current) return
    dragging.current = false
    if (Math.abs(vel.current.rotY) > 0.6) {
      target.current.rotY += vel.current.rotY * 4.2
      target.current.rotX = Math.max(
        -32,
        Math.min(22, target.current.rotX + vel.current.rotX * 1.5),
      )
      startLoop()
    }
    vel.current = { rotY: 0, rotX: 0 }
  }

  const top = topStyles[outfit.top] ?? topStyles[0]
  const bottom = bottomStyles[outfit.bottom] ?? bottomStyles[0]
  const hat = outfit.hat >= 0 ? hatStyles[outfit.hat] : undefined
  const shoes = outfit.shoes >= 0 ? shoeStyles[outfit.shoes] : undefined
  const glasses =
    outfit.glasses >= 0 ? glassesStyles[outfit.glasses] : undefined
  const held = outfit.held >= 0 ? heldStyles[outfit.held] : undefined
  const necklace =
    (outfit.necklace ?? -1) >= 0 ? necklaceStyles[outfit.necklace ?? -1] : undefined
  const earring =
    (outfit.earring ?? -1) >= 0 ? earringStyles[outfit.earring ?? -1] : undefined
  const wrist =
    (outfit.wrist ?? -1) >= 0 ? wristStyles[outfit.wrist ?? -1] : undefined
  const wings =
    (outfit.wings ?? -1) >= 0 ? wingsStyles[outfit.wings ?? -1] : undefined
  const skin = skinTones[outfit.skin ?? 1] ?? skinTones[1]
  const hairStyle = hairStyles[outfit.hairStyle ?? 0]?.key ?? 'short'
  const hair = hairColors[outfit.hairColor ?? 0] ?? hairColors[0]
  const faceKey = faceStyles[outfit.face ?? 0]?.key ?? 'smile'

  const shoeMain = shoes?.color ?? '#475569'
  const shoeSide = shoes?.side ?? '#334155'
  const shoeAccent = shoes?.accent ?? '#e2e8f0'
  const shoeRarity: Rarity = shoes?.rarity ?? 'gray'

  const maxRarity = (
    [
      top.rarity,
      bottom.rarity,
      hat?.rarity ?? 'gray',
      shoes?.rarity ?? 'gray',
      glasses?.rarity ?? 'gray',
      held?.rarity ?? 'gray',
      necklace?.rarity ?? 'gray',
      earring?.rarity ?? 'gray',
      wrist?.rarity ?? 'gray',
      wings?.rarity ?? 'gray',
    ] as Rarity[]
  ).reduce(
    (best, r) =>
      rarityOrder.indexOf(r) > rarityOrder.indexOf(best) ? r : best,
    'gray' as Rarity,
  )
  const auraColor =
    maxRarity === 'gold' || maxRarity === 'purple' || maxRarity === 'red'
      ? rarityMeta[maxRarity].color
      : null

  const torsoW = gender === 'female' ? 38 : 42
  const torsoD = gender === 'female' ? 23 : 25
  const torsoFrontZ = torsoD / 2
  // Front Z offset for upper-chest details on female avatar so they sit cleanly without clipping the bust wedge
  const upperFrontZ = gender === 'female' ? torsoFrontZ + 10.5 : torsoFrontZ + 2
  const lowerFrontZ = torsoFrontZ + 2
  const armX = gender === 'female' ? 27 : 29

  const pleatOverlay =
    bottom.shape === 'pleats' ? (
      <span
        className="v3d-pleats-overlay"
        style={{
          backgroundImage: `repeating-linear-gradient(90deg, transparent 0 9px, ${bottom.accent}aa 9px 11px)`,
        }}
        aria-hidden="true"
      />
    ) : undefined

  const heldAccent = held?.accent ?? '#fde047'
  const isLongHair =
    hairStyle === 'long' || (gender === 'female' && hairStyle === 'short')

  return (
    <div
      className={`v3d-turntable ${compact ? 'is-compact' : ''} ${fullStage ? 'is-full-stage' : ''}`}
    >
      <div
        ref={viewportRef}
        className="v3d-viewport"
        role="region"
        tabIndex={0}
        aria-label="3D Avatar — drag or use arrow keys to rotate, scroll or +/- to zoom"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={resetView}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault()
            rotateBy(-30)
          } else if (e.key === 'ArrowRight') {
            e.preventDefault()
            rotateBy(30)
          } else if (e.key === '0' || e.key === 'r' || e.key === 'R') {
            resetView()
          }
        }}
      >
        <div ref={rigRef} className="v3d-rig">
          {/* Lightweight Floor Pedestal */}
          <div
            className="v3d-floor"
            style={{
              borderColor: auraColor ?? 'rgba(148,163,184,0.38)',
              background: auraColor
                ? `radial-gradient(circle, ${auraColor}30 0%, ${auraColor}12 58%, transparent 74%)`
                : undefined,
            }}
          />

          {/* ==================== 1. HEAD + HAIR + HAT + 3D GLASSES + 3D EARRINGS ==================== */}
          <div className="v3d-head-group">
            {/* Head box spans x[-23..23], y[-101..-55], z[-23..23]. Eyes are centered at x=±10, y=-77 */}
            <VoxelBox
              w={46}
              h={46}
              d={46}
              y={-78}
              front={skin.main}
              back={skin.side}
              side={skin.side}
              top={skin.light}
              bottom={skin.side}
              frontContent={
                <div className={`v3d-face-features face-${faceKey}`}>
                  <div className="v3d-brows">
                    <i style={{ background: hair.main }} />
                    <i style={{ background: hair.main }} />
                  </div>
                  <div className="v3d-eyes">
                    <span className="v3d-eye left">
                      <i />
                    </span>
                    <span className="v3d-eye right">
                      <i />
                    </span>
                  </div>
                  <div className="v3d-blush" />
                  <div className="v3d-smile" />
                </div>
              }
            />
            {/* 3D Ears (span y=-81..-69, x=±22..±28) */}
            <VoxelBox w={6} h={12} d={10} x={-25} y={-75} front={skin.main} side={skin.side} top={skin.light} />
            <VoxelBox w={6} h={12} d={10} x={25} y={-75} front={skin.main} side={skin.side} top={skin.light} />

            {/* 3D Hair Shell */}
            <VoxelBox w={50} h={13} d={50} y={-98} front={hair.main} back={hair.main} side={hair.side} top={hair.light} skipBottom />
            <VoxelBox
              w={50}
              h={isLongHair ? 76 : hairStyle === 'bob' ? 46 : 34}
              d={8}
              y={isLongHair ? -54 : hairStyle === 'bob' ? -69 : -75}
              z={-23}
              front={hair.main}
              back={hair.main}
              side={hair.side}
              top={hair.light}
              skipTop
            />
            <VoxelBox
              w={6}
              h={isLongHair ? 50 : 20}
              d={isLongHair ? 14 : 24}
              x={-24}
              y={isLongHair ? -72 : -86}
              z={isLongHair ? 2 : -8}
              front={hair.main}
              side={hair.side}
              top={hair.light}
              skipTop
            />
            <VoxelBox
              w={6}
              h={isLongHair ? 50 : 20}
              d={isLongHair ? 14 : 24}
              x={24}
              y={isLongHair ? -72 : -86}
              z={isLongHair ? 2 : -8}
              front={hair.main}
              side={hair.side}
              top={hair.light}
              skipTop
            />
            {/* 3D Bangs */}
            <VoxelBox w={14} h={8} d={6} x={-15} y={-91} z={23} front={hair.main} side={hair.side} top={hair.light} skipTop />
            <VoxelBox w={16} h={6} d={6} x={14} y={-92} z={23} front={hair.main} side={hair.side} top={hair.light} skipTop />
            {hairStyle === 'spiky' && (
              <>
                <VoxelBox w={12} h={12} d={12} x={-14} y={-108} z={4} front={hair.main} side={hair.side} top={hair.light} skipBottom />
                <VoxelBox w={14} h={15} d={14} x={2} y={-110} z={0} front={hair.main} side={hair.side} top={hair.light} skipBottom />
                <VoxelBox w={12} h={11} d={12} x={16} y={-107} z={-2} front={hair.main} side={hair.side} top={hair.light} skipBottom />
              </>
            )}
            {hairStyle === 'curly' && (
              <>
                <VoxelBox w={18} h={12} d={18} x={-16} y={-106} z={6} front={hair.main} side={hair.side} top={hair.light} skipBottom />
                <VoxelBox w={20} h={14} d={20} x={0} y={-108} z={2} front={hair.main} side={hair.side} top={hair.light} skipBottom />
                <VoxelBox w={18} h={12} d={18} x={16} y={-106} z={6} front={hair.main} side={hair.side} top={hair.light} skipBottom />
              </>
            )}
            {hairStyle === 'twinTails' && (
              <>
                <VoxelBox w={12} h={42} d={12} x={-31} y={-62} z={-4} front={hair.main} side={hair.side} top={hair.light} />
                <VoxelBox w={12} h={42} d={12} x={31} y={-62} z={-4} front={hair.main} side={hair.side} top={hair.light} />
              </>
            )}
            {hairStyle === 'ponytail' && (
              <VoxelBox w={16} h={44} d={16} x={0} y={-64} z={-31} front={hair.main} side={hair.side} top={hair.light} />
            )}

            {/* ==================== 2. RAISED 3D GLASSES — DEAD-CENTER ON EYES (x=±10, y=-77) ==================== */}
            {glasses && (
              <>
                {glasses.shape === 'visor' ? (
                  <>
                    {/* Raised 3D Shield Visor Lens */}
                    <VoxelBox
                      w={44}
                      h={13}
                      d={6}
                      x={0}
                      y={-77}
                      z={26}
                      front={glasses.color}
                      side={glasses.accent}
                      top={glasses.accent}
                      bottom={glasses.accent}
                      frontContent={
                        <span
                          className="v3d-visor-lens"
                          style={{ borderColor: glasses.accent }}
                          aria-hidden="true"
                        />
                      }
                    />
                    {/* Protruding 3D Top Rim Brow Bar */}
                    <VoxelBox
                      w={46}
                      h={3}
                      d={7}
                      x={0}
                      y={-83}
                      z={26.5}
                      front={glasses.accent}
                      side={glasses.color}
                      top={glasses.accent}
                    />
                  </>
                ) : glasses.shape === 'round' ? (
                  <>
                    {/* Slim 3D Wire Round Frames centered at EXACT eye centers (x=-10, x=+10, y=-77) */}
                    {([-10, 10] as const).map((gx) => (
                      <div
                        key={gx}
                        className="v3d-box"
                        style={{
                          width: 15,
                          height: 15,
                          transform: `translate3d(${gx - 7.5}px, -84.5px, 24.5px)`,
                        }}
                      >
                        {/* Back wire rim (gives subtle 3D depth without blocking the eyes) */}
                        <span
                          className="v3d-round-wire-back"
                          style={{ borderColor: glasses.color }}
                          aria-hidden="true"
                        />
                        {/* Front slim wire rim + clear glass */}
                        <span
                          className="v3d-round-glass-pane"
                          style={{ borderColor: glasses.color }}
                          aria-hidden="true"
                        />
                      </div>
                    ))}
                    {/* Slim 3D Nose Bridge */}
                    <VoxelBox w={5} h={1.8} d={2} x={0} y={-77.5} z={25.5} front={glasses.color} side={glasses.color} top={glasses.accent} />
                    {/* Slim outer rim connectors to temple arms */}
                    <VoxelBox w={6} h={1.8} d={2} x={-20.5} y={-77.5} z={25.5} front={glasses.color} side={glasses.color} />
                    <VoxelBox w={6} h={1.8} d={2} x={20.5} y={-77.5} z={25.5} front={glasses.color} side={glasses.color} />
                  </>
                ) : (
                  <>
                    {/* Raised 3D Sunglasses centered at EXACT eye centers (x=-10, x=+10, y=-77) */}
                    {([-10, 10] as const).map((gx) => (
                      <VoxelBox
                        key={gx}
                        w={16}
                        h={12}
                        d={5}
                        x={gx}
                        y={-77}
                        z={25.5}
                        front={glasses.color}
                        side={glasses.accent}
                        top={glasses.accent}
                        bottom={glasses.accent}
                        frontContent={
                          <span
                            className="v3d-sun-lens"
                            style={{ borderColor: glasses.accent }}
                            aria-hidden="true"
                          />
                        }
                      />
                    ))}
                    {/* 3D Top Brow Bar & Nose Bridge */}
                    <VoxelBox w={8} h={3.5} d={5} x={0} y={-78} z={25.5} front={glasses.accent} side={glasses.color} />
                  </>
                )}
                {/* 3D Temple Arms connecting frames directly onto the top of both ears (y=-78) */}
                <VoxelBox
                  w={glasses.shape === 'round' ? 2 : 3.5}
                  h={glasses.shape === 'round' ? 2 : 3.5}
                  d={30}
                  x={-24}
                  y={-77.5}
                  z={11}
                  front={glasses.color}
                  side={glasses.color}
                  top={glasses.accent}
                />
                <VoxelBox
                  w={glasses.shape === 'round' ? 2 : 3.5}
                  h={glasses.shape === 'round' ? 2 : 3.5}
                  d={30}
                  x={24}
                  y={-77.5}
                  z={11}
                  front={glasses.color}
                  side={glasses.color}
                  top={glasses.accent}
                />
              </>
            )}

            {/* ==================== 3. 3D SCULPTED HAT ==================== */}
            {hat?.shape === 'crown' && (
              <>
                <VoxelBox w={54} h={10} d={54} y={-106} front={hat.color} side={hat.side} top={hat.color} />
                <VoxelBox w={10} h={14} d={10} x={-18} y={-116} z={18} front={hat.color} side={hat.side} top="#fef08a" skipBottom />
                <VoxelBox w={12} h={18} d={12} x={0} y={-118} z={20} front={hat.color} side={hat.side} top="#fef08a" skipBottom />
                <VoxelBox w={10} h={14} d={10} x={18} y={-116} z={18} front={hat.color} side={hat.side} top="#fef08a" skipBottom />
                <VoxelBox w={7} h={7} d={4} x={0} y={-108} z={28} front={hat.accent} side="#991b1b" skipBottom />
                <VoxelBox w={6} h={6} d={4} x={-16} y={-107} z={28} front="#38bdf8" side="#0284c7" skipBottom />
                <VoxelBox w={6} h={6} d={4} x={16} y={-107} z={28} front="#22c55e" side="#15803d" skipBottom />
              </>
            )}
            {hat?.shape === 'cap' && (
              <>
                <VoxelBox w={52} h={16} d={52} y={-108} front={hat.color} side={hat.side} top={hat.color} skipBottom />
                <VoxelBox w={52} h={5} d={22} y={-101} z={32} front={hat.side} side={hat.side} top={hat.color} />
                <VoxelBox w={14} h={7} d={4} y={-108} z={27} front={hat.accent} side={hat.accent} skipBottom />
              </>
            )}
            {hat?.shape === 'beanie' && (
              <>
                <VoxelBox w={54} h={9} d={54} y={-103} front={hat.side} side={hat.side} top={hat.color} skipBottom />
                <VoxelBox w={48} h={14} d={48} y={-113} front={hat.color} side={hat.side} top={hat.color} skipBottom />
                <VoxelBox w={12} h={12} d={12} y={-124} front={hat.accent} side={hat.accent} top="#ffffff" />
              </>
            )}
            {hat?.shape === 'helm' && (
              <>
                <VoxelBox w={54} h={18} d={54} y={-108} front={hat.color} side={hat.side} top={hat.color} skipBottom />
                <VoxelBox w={56} h={5} d={56} y={-100} front={hat.accent} side={hat.accent} />
                <VoxelBox w={8} h={18} d={8} x={-30} y={-118} z={4} rz={-22} front={hat.accent} side="#b45309" />
                <VoxelBox w={8} h={18} d={8} x={30} y={-118} z={4} rz={22} front={hat.accent} side="#b45309" />
              </>
            )}
            {hat?.shape === 'bucket' && (
              <>
                <VoxelBox w={52} h={15} d={52} y={-108} front={hat.color} side={hat.side} top={hat.color} skipBottom />
                <VoxelBox w={66} h={4} d={66} y={-100} front={hat.side} side={hat.side} top={hat.color} />
                <VoxelBox w={54} h={4} d={54} y={-103} front={hat.accent} side={hat.accent} skipTop skipBottom />
              </>
            )}
            {hat?.shape === 'beret' && (
              <>
                <VoxelBox w={58} h={11} d={58} x={4} y={-107} rz={8} front={hat.color} side={hat.side} top={hat.color} />
                <VoxelBox w={50} h={5} d={50} y={-101} front={hat.side} side={hat.side} skipBottom />
                <VoxelBox w={6} h={6} d={6} x={4} y={-114} front={hat.accent} side={hat.side} skipBottom />
              </>
            )}
            {hat?.shape === 'visor' && (
              <>
                <VoxelBox w={54} h={11} d={54} y={-102} front={hat.color} side={hat.side} top={hat.color} />
                <VoxelBox
                  w={56}
                  h={9}
                  d={14}
                  y={-99}
                  z={26}
                  front={hat.accent}
                  side={hat.color}
                  top={hat.color}
                />
              </>
            )}
            {hat?.shape === 'tiara' && (
              <>
                <VoxelBox w={52} h={6} d={52} y={-104} front={hat.side} side={hat.side} top={hat.color} />
                <VoxelBox w={11} h={13} d={5} x={0} y={-113} z={24} rz={45} front={hat.accent} side={hat.color} />
                <VoxelBox w={7} h={8} d={5} x={-14} y={-110} z={23} front={hat.color} side={hat.side} skipBottom />
                <VoxelBox w={7} h={8} d={5} x={14} y={-110} z={23} front={hat.color} side={hat.side} skipBottom />
              </>
            )}

            {/* ==================== 3.2. TRUE 3D EXTRUDED EARRINGS ON BOTH EARLOBES ==================== */}
            {earring &&
              ([-28, 28] as const).map((ex) =>
                earring.style === 'hoop' || earring.style === 'halo' ? (
                  <div key={ex} className="v3d-box" style={{ transform: `translate3d(${ex}px, -66px, 0px)` }}>
                    {/* 3D Extruded Ring Hoop (visible from front, side, and back!) */}
                    <VoxelBox w={3} h={2.5} d={9} x={0} y={-4} z={0} front={earring.color} side={earring.accent} top={earring.accent} />
                    <VoxelBox w={3} h={2.5} d={9} x={0} y={4} z={0} front={earring.color} side={earring.accent} />
                    <VoxelBox w={3} h={8} d={2.5} x={0} y={0} z={4} front={earring.color} side={earring.accent} />
                    <VoxelBox w={3} h={8} d={2.5} x={0} y={0} z={-4} front={earring.color} side={earring.accent} />
                  </div>
                ) : earring.style === 'stud' || earring.style === 'pearl' ? (
                  <VoxelBox
                    key={ex}
                    w={5.5}
                    h={5.5}
                    d={5.5}
                    x={ex}
                    y={-70}
                    z={1}
                    front={earring.color}
                    side={earring.accent}
                    top={earring.accent}
                  />
                ) : earring.style === 'cross' ? (
                  <div key={ex} className="v3d-box" style={{ transform: `translate3d(${ex}px, -65px, 0px)` }}>
                    {/* 3D Extruded Hanging Cross */}
                    <VoxelBox w={3.5} h={12} d={3.5} x={0} y={0} z={0} front={earring.color} side={earring.accent} top={earring.accent} />
                    <VoxelBox w={3.5} h={3.5} d={9} x={0} y={-1.5} z={0} front={earring.color} side={earring.accent} top={earring.accent} />
                  </div>
                ) : (
                  <div key={ex} className="v3d-box" style={{ transform: `translate3d(${ex}px, -66px, 0px)` }}>
                    {/* 3D Stud Post + Dangling 3D Faceted Crystal Drop */}
                    <VoxelBox w={4} h={4} d={4} x={0} y={-4} z={0} front={earring.accent} side={earring.color} />
                    <VoxelBox w={5.5} h={7.5} d={5.5} x={0} y={3} z={0} rx={45} front={earring.color} side={earring.accent} top={earring.accent} />
                  </div>
                ),
              )}
          </div>

          {/* ==================== 3.5. 3D SCULPTED BACK WINGS ==================== */}
          {wings && (
            <>
              <div
                className="v3d-wing-plane"
                style={{
                  transform: 'translate3d(-54px, -46px, -16px) rotateY(24deg)',
                }}
              >
                <svg viewBox="0 0 42 46" width="46" height="50" aria-hidden="true">
                  <path
                    d="M40 24 C28 4 10 0 3 12 C9 19 8 28 15 35 C22 41 33 38 40 31 Z"
                    fill={wings.color}
                    stroke={wings.accent}
                    strokeWidth="2.4"
                  />
                </svg>
              </div>
              <div
                className="v3d-wing-plane"
                style={{
                  transform: 'translate3d(8px, -46px, -16px) rotateY(-24deg)',
                }}
              >
                <svg viewBox="0 0 42 46" width="46" height="50" aria-hidden="true">
                  <path
                    d="M2 24 C14 4 32 0 39 12 C33 19 34 28 27 35 C20 41 9 38 2 31 Z"
                    fill={wings.color}
                    stroke={wings.accent}
                    strokeWidth="2.4"
                  />
                </svg>
              </div>
            </>
          )}

          {/* ==================== 4. NECK + TRUE 3D EXTRUDED NECKLACE & PENDANT ==================== */}
          <VoxelBox w={20} h={6} d={18} y={-45} front={skin.main} side={skin.side} top={skin.side} skipBottom />
          {necklace && (
            <>
              {/* 3D Collar Chain / Choker */}
              <VoxelBox
                w={24}
                h={necklace.style === 'choker' ? 5 : 3.5}
                d={22}
                y={-42}
                front={necklace.color}
                side={necklace.color}
                top={necklace.accent}
              />
              {/* True 3D Protruding Pendant */}
              {necklace.style === 'cross' ? (
                <>
                  <VoxelBox w={3.5} h={11} d={3.5} x={0} y={-35} z={torsoFrontZ + 3} front={necklace.accent} side={necklace.color} />
                  <VoxelBox w={9} h={3.5} d={3.5} x={0} y={-36.5} z={torsoFrontZ + 3} front={necklace.accent} side={necklace.color} />
                </>
              ) : necklace.style === 'tag' ? (
                <VoxelBox w={7.5} h={10} d={3} x={0} y={-35} z={torsoFrontZ + 3} front={necklace.color} side={necklace.accent} top={necklace.accent} />
              ) : necklace.style === 'heart' ? (
                <>
                  <VoxelBox w={7} h={7} d={3.5} x={0} y={-35} z={torsoFrontZ + 3} rz={45} front={necklace.color} side={necklace.accent} />
                  <VoxelBox w={4} h={4} d={3.5} x={-2.5} y={-37.5} z={torsoFrontZ + 3} front={necklace.color} side={necklace.accent} />
                  <VoxelBox w={4} h={4} d={3.5} x={2.5} y={-37.5} z={torsoFrontZ + 3} front={necklace.color} side={necklace.accent} />
                </>
              ) : necklace.style === 'moon' ? (
                <>
                  <VoxelBox w={4} h={9} d={3.5} x={-2} y={-35} z={torsoFrontZ + 3} front={necklace.color} side={necklace.accent} />
                  <VoxelBox w={6} h={3} d={3.5} x={1} y={-39} z={torsoFrontZ + 3} front={necklace.color} side={necklace.accent} />
                  <VoxelBox w={6} h={3} d={3.5} x={1} y={-31} z={torsoFrontZ + 3} front={necklace.color} side={necklace.accent} />
                </>
              ) : (
                <VoxelBox w={7.5} h={7.5} d={4} x={0} y={-35} z={torsoFrontZ + 3} rz={45} front={necklace.accent} side={necklace.color} top={necklace.accent} />
              )}
            </>
          )}

          {/* ==================== 5. 3D TORSO + RAISED 3D GARMENT DETAILS (POCKETS, BUTTONS, ZIPPER, HOOD, LAPEL) ==================== */}
          <VoxelBox
            w={torsoW}
            h={48}
            d={torsoD}
            y={-18}
            front={top.color}
            back={top.color}
            side={top.side}
            top={top.color}
            frontContent={<TorsoFrontGraphic top={top} skinColor={skin.main} />}
            backContent={<TorsoBackGraphic top={top} />}
          />

          {/* Female Triangular Wedge Bust (flush full-torso width) */}
          {gender === 'female' && (
            <VoxelWedge
              w={torsoW}
              h={20}
              d={12}
              y={-27}
              z={torsoFrontZ}
              dir={1}
              apexOffsetY={3}
              topColor={top.color}
              bottomColor={top.side}
              sideColor={top.side}
              topContent={
                top.detail === 'stripe' ? (
                  <span className="v3d-bust-stripe" style={{ background: top.accent }} aria-hidden="true" />
                ) : top.detail === 'zip' || top.detail === 'buttons' || top.detail === 'cardigan' ? (
                  <span className="v3d-bust-centerline" style={{ background: top.accent }} aria-hidden="true" />
                ) : undefined
              }
              bottomContent={
                top.detail === 'zip' || top.detail === 'buttons' || top.detail === 'cardigan' ? (
                  <span className="v3d-bust-centerline" style={{ background: top.accent }} aria-hidden="true" />
                ) : undefined
              }
            />
          )}

          {/* RAISED 3D GARMENT EXTRUSIONS FOR EVERY TOP STYLE */}
          {top.detail === 'hood' && (
            <>
              {/* Raised 3D Hood behind neck */}
              <VoxelBox w={torsoW - 2} h={13} d={12} y={-39} z={-(torsoFrontZ + 5)} front={top.side} back={top.color} side={top.side} top={top.accent} />
              {/* Raised 3D Front Kangaroo Pocket */}
              <VoxelBox w={24} h={12} d={4.5} y={-6} z={lowerFrontZ + 1} front={top.side} side={top.side} top={top.accent} />
              {/* Raised 3D Hood Drawstrings */}
              <VoxelBox w={2.5} h={13} d={2.5} x={-5} y={-32} z={upperFrontZ} front={top.accent} side={top.accent} />
              <VoxelBox w={2.5} h={13} d={2.5} x={5} y={-32} z={upperFrontZ} front={top.accent} side={top.accent} />
            </>
          )}
          {top.detail === 'collar' && (
            <>
              {/* Raised 3D Folded Polo Collar */}
              <VoxelBox w={26} h={6} d={torsoD + 4} y={-41} front={top.accent} side={top.accent} top={top.accent} skipBottom />
              {/* Raised 3D Placket & 2 Buttons */}
              <VoxelBox w={5} h={14} d={3} y={-31} z={upperFrontZ} front={top.side} side={top.side} />
              <VoxelBox w={3} h={3} d={4} y={-33} z={upperFrontZ + 0.8} front={top.accent} side={top.accent} />
              <VoxelBox w={3} h={3} d={4} y={-27} z={upperFrontZ + 0.8} front={top.accent} side={top.accent} />
            </>
          )}
          {top.detail === 'zip' && (
            <>
              {/* Raised 3D Stand Collar */}
              <VoxelBox w={torsoW + 2} h={6} d={torsoD + 2} y={-42} front={top.side} side={top.side} top={top.accent} skipBottom />
              {/* Raised 3D Center Zipper Strip */}
              <VoxelBox w={3.5} h={42} d={3} x={0} y={-17} z={lowerFrontZ} front={top.accent} side={top.side} />
              {/* Raised 3D Left & Right Chest/Front Pockets */}
              <VoxelBox w={11} h={9} d={4} x={-11} y={gender === 'female' ? -8 : -22} z={lowerFrontZ + 0.5} front={top.side} side={top.side} top={top.accent} />
              <VoxelBox w={11} h={9} d={4} x={11} y={gender === 'female' ? -8 : -22} z={lowerFrontZ + 0.5} front={top.side} side={top.side} top={top.accent} />
            </>
          )}
          {(top.detail === 'buttons' || top.detail === 'cardigan') && (
            <>
              {/* Raised 3D Collar Trim */}
              <VoxelBox w={torsoW + 2} h={5} d={torsoD + 2} y={-41} front={top.accent} side={top.accent} top={top.accent} skipBottom />
              {/* Raised 3D Front Buttons */}
              <VoxelBox w={4} h={4} d={3.5} x={0} y={-15} z={lowerFrontZ + 0.5} front={top.accent} side={top.side} />
              <VoxelBox w={4} h={4} d={3.5} x={0} y={-6} z={lowerFrontZ + 0.5} front={top.accent} side={top.side} />
              {/* Raised 3D Side Hip Pockets */}
              <VoxelBox w={10} h={9} d={3.5} x={-11} y={-5} z={lowerFrontZ + 0.5} front={top.side} side={top.side} top={top.accent} />
              <VoxelBox w={10} h={9} d={3.5} x={11} y={-5} z={lowerFrontZ + 0.5} front={top.side} side={top.side} top={top.accent} />
            </>
          )}
          {top.detail === 'badge' && (
            <>
              {/* Raised 3D Shoulder Epaulettes */}
              <VoxelBox w={16} h={6} d={21} x={-armX} y={-40} front={top.accent} side={top.side} top={top.accent} skipBottom />
              <VoxelBox w={16} h={6} d={21} x={armX} y={-40} front={top.accent} side={top.side} top={top.accent} skipBottom />
              {/* Raised 3D Chest Diamond Crest */}
              <VoxelBox w={10} h={10} d={4} x={0} y={gender === 'female' ? -10 : -22} z={lowerFrontZ + 1} rz={45} front={top.accent} side={top.side} />
              <VoxelBox w={6} h={6} d={5} x={0} y={gender === 'female' ? -10 : -22} z={lowerFrontZ + 1.5} rz={45} front="#c084fc" side={top.accent} />
            </>
          )}
          {top.detail === 'lapel' && (
            <>
              {/* Raised 3D Shoulder Accents */}
              <VoxelBox w={16} h={6} d={21} x={-armX} y={-40} front={top.accent} side={top.side} top={top.accent} skipBottom />
              <VoxelBox w={16} h={6} d={21} x={armX} y={-40} front={top.accent} side={top.side} top={top.accent} skipBottom />
              {/* Raised 3D Lapel Pins + Gold Bottom Hem Band */}
              <VoxelBox w={5} h={5} d={4} x={-12} y={-35} z={upperFrontZ} front={top.accent} side={top.side} />
              <VoxelBox w={5} h={5} d={4} x={12} y={-35} z={upperFrontZ} front={top.accent} side={top.side} />
              <VoxelBox w={torsoW + 2} h={6} d={torsoD + 2} y={2} front={top.accent} side={top.accent} />
            </>
          )}
          {top.detail === 'plain' && (
            /* Subtle raised 3D left breast pocket on plain tees */
            <VoxelBox
              w={8}
              h={8}
              d={3}
              x={10}
              y={gender === 'female' ? -9 : -24}
              z={lowerFrontZ}
              front={top.side}
              side={top.side}
              top={top.accent}
            />
          )}
          {top.detail === 'stripe' && (
            /* Raised 3D accent stripe trims */
            <>
              <VoxelBox w={torsoW + 2} h={4} d={torsoD + 2} y={-14} front={top.accent} side={top.accent} skipTop skipBottom />
              <VoxelBox w={torsoW + 2} h={4} d={torsoD + 2} y={-4} front={top.accent} side={top.accent} skipTop skipBottom />
            </>
          )}
          {top.detail === 'knit' && (
            /* Raised 3D ribbed sweater collar & waist hem */
            <>
              <VoxelBox w={torsoW + 2} h={5} d={torsoD + 2} y={-41} front={top.accent} side={top.accent} top={top.accent} skipBottom />
              <VoxelBox w={torsoW + 2} h={5} d={torsoD + 2} y={2} front={top.side} side={top.side} />
            </>
          )}

          {/* ==================== 6. 3D SLEEVES WITH RAISED CUFFS + HANDS ==================== */}
          <VoxelBox w={15} h={25} d={17} x={-armX} y={-28} front={top.color} back={top.color} side={top.side} top={top.color} />
          <VoxelBox w={15} h={25} d={17} x={armX} y={-28} front={top.color} back={top.color} side={top.side} top={top.color} />
          {/* Raised 3D Sleeve Cuffs */}
          <VoxelBox w={16.5} h={4.5} d={18.5} x={-armX} y={-14} front={top.accent} side={top.side} />
          <VoxelBox w={16.5} h={4.5} d={18.5} x={armX} y={-14} front={top.accent} side={top.side} />
          {/* Forearms / Hands (Hand fist center is x=±armX, y=0, z=0, bottom y=+4) */}
          <VoxelBox w={12} h={16} d={13} x={-armX} y={-4} front={skin.main} side={skin.side} top={skin.light} skipTop />
          <VoxelBox w={12} h={16} d={13} x={armX} y={-4} front={skin.main} side={skin.side} top={skin.light} skipTop />

          {/* ==================== 6.2. RAISED 3D WRIST WATCH / BRACELET ==================== */}
          {wrist && (
            <>
              <VoxelBox
                w={15}
                h={wrist.style === 'watch' || wrist.style === 'holo' ? 5 : 4}
                d={16}
                x={-armX}
                y={-2}
                front={wrist.color}
                side={wrist.color}
                top={wrist.accent}
              />
              {(wrist.style === 'watch' || wrist.style === 'holo') && (
                <VoxelBox w={7.5} h={7.5} d={3.5} x={-armX} y={-2} z={9} front={wrist.accent} side={wrist.color} />
              )}
              {(wrist.style === 'gem' || wrist.style === 'pearl' || wrist.style === 'energy') && (
                <VoxelBox w={5} h={5} d={3.5} x={-armX} y={-2} z={9} front={wrist.accent} side={wrist.color} />
              )}
            </>
          )}

          {/* ==================== 6.5. 3D HELD ITEMS — NATURAL GRIP POSES ==================== */}
          {/* 1. SWORD: Gripped right at the handle in the fist, blade pointing straight FORWARD (+Z)! */}
          {held?.shape === 'sword' && (
            <div
              className="v3d-box"
              style={{
                transform: `translate3d(${armX}px, 1px, 3px) rotateX(-80deg)`,
              }}
            >
              {/* Pommel & Handle right inside the hand */}
              <VoxelBox w={6} h={14} d={6} x={0} y={1} z={0} front="#450a0a" side="#2a0606" top="#f59e0b" />
              {/* Gold Crossguard just ahead of knuckles */}
              <VoxelBox w={19} h={5} d={7} x={0} y={-8} z={0} front="#f59e0b" side="#b45309" top="#fde047" />
              {/* Crimson Blade thrusting straight forward */}
              <VoxelBox w={8.5} h={34} d={4.5} x={0} y={-27} z={0} front="#ef4444" side="#b91c1c" top="#fef08a" />
              <VoxelBox w={3} h={28} d={6} x={0} y={-27} z={0} front="#fef08a" side="#fde047" skipBottom />
            </div>
          )}

          {/* 2. WAND: Gripped at the handle in the fist, crystal star pointing FORWARD (+Z)! */}
          {held?.shape === 'wand' && (
            <div
              className="v3d-box"
              style={{
                transform: `translate3d(${armX}px, 1px, 3px) rotateX(-74deg)`,
              }}
            >
              <VoxelBox w={5} h={34} d={5} x={0} y={-10} z={0} front="#581c87" side="#3b0764" top="#c084fc" />
              <VoxelBox w={13} h={13} d={13} x={0} y={-30} z={0} ry={45} rz={45} front="#e879f9" side="#a855f7" top="#f5d0fe" />
            </div>
          )}

          {/* 3. BRIEFCASE & HANDBAG: Carried naturally AT THE SIDE flush against the body/leg (z=0)! */}
          {(held?.shape === 'briefcase' || held?.shape === 'bag') && (
            <div
              className="v3d-box"
              style={{
                transform: `translate3d(${armX + 2}px, 14px, 0px)`,
              }}
            >
              {/* Top Handle held directly inside the hand palm */}
              <VoxelBox w={4} h={5} d={10} x={0} y={-10} z={0} front={heldAccent} side={heldAccent} top={heldAccent} />
              {/* Side-aligned Bag Body hanging parallel to the leg */}
              <VoxelBox
                w={7}
                h={16}
                d={20}
                x={0}
                y={0}
                z={0}
                front={held.color}
                back={held.color}
                side={held.color}
                top={held.color}
                rightContent={
                  <span
                    className="v3d-bag-clasp"
                    style={{ background: heldAccent }}
                    aria-hidden="true"
                  />
                }
                leftContent={
                  <span
                    className="v3d-bag-clasp"
                    style={{ background: heldAccent }}
                    aria-hidden="true"
                  />
                }
              />
              {/* 3D Raised Outer Buckle Clasp */}
              <VoxelBox w={2} h={4} d={6} x={4} y={-1} z={0} front={heldAccent} side={heldAccent} />
            </div>
          )}

          {/* 4. HOT COFFEE CUP: Held upright right in the hand */}
          {held?.shape === 'coffee' && (
            <div
              className="v3d-box"
              style={{ transform: `translate3d(${armX}px, -1px, 9px)` }}
            >
              <VoxelBox w={11} h={15} d={11} x={0} y={0} z={0} front="#ffffff" side="#e2e8f0" top="#78350f" />
              <VoxelBox w={12} h={6} d={12} x={0} y={0} z={0} front="#92400e" side="#78350f" skipTop skipBottom />
              <VoxelBox w={13} h={3.5} d={13} x={0} y={-9} z={0} front="#78350f" side="#451a03" top="#92400e" />
            </div>
          )}

          {/* 5. ICED DRINK: Held upright right in the hand with straw */}
          {held?.shape === 'icedDrink' && (
            <div
              className="v3d-box"
              style={{ transform: `translate3d(${armX}px, -1px, 9px)` }}
            >
              <VoxelBox w={11} h={17} d={11} x={0} y={0} z={0} front={held.color} side={held.color} top={heldAccent} />
              <VoxelBox w={13} h={3} d={13} x={0} y={-9.5} z={0} front={heldAccent} side={heldAccent} />
              <VoxelBox w={2.5} h={10} d={2.5} x={2} y={-15} z={0} rz={14} front={heldAccent} side={heldAccent} />
            </div>
          )}

          {/* 6. SMARTPHONE: Held naturally tilted in the palm */}
          {held?.shape === 'phone' && (
            <div
              className="v3d-box"
              style={{
                transform: `translate3d(${armX}px, -1px, 9px) rotateX(-28deg) rotateY(-14deg)`,
              }}
            >
              <VoxelBox
                w={9}
                h={15}
                d={3}
                x={0}
                y={0}
                z={0}
                front={held.color}
                side={heldAccent}
                frontContent={
                  <span className="v3d-device-screen" style={{ background: heldAccent }} aria-hidden="true" />
                }
              />
            </div>
          )}

          {/* 7. TABLET: Held comfortably against the hand/side */}
          {held?.shape === 'tablet' && (
            <div
              className="v3d-box"
              style={{
                transform: `translate3d(${armX + 2}px, 2px, 5px) rotateY(72deg) rotateX(-12deg)`,
              }}
            >
              <VoxelBox
                w={15}
                h={20}
                d={3}
                x={0}
                y={0}
                z={0}
                front={held.color}
                side={held.color}
                frontContent={
                  <span className="v3d-device-screen is-tablet" style={{ background: heldAccent }} aria-hidden="true" />
                }
              />
            </div>
          )}

          {/* 8. NOTEBOOK: Tucked neatly at the side in the hand */}
          {held?.shape === 'book' && (
            <div
              className="v3d-box"
              style={{
                transform: `translate3d(${armX + 3}px, 5px, 2px) rotateY(88deg)`,
              }}
            >
              <VoxelBox
                w={14}
                h={18}
                d={5}
                x={0}
                y={0}
                z={0}
                front="#16a34a"
                side="#fef9c3"
                top="#15803d"
                frontContent={<span className="v3d-book-label" aria-hidden="true" />}
              />
            </div>
          )}

          {/* 9. SKATEBOARD: Tucked naturally alongside the body with wheels facing out */}
          {held?.shape === 'skateboard' && (
            <div
              className="v3d-box"
              style={{
                transform: `translate3d(${armX + 4}px, 6px, 0px) rotateY(90deg) rotateZ(-8deg)`,
              }}
            >
              <VoxelBox w={11} h={34} d={4} x={0} y={0} z={0} front={held.color} side={heldAccent} top={heldAccent} />
              <VoxelBox w={9} h={4} d={5} x={0} y={-9} z={3.5} front="#1e293b" side={heldAccent} />
              <VoxelBox w={9} h={4} d={5} x={0} y={9} z={3.5} front="#1e293b" side={heldAccent} />
            </div>
          )}

          {/* 10. HAND MIRROR: Hand gripping the handle upright */}
          {held?.shape === 'mirror' && (
            <div
              className="v3d-box"
              style={{
                transform: `translate3d(${armX}px, 0px, 8px) rotateX(-16deg)`,
              }}
            >
              <VoxelBox w={4.5} h={11} d={3} x={0} y={1} z={0} front={held.color} side={held.color} />
              <VoxelBox
                w={13}
                h={15}
                d={3.5}
                x={0}
                y={-11}
                z={0}
                front={held.color}
                side={held.color}
                frontContent={
                  <span className="v3d-mirror-glass" style={{ background: heldAccent }} aria-hidden="true" />
                }
              />
            </div>
          )}

          {/* 11. TROPHY: Hand gripping stem, golden cup held upright */}
          {held?.shape === 'trophy' && (
            <div
              className="v3d-box"
              style={{ transform: `translate3d(${armX}px, 0px, 9px)` }}
            >
              <VoxelBox w={13} h={4.5} d={13} x={0} y={4} z={0} front="#92400e" side="#78350f" />
              <VoxelBox w={5.5} h={8} d={5.5} x={0} y={-2} z={0} front="#ca8a04" side="#a16207" />
              <VoxelBox w={15} h={13} d={13} x={0} y={-12} z={0} front="#facc15" side="#eab308" top="#fef08a" />
            </div>
          )}

          {/* 12. CRYSTAL ORB: Held gently forward in the hand with 3D orbital ring */}
          {held?.shape === 'orb' && (
            <div
              className="v3d-box"
              style={{ transform: `translate3d(${armX + 1}px, -4px, 11px)` }}
            >
              <VoxelBox
                w={14}
                h={14}
                d={14}
                x={0}
                y={0}
                z={0}
                ry={45}
                rx={22}
                front={held.color}
                side={heldAccent}
                top={heldAccent}
              />
              <div
                className="v3d-orb-ring"
                style={{
                  borderColor: heldAccent,
                  transform: 'translate3d(-12px, -12px, 0px) rotateX(68deg) rotateZ(-22deg)',
                }}
              />
            </div>
          )}

          {/* ==================== 7. 3D BELT + PANTS / SHORTS / SKIRT ==================== */}
          <VoxelBox w={torsoW + 2} h={6} d={torsoD + 1} y={7} front="#1e293b" side="#0f172a" skipTop />
          <VoxelBox w={10} h={7} d={4.5} y={7} z={torsoFrontZ + 2} front={bottom.accent} side={bottom.side} skipBottom />

          {bottom.shape === 'skirt' || bottom.shape === 'pleats' ? (
            <>
              <VoxelBox w={15} h={24} d={16} x={-10} y={35} front={skin.main} side={skin.side} skipTop />
              <VoxelBox w={15} h={24} d={16} x={10} y={35} front={skin.main} side={skin.side} skipTop />
              <VoxelBox
                w={46}
                h={15}
                d={28}
                y={17}
                front={bottom.color}
                side={bottom.side}
                frontContent={pleatOverlay}
                backContent={pleatOverlay}
                skipTop
              />
              <VoxelBox
                w={51}
                h={12}
                d={32}
                y={28}
                front={bottom.color}
                side={bottom.side}
                frontContent={pleatOverlay}
                backContent={pleatOverlay}
                skipTop
              />
              <VoxelBox w={52} h={4} d={33} y={33} front={bottom.accent} side={bottom.accent} skipTop />
            </>
          ) : bottom.shape === 'shorts' ? (
            <>
              <VoxelBox w={19} h={19} d={21} x={-10} y={19} front={bottom.color} side={bottom.side} skipTop />
              <VoxelBox w={19} h={19} d={21} x={10} y={19} front={bottom.color} side={bottom.side} skipTop />
              <VoxelBox w={15} h={18} d={16} x={-10} y={37} front={skin.main} side={skin.side} skipTop />
              <VoxelBox w={15} h={18} d={16} x={10} y={37} front={skin.main} side={skin.side} skipTop />
            </>
          ) : (
            <>
              <VoxelBox w={19} h={34} d={21} x={-10} y={27} front={bottom.color} side={bottom.side} skipTop />
              <VoxelBox w={19} h={34} d={21} x={10} y={27} front={bottom.color} side={bottom.side} skipTop />
              {/* Raised 3D Side Cargo Pockets ONLY on Cargo / Utility Pants */}
              {bottom.cargo && (
                <>
                  <VoxelBox w={5} h={12} d={12} x={-21.5} y={25} front={bottom.side} side={bottom.side} top={bottom.accent} />
                  <VoxelBox w={5} h={12} d={12} x={21.5} y={25} front={bottom.side} side={bottom.side} top={bottom.accent} />
                </>
              )}
            </>
          )}

          {/* ==================== 8. 3D SHOES (UPPER + RAISED LACE BAR + SOLE + MINI WINGS) ==================== */}
          {([-10, 10] as const).map((sx) => (
            <VoxelBox
              key={sx}
              w={20}
              h={11}
              d={25}
              x={sx}
              y={48}
              z={2}
              front={shoeMain}
              side={shoeSide}
              top={shoeMain}
              topContent={
                <span className="v3d-shoe-lace" style={{ background: shoeAccent }} aria-hidden="true" />
              }
              frontContent={
                <span className="v3d-shoe-lace-front" style={{ background: shoeAccent }} aria-hidden="true" />
              }
              skipBottom
            />
          ))}
          <VoxelBox w={21} h={5} d={27} x={-10} y={54} z={2} front={shoeAccent} side={shoeSide} skipTop />
          <VoxelBox w={21} h={5} d={27} x={10} y={54} z={2} front={shoeAccent} side={shoeSide} skipTop />
          {(shoeRarity === 'purple' || shoeRarity === 'red') && (
            <>
              <VoxelBox w={8} h={10} d={4} x={-22} y={47} z={-4} rz={-25} front={shoeAccent} side={shoeMain} />
              <VoxelBox w={8} h={10} d={4} x={22} y={47} z={-4} rz={25} front={shoeAccent} side={shoeMain} />
            </>
          )}
        </div>
      </div>

      {!hideControls && (
        <div className="v3d-controls">
          <button
            type="button"
            onClick={() => rotateBy(-45)}
            aria-label="Rotate left"
          >
            ↺
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Reset view"
            title="Reset 3D view"
          >
            <RotateCcw size={13} />
          </button>
          <button
            type="button"
            onClick={() => rotateBy(45)}
            aria-label="Rotate right"
          >
            ↻
          </button>
        </div>
      )}
    </div>
  )
}

const Character3D = memo(Character3DInner)
export default Character3D
