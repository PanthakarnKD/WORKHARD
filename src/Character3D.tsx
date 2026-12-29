import {
  Fragment,
  memo,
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
}) {
  const rotate =
    rx || ry || rz ? ` rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)` : ''
  const style = {
    width: w,
    height: h,
    transform: `translate3d(${x - w / 2}px, ${y - h / 2}px, ${z}px)${rotate}`,
  } as CSSProperties

  return (
    <div className="v3d-box" style={style}>
      <div
        className="v3d-face"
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
        className="v3d-face"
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
        className="v3d-face"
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
        className="v3d-face"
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
      <div
        className="v3d-face"
        style={{
          width: w,
          height: d,
          background: top ?? front,
          top: (h - d) / 2,
          transform: `rotateX(90deg) translateZ(${h / 2}px)`,
        }}
      />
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
    </div>
  )
}

function Character3DInner({
  gender,
  outfit,
  compact = false,
}: {
  gender: CharacterGender
  outfit: Outfit
  compact?: boolean
}) {
  const rigRef = useRef<HTMLDivElement>(null)
  const angles = useRef({ rotY: -26, rotX: -10 })
  const rafId = useRef<number | null>(null)
  const drag = useRef<{ x: number; y: number; rotY: number; rotX: number } | null>(
    null,
  )

  const applyTransform = (animate: boolean) => {
    const el = rigRef.current
    if (!el) return
    el.classList.toggle('is-dragging', !animate)
    el.style.transform = `rotateX(${angles.current.rotX}deg) rotateY(${angles.current.rotY}deg)`
  }

  const rotateBy = (deltaY: number) => {
    angles.current.rotY += deltaY
    applyTransform(true)
  }

  const resetView = () => {
    angles.current = { rotY: -26, rotX: -10 }
    applyTransform(true)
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

  const isLayeredJacket =
    top.detail === 'zip' ||
    top.detail === 'cardigan' ||
    top.detail === 'buttons' ||
    top.detail === 'badge' ||
    top.detail === 'lapel' ||
    top.detail === 'hood'

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      rotY: angles.current.rotY,
      rotX: angles.current.rotX,
    }
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return
    const dx = e.clientX - drag.current.x
    const dy = e.clientY - drag.current.y
    angles.current.rotY = drag.current.rotY + dx * 0.85
    angles.current.rotX = Math.max(
      -32,
      Math.min(22, drag.current.rotX - dy * 0.45),
    )
    if (rafId.current === null) {
      rafId.current = window.requestAnimationFrame(() => {
        rafId.current = null
        applyTransform(false)
      })
    }
  }
  const onPointerUp = () => {
    drag.current = null
  }

  return (
    <div className={`v3d-turntable ${compact ? 'is-compact' : ''}`}>
      <div
        className="v3d-viewport"
        role="region"
        aria-label="3D Avatar — drag to rotate"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div ref={rigRef} className="v3d-rig">
          {/* Floor Pedestal / High-Rarity Aura */}
          <div
            className="v3d-floor"
            style={{
              boxShadow: auraColor
                ? `0 0 28px ${auraColor}, inset 0 0 14px ${auraColor}`
                : undefined,
              borderColor: auraColor ?? 'rgba(148,163,184,0.35)',
            }}
          />

          {/* ==================== 1. BASE HEAD + 3D HAIR SHELL (Snug on shoulders) ==================== */}
          <div className="v3d-head-group">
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
          {/* Symmetric 3D Ears */}
          <VoxelBox w={6} h={12} d={10} x={-25} y={-75} front={skin.main} side={skin.side} top={skin.light} />
          <VoxelBox w={6} h={12} d={10} x={25} y={-75} front={skin.main} side={skin.side} top={skin.light} />

          {/* 3D Layered Hair Cap (Protrudes +4px outside head like Minecraft Bedrock 3D layer) */}
          <VoxelBox w={50} h={13} d={50} y={-98} front={hair.main} back={hair.main} side={hair.side} top={hair.light} />
          {/* 3D Hair Back Plate (Female defaults to long flowing hair; Male stays short) */}
          <VoxelBox
            w={50}
            h={
              hairStyle === 'long' || (gender === 'female' && hairStyle === 'short')
                ? 76
                : hairStyle === 'bob'
                  ? 46
                  : 34
            }
            d={8}
            y={
              hairStyle === 'long' || (gender === 'female' && hairStyle === 'short')
                ? -54
                : hairStyle === 'bob'
                  ? -69
                  : -75
            }
            z={-23}
            front={hair.main}
            back={hair.main}
            side={hair.side}
            top={hair.light}
          />
          {/* 3D Sideburns / Hair Side Flaps (Long front locks for Female) */}
          <VoxelBox
            w={6}
            h={
              hairStyle === 'long' || (gender === 'female' && hairStyle === 'short')
                ? 50
                : 20
            }
            d={
              hairStyle === 'long' || (gender === 'female' && hairStyle === 'short')
                ? 14
                : 24
            }
            x={-24}
            y={
              hairStyle === 'long' || (gender === 'female' && hairStyle === 'short')
                ? -72
                : -86
            }
            z={
              hairStyle === 'long' || (gender === 'female' && hairStyle === 'short')
                ? 2
                : -8
            }
            front={hair.main}
            side={hair.side}
            top={hair.light}
          />
          <VoxelBox
            w={6}
            h={
              hairStyle === 'long' || (gender === 'female' && hairStyle === 'short')
                ? 50
                : 20
            }
            d={
              hairStyle === 'long' || (gender === 'female' && hairStyle === 'short')
                ? 14
                : 24
            }
            x={24}
            y={
              hairStyle === 'long' || (gender === 'female' && hairStyle === 'short')
                ? -72
                : -86
            }
            z={
              hairStyle === 'long' || (gender === 'female' && hairStyle === 'short')
                ? 2
                : -8
            }
            front={hair.main}
            side={hair.side}
            top={hair.light}
          />
          {/* 3D Bangs Blocks */}
          <VoxelBox w={14} h={8} d={6} x={-15} y={-91} z={23} front={hair.main} side={hair.side} top={hair.light} />
          <VoxelBox w={16} h={6} d={6} x={14} y={-92} z={23} front={hair.main} side={hair.side} top={hair.light} />
          {hairStyle === 'spiky' && (
            <>
              <VoxelBox w={12} h={12} d={12} x={-14} y={-108} z={4} front={hair.main} side={hair.side} top={hair.light} />
              <VoxelBox w={14} h={15} d={14} x={2} y={-110} z={0} front={hair.main} side={hair.side} top={hair.light} />
              <VoxelBox w={12} h={11} d={12} x={16} y={-107} z={-2} front={hair.main} side={hair.side} top={hair.light} />
            </>
          )}
          {hairStyle === 'curly' && (
            <>
              <VoxelBox w={18} h={12} d={18} x={-16} y={-106} z={6} front={hair.main} side={hair.side} top={hair.light} />
              <VoxelBox w={20} h={14} d={20} x={0} y={-108} z={2} front={hair.main} side={hair.side} top={hair.light} />
              <VoxelBox w={18} h={12} d={18} x={16} y={-106} z={6} front={hair.main} side={hair.side} top={hair.light} />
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

          {/* ==================== 2. 3D GLASSES (PROTRUDING FRAME + ARMS) ==================== */}
          {glasses && (
            <>
              <VoxelBox
                w={17}
                h={12}
                d={5}
                x={-11}
                y={-77}
                z={24}
                front={glasses.shape === 'round' ? 'rgba(255,255,255,0.3)' : glasses.color}
                side={glasses.color}
                top={glasses.accent}
              />
              <VoxelBox
                w={17}
                h={12}
                d={5}
                x={11}
                y={-77}
                z={24}
                front={glasses.shape === 'round' ? 'rgba(255,255,255,0.3)' : glasses.color}
                side={glasses.color}
                top={glasses.accent}
              />
              <VoxelBox w={10} h={4} d={5} x={0} y={-78} z={24} front={glasses.accent} side={glasses.color} />
              {/* Left & Right Temple Arms */}
              <VoxelBox w={4} h={4} d={34} x={-24} y={-78} z={8} front={glasses.color} side={glasses.color} />
              <VoxelBox w={4} h={4} d={34} x={24} y={-78} z={8} front={glasses.color} side={glasses.color} />
            </>
          )}

          {/* ==================== 3. 3D SCULPTED HAT ==================== */}
          {hat?.shape === 'crown' && (
            <>
              <VoxelBox w={54} h={10} d={54} y={-106} front={hat.color} side={hat.side} top={hat.color} />
              <VoxelBox w={10} h={14} d={10} x={-18} y={-116} z={18} front={hat.color} side={hat.side} top="#fef08a" />
              <VoxelBox w={12} h={18} d={12} x={0} y={-118} z={20} front={hat.color} side={hat.side} top="#fef08a" />
              <VoxelBox w={10} h={14} d={10} x={18} y={-116} z={18} front={hat.color} side={hat.side} top="#fef08a" />
              {/* 3D Protruding Crown Jewels */}
              <VoxelBox w={7} h={7} d={5} x={0} y={-108} z={28} front={hat.accent} side="#991b1b" />
              <VoxelBox w={6} h={6} d={5} x={-16} y={-107} z={28} front="#38bdf8" side="#0284c7" />
              <VoxelBox w={6} h={6} d={5} x={16} y={-107} z={28} front="#22c55e" side="#15803d" />
            </>
          )}
          {hat?.shape === 'cap' && (
            <>
              <VoxelBox w={52} h={16} d={52} y={-108} front={hat.color} side={hat.side} top={hat.color} />
              <VoxelBox w={52} h={5} d={22} y={-101} z={32} front={hat.side} side={hat.side} top={hat.color} />
              <VoxelBox w={14} h={7} d={4} y={-108} z={27} front={hat.accent} side={hat.accent} />
            </>
          )}
          {hat?.shape === 'beanie' && (
            <>
              <VoxelBox w={54} h={9} d={54} y={-103} front={hat.side} side={hat.side} top={hat.color} />
              <VoxelBox w={48} h={14} d={48} y={-113} front={hat.color} side={hat.side} top={hat.color} />
              <VoxelBox w={12} h={12} d={12} y={-124} front={hat.accent} side={hat.accent} top="#ffffff" />
            </>
          )}
          {hat?.shape === 'helm' && (
            <>
              <VoxelBox w={54} h={18} d={54} y={-108} front={hat.color} side={hat.side} top={hat.color} />
              <VoxelBox w={56} h={5} d={56} y={-100} front={hat.accent} side={hat.accent} />
              <VoxelBox w={8} h={18} d={8} x={-30} y={-118} z={4} rz={-22} front={hat.accent} side="#b45309" />
              <VoxelBox w={8} h={18} d={8} x={30} y={-118} z={4} rz={22} front={hat.accent} side="#b45309" />
            </>
          )}
          {hat?.shape === 'bucket' && (
            <>
              <VoxelBox w={52} h={15} d={52} y={-108} front={hat.color} side={hat.side} top={hat.color} />
              <VoxelBox w={66} h={4} d={66} y={-100} front={hat.side} side={hat.side} top={hat.color} />
              <VoxelBox w={54} h={4} d={54} y={-103} front={hat.accent} side={hat.accent} />
            </>
          )}
          {hat?.shape === 'beret' && (
            <>
              <VoxelBox w={58} h={11} d={58} x={4} y={-107} rz={8} front={hat.color} side={hat.side} top={hat.color} />
              <VoxelBox w={50} h={5} d={50} y={-101} front={hat.side} side={hat.side} />
              <VoxelBox w={6} h={6} d={6} x={4} y={-114} front={hat.accent} side={hat.side} />
            </>
          )}
          {hat?.shape === 'visor' && (
            <>
              <VoxelBox w={54} h={12} d={54} y={-104} front={hat.color} side={hat.side} top={hat.color} />
              <VoxelBox w={56} h={8} d={12} y={-101} z={26} front={hat.accent} side={hat.color} />
            </>
          )}
          {hat?.shape === 'tiara' && (
            <>
              <VoxelBox w={52} h={6} d={52} y={-104} front={hat.side} side={hat.side} top={hat.color} />
              <VoxelBox w={12} h={14} d={6} x={0} y={-113} z={24} front={hat.accent} side={hat.color} />
              <VoxelBox w={8} h={9} d={6} x={-14} y={-110} z={23} front={hat.color} side={hat.side} />
              <VoxelBox w={8} h={9} d={6} x={14} y={-110} z={23} front={hat.color} side={hat.side} />
            </>
          )}

          {/* 3D Earrings on Both Ears */}
          {earring && (
            <>
              <VoxelBox w={5} h={8} d={5} x={-29} y={-68} z={0} front={earring.color} side={earring.accent} top={earring.accent} />
              <VoxelBox w={5} h={8} d={5} x={29} y={-68} z={0} front={earring.color} side={earring.accent} top={earring.accent} />
            </>
          )}

          </div>

          {/* ==================== 3.5. 3D BACK WINGS ==================== */}
          {wings && (
            <>
              <VoxelBox w={34} h={28} d={5} x={-32} y={-24} z={-18} ry={22} rz={-14} front={wings.color} back={wings.color} side={wings.accent} top={wings.accent} />
              <VoxelBox w={34} h={28} d={5} x={32} y={-24} z={-18} ry={-22} rz={14} front={wings.color} back={wings.color} side={wings.accent} top={wings.accent} />
              <VoxelBox w={24} h={18} d={4} x={-40} y={-6} z={-20} ry={28} rz={-24} front={wings.accent} back={wings.accent} side={wings.color} />
              <VoxelBox w={24} h={18} d={4} x={40} y={-6} z={-20} ry={-28} rz={24} front={wings.accent} back={wings.accent} side={wings.color} />
            </>
          )}

          {/* ==================== 4. SHORT NECK + INNER BODY + 3D OUTER JACKET/SHIRT SHELL ==================== */}
          <VoxelBox w={20} h={6} d={18} y={-45} front={skin.main} side={skin.side} top={skin.side} />
          {/* 3D Necklace & Pendant */}
          {necklace && (
            <>
              <VoxelBox w={24} h={4} d={22} y={-42} front={necklace.color} side={necklace.color} top={necklace.accent} />
              <VoxelBox w={8} h={9} d={5} y={-35} z={15} front={necklace.accent} side={necklace.color} />
            </>
          )}

          {/* Inner Torso / Undershirt (Slimmer hourglass waist for Female) */}
          <VoxelBox
            w={gender === 'female' ? 34 : 40}
            h={48}
            d={gender === 'female' ? 19 : 22}
            y={-18}
            front={isLayeredJacket ? '#f8f4ec' : top.color}
            back={top.color}
            side={top.side}
            top={top.color}
          />

          {/* 3D OUTER GARMENT SHELL (Real protruding panels + Fuller Female bust contouring) */}
          {isLayeredJacket ? (
            <>
              {/* Left & Right Open-Front 3D Jacket Panels */}
              <VoxelBox w={gender === 'female' ? 13 : 14} h={50} d={28} x={gender === 'female' ? -13 : -16} y={-18} front={top.color} back={top.color} side={top.side} top={top.color} />
              <VoxelBox w={gender === 'female' ? 13 : 14} h={50} d={28} x={gender === 'female' ? 13 : 16} y={-18} front={top.color} back={top.color} side={top.side} top={top.color} />
              {/* Back Jacket Shell */}
              <VoxelBox w={gender === 'female' ? 40 : 46} h={50} d={6} y={-18} z={-12} front={top.color} back={top.color} side={top.side} top={top.color} />
              {/* Female Fuller Sculpted Bust Fitted with Jacket & Inner Top */}
              {gender === 'female' && (
                <>
                  <VoxelBox w={17} h={16} d={16} x={-9.5} y={-27} z={15} rx={-14} front={top.color} side={top.side} top={top.color} bottom={top.side} />
                  <VoxelBox w={17} h={16} d={16} x={9.5} y={-27} z={15} rx={-14} front={top.color} side={top.side} top={top.color} bottom={top.side} />
                  <VoxelBox w={9} h={13} d={10} x={0} y={-27} z={14} rx={-12} front="#f8f4ec" side="#e2e8f0" top="#ffffff" />
                </>
              )}
              {/* Raised 3D Collar */}
              <VoxelBox w={gender === 'female' ? 38 : 44} h={8} d={8} y={-44} z={-10} front={top.side} side={top.side} top={top.accent} />
              <VoxelBox w={10} h={10} d={10} x={-14} y={-42} z={8} front={top.color} side={top.side} top={top.accent} />
              <VoxelBox w={10} h={10} d={10} x={14} y={-42} z={8} front={top.color} side={top.side} top={top.accent} />
              {/* Jacket Hem Pockets / Emblem */}
              <VoxelBox w={10} h={9} d={5} x={-15} y={-6} z={14} front={top.side} side={top.side} top={top.accent} />
              <VoxelBox w={10} h={9} d={5} x={15} y={-6} z={14} front={top.side} side={top.side} top={top.accent} />
              {(top.detail === 'badge' || top.detail === 'lapel') && (
                <>
                  {/* 3D Shoulder Pauldrons for Legendary / Mythic */}
                  <VoxelBox w={18} h={9} d={24} x={-31} y={-38} front={top.accent} side={top.side} top={top.accent} />
                  <VoxelBox w={18} h={9} d={24} x={31} y={-38} front={top.accent} side={top.side} top={top.accent} />
                </>
              )}
            </>
          ) : (
            <>
              {/* 3D T-Shirt / Crop Top / Polo / Sweater Outer Shell */}
              <VoxelBox w={gender === 'female' ? 38 : 44} h={48} d={gender === 'female' ? 23 : 26} y={-18} front={top.color} back={top.color} side={top.side} top={top.color} />
              {/* Female Fuller Sculpted Bust Wrapped in Equipped Top */}
              {gender === 'female' && (
                <>
                  <VoxelBox w={19} h={16} d={16} x={-9.5} y={-27} z={15} rx={-14} front={top.color} side={top.side} top={top.color} bottom={top.side} />
                  <VoxelBox w={19} h={16} d={16} x={9.5} y={-27} z={15} rx={-14} front={top.color} side={top.side} top={top.color} bottom={top.side} />
                </>
              )}
              {top.detail === 'collar' && (
                <VoxelBox w={24} h={7} d={28} y={-41} front={top.accent} side={top.accent} top={top.accent} />
              )}
              {top.detail === 'stripe' && (
                <>
                  <VoxelBox w={gender === 'female' ? 42 : 46} h={5} d={gender === 'female' ? 26 : 28} y={-28} front={top.accent} side={top.accent} />
                  <VoxelBox w={gender === 'female' ? 42 : 46} h={5} d={gender === 'female' ? 26 : 28} y={-14} front={top.accent} side={top.accent} />
                </>
              )}
            </>
          )}

          {/* ==================== 5. 3D ARMS WITH PUFFED LAYERED SLEEVES ==================== */}
          {/* Inner Left & Right Arms (Skin hands) */}
          <VoxelBox w={13} h={42} d={14} x={-30} y={-17} front={skin.main} side={skin.side} top={skin.light} />
          <VoxelBox w={13} h={42} d={14} x={30} y={-17} front={skin.main} side={skin.side} top={skin.light} />
          {/* 3D Layered Puffed Sleeve Ribs (Just like the orange puffer jacket in the reference!) */}
          {[-34, -23, -12].map((sy, idx) => (
            <Fragment key={sy}>
              <VoxelBox
                w={isLayeredJacket ? 18 : 16}
                h={10}
                d={isLayeredJacket ? 20 : 17}
                x={-31}
                y={sy}
                front={idx % 2 === 0 ? top.color : top.side}
                side={top.side}
                top={top.color}
              />
              <VoxelBox
                w={isLayeredJacket ? 18 : 16}
                h={10}
                d={isLayeredJacket ? 20 : 17}
                x={31}
                y={sy}
                front={idx % 2 === 0 ? top.color : top.side}
                side={top.side}
                top={top.color}
              />
            </Fragment>
          ))}
          {/* 3D Sleeve Cuffs */}
          <VoxelBox w={17} h={5} d={18} x={-31} y={-5} front={top.accent} side={top.side} />
          <VoxelBox w={17} h={5} d={18} x={31} y={-5} front={top.accent} side={top.side} />

          {/* 3D Wrist Watch / Bracelet */}
          {wrist && (
            <>
              <VoxelBox w={16} h={5} d={17} x={-30} y={1} front={wrist.color} side={wrist.color} top={wrist.accent} />
              <VoxelBox w={7} h={7} d={4} x={-30} y={1} z={10} front={wrist.accent} side={wrist.color} />
            </>
          )}

          {/* ==================== 6. 3D MULTI-BLOCK HELD ITEM ==================== */}
          {held?.shape === 'sword' && (
            <>
              <VoxelBox w={6} h={12} d={6} x={36} y={4} z={10} front="#450a0a" side="#2a0606" />
              <VoxelBox w={18} h={5} d={8} x={36} y={-3} z={10} front="#f59e0b" side="#b45309" />
              <VoxelBox w={9} h={34} d={5} x={36} y={-22} z={10} front="#ef4444" side="#b91c1c" top="#fef08a" />
              <VoxelBox w={4} h={28} d={7} x={36} y={-22} z={10} front="#fef08a" side="#fde047" />
            </>
          )}
          {held?.shape === 'wand' && (
            <>
              <VoxelBox w={5} h={36} d={5} x={36} y={-10} z={10} front="#581c87" side="#3b0764" />
              <VoxelBox w={14} h={14} d={14} x={36} y={-32} z={10} ry={45} front="#e879f9" side="#a855f7" top="#f5d0fe" />
            </>
          )}
          {held?.shape === 'trophy' && (
            <>
              <VoxelBox w={14} h={5} d={14} x={36} y={4} z={12} front="#92400e" side="#78350f" />
              <VoxelBox w={6} h={8} d={6} x={36} y={-2} z={12} front="#ca8a04" side="#a16207" />
              <VoxelBox w={16} h={14} d={14} x={36} y={-12} z={12} front="#facc15" side="#eab308" top="#fef08a" />
            </>
          )}
          {held?.shape === 'orb' && (
            <VoxelBox w={18} h={18} d={18} x={38} y={-6} z={14} ry={45} rx={20} front={held.color} side={held.accent ?? '#fde047'} top={held.accent ?? '#fde047'} />
          )}
          {held?.shape === 'skateboard' && (
            <VoxelBox w={10} h={34} d={6} x={37} y={-4} z={12} front={held.color} side={held.accent ?? '#38bdf8'} top={held.accent ?? '#38bdf8'} />
          )}
          {(held?.shape === 'coffee' ||
            held?.shape === 'book' ||
            held?.shape === 'tablet' ||
            held?.shape === 'phone' ||
            held?.shape === 'icedDrink' ||
            held?.shape === 'briefcase' ||
            held?.shape === 'bag' ||
            held?.shape === 'mirror') && (
            <VoxelBox
              w={14}
              h={18}
              d={10}
              x={36}
              y={-2}
              z={12}
              front={held.color}
              side={held.accent ?? held.color}
              frontContent={<span className="v3d-held-emoji">{held.icon}</span>}
            />
          )}

          {/* ==================== 7. 3D BELT + LAYERED PANTS / SKIRT + FEMALE HIP/GLUTE CONTOUR ==================== */}
          <VoxelBox w={gender === 'female' ? 42 : 45} h={7} d={gender === 'female' ? 25 : 27} y={7} front="#1e293b" side="#0f172a" />
          <VoxelBox w={11} h={8} d={5} y={7} z={gender === 'female' ? 14 : 15} front={bottom.accent} side={bottom.side} />

          {/* Female Fuller Sculpted Hips & Glutes Fitted with Equipped Bottom */}
          {gender === 'female' && (
            <>
              <VoxelBox w={50} h={15} d={30} y={15} z={-3} front={bottom.color} back={bottom.color} side={bottom.side} top={bottom.color} />
              <VoxelBox w={21} h={17} d={15} x={-10.5} y={16} z={-16} rx={12} front={bottom.color} back={bottom.color} side={bottom.side} top={bottom.color} bottom={bottom.side} />
              <VoxelBox w={21} h={17} d={15} x={10.5} y={16} z={-16} rx={12} front={bottom.color} back={bottom.color} side={bottom.side} top={bottom.color} bottom={bottom.side} />
            </>
          )}

          {/* Base Inner Legs */}
          <VoxelBox w={16} h={38} d={18} x={-11} y={28} front={skin.main} side={skin.side} />
          <VoxelBox w={16} h={38} d={18} x={11} y={28} front={skin.main} side={skin.side} />

          {/* 3D Outer Pants / Shorts / Layered Skirt Shell */}
          {bottom.shape === 'skirt' || bottom.shape === 'pleats' ? (
            <>
              <VoxelBox w={48} h={16} d={30} y={18} front={bottom.color} side={bottom.side} />
              <VoxelBox w={52} h={12} d={34} y={28} front={bottom.color} side={bottom.side} />
              <VoxelBox w={53} h={4} d={35} y={33} front={bottom.accent} side={bottom.accent} />
            </>
          ) : (
            <>
              <VoxelBox
                w={20}
                h={bottom.shape === 'shorts' ? 20 : 34}
                d={22}
                x={-11}
                y={bottom.shape === 'shorts' ? 20 : 27}
                front={bottom.color}
                side={bottom.side}
              />
              <VoxelBox
                w={20}
                h={bottom.shape === 'shorts' ? 20 : 34}
                d={22}
                x={11}
                y={bottom.shape === 'shorts' ? 20 : 27}
                front={bottom.color}
                side={bottom.side}
              />
              {/* 3D Side Cargo Pockets / Rolled Cuffs */}
              <VoxelBox w={4} h={11} d={11} x={-22} y={24} front={bottom.side} side={bottom.side} top={bottom.accent} />
              <VoxelBox w={4} h={11} d={11} x={22} y={24} front={bottom.side} side={bottom.side} top={bottom.accent} />
            </>
          )}

          {/* ==================== 8. 3D SCULPTED SHOES (UPPER + SOLE + WINGS) ==================== */}
          <VoxelBox w={22} h={11} d={26} x={-11} y={48} z={2} front={shoeMain} side={shoeSide} top={shoeMain} />
          <VoxelBox w={23} h={5} d={28} x={-11} y={54} z={2} front={shoeAccent} side={shoeSide} />
          <VoxelBox w={22} h={11} d={26} x={11} y={48} z={2} front={shoeMain} side={shoeSide} top={shoeMain} />
          <VoxelBox w={23} h={5} d={28} x={11} y={54} z={2} front={shoeAccent} side={shoeSide} />
          {(shoeRarity === 'purple' || shoeRarity === 'red') && (
            <>
              <VoxelBox w={8} h={10} d={4} x={-24} y={47} z={-4} rz={-25} front={shoeAccent} side={shoeMain} />
              <VoxelBox w={8} h={10} d={4} x={24} y={47} z={-4} rz={25} front={shoeAccent} side={shoeMain} />
            </>
          )}
        </div>
      </div>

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
    </div>
  )
}

const Character3D = memo(Character3DInner)
export default Character3D
