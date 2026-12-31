import type { CSSProperties, ReactNode } from 'react'

export function VoxelBox({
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
  frontContent?: ReactNode
  backContent?: ReactNode
  leftContent?: ReactNode
  rightContent?: ReactNode
  topContent?: ReactNode
  skipTop?: boolean
  skipBottom?: boolean
  className?: string
}) {
  const rotate =
    rx || ry || rz
      ? ` rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`
      : ''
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
export function VoxelWedge({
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
  topContent?: ReactNode
  bottomContent?: ReactNode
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
