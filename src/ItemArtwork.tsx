import { memo } from 'react'
import {
  bottomStyles,
  earringStyles,
  glassesStyles,
  hatStyles,
  heldStyles,
  necklaceStyles,
  shoeStyles,
  topStyles,
  wingsStyles,
  wristStyles,
  type WardrobeItem,
} from './characterStyle'

function ItemArtworkInner({ item }: { item: WardrobeItem }) {
  if (item.category === 'top') {
    const s = topStyles[item.index] ?? topStyles[0]
    return (
      <svg viewBox="0 0 80 74" className="item-art-svg" aria-hidden="true">
        {/* Left & Right Sleeves */}
        <rect x="6" y="18" width="14" height="28" rx="3" fill={s.color} />
        <rect x="6" y="41" width="14" height="4" fill={s.accent} opacity=".9" />
        <rect x="60" y="18" width="14" height="28" rx="3" fill={s.color} />
        <polygon points="74,18 78,15 78,43 74,46" fill={s.side} />
        <rect x="60" y="41" width="14" height="4" fill={s.accent} opacity=".9" />
        {/* Torso 3D */}
        <rect x="19" y="15" width="42" height="46" rx="4" fill={s.color} />
        <polygon points="61,15 66,12 66,58 61,61" fill={s.side} />
        <polygon points="19,15 24,12 66,12 61,15" fill={s.accent} opacity=".45" />
        {/* Collar Cutout */}
        <path d="M31 15 Q40 23 49 15" fill="#f8fafc" />
        {s.detail === 'plain' && (
          <g>
            <rect x="46" y="29" width="9" height="9" rx="1.5" fill={s.side} opacity=".85" />
            <rect x="46" y="29" width="9" height="2" fill={s.accent} opacity=".9" />
          </g>
        )}
        {s.detail === 'stripe' && (
          <path d="M20 29h40 M20 39h40 M20 49h40" stroke={s.accent} strokeWidth="3.5" />
        )}
        {s.detail === 'hood' && (
          <g stroke={s.accent} strokeWidth="2.4" fill="none">
            <path d="M26 17 Q40 28 54 17" />
            <line x1="35" y1="25" x2="35" y2="39" />
            <line x1="45" y1="25" x2="45" y2="39" />
            <rect x="27" y="44" width="26" height="11" rx="2.5" fill={s.side} stroke="none" />
          </g>
        )}
        {s.detail === 'collar' && (
          <g>
            <polygon points="28,15 40,27 52,15" fill={s.accent} />
            <circle cx="40" cy="32" r="2" fill={s.accent} />
            <circle cx="40" cy="39" r="2" fill={s.accent} />
          </g>
        )}
        {s.detail === 'knit' && (
          <path
            d="M21 29 l6 5 6-5 7 5 7-5 6 5 6-5 M21 43 l6 5 6-5 7 5 7-5 6 5 6-5"
            stroke={s.accent}
            strokeWidth="2.4"
            fill="none"
          />
        )}
        {s.detail === 'zip' && (
          <g>
            <line x1="40" y1="16" x2="40" y2="60" stroke={s.accent} strokeWidth="2.8" />
            <rect x="24" y="30" width="11" height="8" rx="2" fill={s.accent} opacity=".65" />
            <rect x="45" y="30" width="11" height="8" rx="2" fill={s.accent} opacity=".65" />
          </g>
        )}
        {(s.detail === 'buttons' || s.detail === 'cardigan') && (
          <g>
            <line x1="40" y1="16" x2="40" y2="60" stroke={s.accent} strokeWidth="2.2" />
            {[26, 36, 46].map((y) => (
              <circle key={y} cx="40" cy={y} r="2.6" fill={s.accent} />
            ))}
            <rect x="19" y="15" width="42" height="4" fill={s.accent} opacity=".85" />
          </g>
        )}
        {s.detail === 'badge' && (
          <g>
            <rect x="16" y="13" width="13" height="8" rx="2" fill={s.accent} />
            <rect x="51" y="13" width="13" height="8" rx="2" fill={s.accent} />
            <polygon points="40,24 48,34 40,44 32,34" fill={s.accent} />
            <polygon points="40,28 44,34 40,40 36,34" fill="#c084fc" />
          </g>
        )}
        {s.detail === 'lapel' && (
          <g>
            <polygon points="24,15 40,39 56,15" fill="#450a0a" />
            <path d="M24 15 L40 39 L56 15" fill="none" stroke={s.accent} strokeWidth="3" />
            <rect x="19" y="55" width="42" height="5" fill={s.accent} />
            <circle cx="27" cy="19" r="3.2" fill={s.accent} />
            <circle cx="53" cy="19" r="3.2" fill={s.accent} />
          </g>
        )}
      </svg>
    )
  }

  if (item.category === 'bottom') {
    const s = bottomStyles[item.index] ?? bottomStyles[0]
    return (
      <svg viewBox="0 0 80 74" className="item-art-svg" aria-hidden="true">
        {s.shape === 'skirt' || s.shape === 'pleats' ? (
          <g>
            <polygon points="22,16 58,16 68,58 12,58" fill={s.color} />
            <polygon points="58,16 63,13 73,55 68,58" fill={s.side} />
            <rect x="22" y="14" width="36" height="6" rx="2" fill={s.side} />
            {s.shape === 'pleats' && (
              <path
                d="M28 20 22 56 M40 20 40 56 M52 20 58 56"
                stroke={s.accent}
                strokeWidth="2.4"
                strokeOpacity=".7"
              />
            )}
            <line x1="14" y1="53" x2="66" y2="53" stroke={s.accent} strokeWidth="3" />
          </g>
        ) : (
          <g>
            <rect x="18" y="14" width="44" height="16" rx="2" fill={s.color} />
            <rect x="18" y="28" width="18" height={s.shape === 'shorts' ? 20 : 34} rx="2" fill={s.color} />
            <polygon points="36,28 40,26 40,60 36,62" fill={s.side} />
            <rect x="44" y="28" width="18" height={s.shape === 'shorts' ? 20 : 34} rx="2" fill={s.color} />
            <polygon points="62,14 67,11 67,59 62,62" fill={s.side} />
            {s.cargo && (
              <g>
                <rect x="14" y="34" width="6" height="12" rx="1.5" fill={s.side} stroke={s.accent} strokeWidth="1" />
                <rect x="60" y="34" width="6" height="12" rx="1.5" fill={s.side} stroke={s.accent} strokeWidth="1" />
              </g>
            )}
            <rect x="18" y="14" width="44" height="5" fill="#1e293b" opacity=".55" />
            <rect x="35" y="13" width="10" height="7" rx="1.5" fill={s.accent} />
          </g>
        )}
      </svg>
    )
  }

  if (item.category === 'shoes') {
    const s = shoeStyles[item.index] ?? shoeStyles[0]
    return (
      <svg viewBox="0 0 80 68" className="item-art-svg" aria-hidden="true">
        <g transform="translate(4 22)">
          <rect x="4" y="10" width="28" height="19" rx="3" fill={s.color} stroke="#cbd5e1" strokeWidth="0.8" />
          <polygon points="32,10 38,6 38,25 32,29" fill={s.side} />
          <rect x="4" y="25" width="28" height="5" rx="1" fill={s.accent} />
          <rect x="9" y="14" width="15" height="3" rx="1" fill={s.accent} opacity=".85" />
          {(s.rarity === 'purple' || s.rarity === 'red') && (
            <polygon points="4,15 -4,7 1,21" fill={s.accent} />
          )}
        </g>
        <g transform="translate(38 22)">
          <rect x="4" y="10" width="28" height="19" rx="3" fill={s.color} stroke="#cbd5e1" strokeWidth="0.8" />
          <polygon points="32,10 38,6 38,25 32,29" fill={s.side} />
          <rect x="4" y="25" width="28" height="5" rx="1" fill={s.accent} />
          <rect x="9" y="14" width="15" height="3" rx="1" fill={s.accent} opacity=".85" />
          {(s.rarity === 'purple' || s.rarity === 'red') && (
            <polygon points="38,14 46,6 41,20" fill={s.accent} />
          )}
        </g>
      </svg>
    )
  }

  if (item.category === 'hat') {
    const s = hatStyles[item.index] ?? hatStyles[0]
    return (
      <svg viewBox="0 0 80 68" className="item-art-svg" aria-hidden="true">
        {s.shape === 'crown' ? (
          <g>
            <polygon points="12,50 8,18 27,32 40,10 53,32 72,18 68,50" fill={s.color} stroke={s.side} strokeWidth="2.5" />
            <rect x="12" y="46" width="56" height="10" rx="3" fill={s.side} />
            <circle cx="40" cy="31" r="5" fill={s.accent} />
            <circle cx="22" cy="40" r="3.5" fill="#38bdf8" />
            <circle cx="58" cy="40" r="3.5" fill="#22c55e" />
          </g>
        ) : s.shape === 'tiara' ? (
          <g>
            <path d="M12 46 Q40 12 68 46" fill="none" stroke={s.color} strokeWidth="4" />
            <polygon points="40,14 47,29 40,36 33,29" fill={s.accent} stroke={s.side} strokeWidth="1.5" />
            <circle cx="24" cy="34" r="3.5" fill={s.accent} />
            <circle cx="56" cy="34" r="3.5" fill={s.accent} />
            <rect x="12" y="44" width="56" height="7" rx="3" fill={s.side} />
          </g>
        ) : s.shape === 'helm' ? (
          <g>
            <rect x="14" y="22" width="52" height="30" rx="6" fill={s.color} />
            <polygon points="66,22 74,17 74,47 66,52" fill={s.side} />
            <polygon points="14,28 3,10 22,22" fill={s.accent} />
            <polygon points="66,28 77,10 58,22" fill={s.accent} />
            <rect x="14" y="45" width="52" height="7" fill={s.accent} />
          </g>
        ) : s.shape === 'bucket' ? (
          <g>
            <polygon points="20,18 60,18 64,40 16,40" fill={s.color} />
            <polygon points="8,44 72,44 65,36 15,36" fill={s.side} />
            <rect x="18" y="33" width="44" height="5" fill={s.accent} />
          </g>
        ) : s.shape === 'beret' ? (
          <g>
            <ellipse cx="42" cy="32" rx="28" ry="15" fill={s.color} />
            <rect x="18" y="41" width="44" height="7" rx="3" fill={s.side} />
            <line x1="40" y1="12" x2="43" y2="19" stroke={s.side} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="56" cy="30" r="3" fill={s.accent} />
          </g>
        ) : s.shape === 'visor' ? (
          <g>
            <rect x="10" y="22" width="60" height="22" rx="6" fill={s.color} stroke={s.accent} strokeWidth="2.8" />
            <polygon points="18,30 62,30 58,38 22,38" fill={s.accent} opacity=".85" />
            <line x1="22" y1="26" x2="46" y2="26" stroke="#ffffff" strokeWidth="2.2" opacity=".75" />
          </g>
        ) : s.shape === 'cap' ? (
          <g>
            <rect x="14" y="18" width="46" height="24" rx="5" fill={s.color} />
            <polygon points="60,18 67,13 67,37 60,42" fill={s.side} />
            <polygon points="14,38 66,38 76,47 22,47" fill={s.side} />
            <rect x="30" y="24" width="14" height="7" rx="2" fill={s.accent} />
          </g>
        ) : (
          <g>
            <rect x="14" y="20" width="52" height="26" rx="10" fill={s.color} />
            <rect x="10" y="39" width="60" height="12" rx="4" fill={s.side} />
            <circle cx="40" cy="14" r="8" fill={s.accent} />
          </g>
        )}
      </svg>
    )
  }

  if (item.category === 'glasses') {
    const s = glassesStyles[item.index] ?? glassesStyles[0]
    return (
      <svg viewBox="0 0 80 68" className="item-art-svg" aria-hidden="true">
        {s.shape === 'visor' ? (
          <g>
            <rect x="8" y="22" width="64" height="24" rx="6" fill={s.color} fillOpacity=".82" stroke={s.accent} strokeWidth="3" />
            <line x1="15" y1="29" x2="40" y2="29" stroke="#ffffff" strokeWidth="3" opacity=".75" />
          </g>
        ) : s.shape === 'sun' ? (
          <g stroke={s.accent} strokeWidth="2.5" fill={s.color}>
            <rect x="8" y="22" width="26" height="22" rx="5" />
            <rect x="46" y="22" width="26" height="22" rx="5" />
            <line x1="34" y1="31" x2="46" y2="31" strokeWidth="3.5" />
          </g>
        ) : (
          <g stroke={s.color} strokeWidth="3.5" fill="rgba(255,255,255,0.3)">
            <circle cx="23" cy="34" r="13" />
            <circle cx="57" cy="34" r="13" />
            <line x1="36" y1="34" x2="44" y2="34" />
          </g>
        )}
      </svg>
    )
  }

  if (item.category === 'necklace') {
    const s = necklaceStyles[item.index] ?? necklaceStyles[0]
    return (
      <svg viewBox="0 0 80 68" className="item-art-svg" aria-hidden="true">
        <path
          d="M18 14 Q40 48 62 14"
          fill="none"
          stroke={s.color}
          strokeWidth={s.style === 'choker' ? 6 : 3.5}
          strokeLinecap="round"
          strokeDasharray={s.style === 'pearl' ? '1 7' : undefined}
        />
        {s.style === 'cross' ? (
          <g fill={s.accent} stroke={s.color} strokeWidth="1.2">
            <rect x="37" y="34" width="6" height="20" rx="1.5" />
            <rect x="31" y="39" width="18" height="5.5" rx="1.5" />
          </g>
        ) : s.style === 'heart' ? (
          <path d="M40 53 C30 45 27 36 33 34 C37 33 40 37 40 37 C40 37 43 33 47 34 C53 36 50 45 40 53 Z" fill={s.color} stroke={s.accent} strokeWidth="1.8" />
        ) : s.style === 'tag' ? (
          <rect x="32" y="34" width="16" height="20" rx="4" fill={s.color} stroke={s.accent} strokeWidth="2" />
        ) : s.style === 'moon' ? (
          <path d="M44 34 A11 11 0 1 0 44 54 A8 8 0 1 1 44 34 Z" fill={s.color} stroke={s.accent} strokeWidth="1.6" />
        ) : (
          <polygon points="40,32 49,43 40,54 31,43" fill={s.accent} stroke={s.color} strokeWidth="2" />
        )}
      </svg>
    )
  }

  if (item.category === 'earring') {
    const s = earringStyles[item.index] ?? earringStyles[0]
    return (
      <svg viewBox="0 0 80 68" className="item-art-svg" aria-hidden="true">
        {[25, 55].map((cx) => (
          <g key={cx}>
            {s.style === 'hoop' || s.style === 'halo' ? (
              <circle cx={cx} cy="36" r="11" fill="none" stroke={s.color} strokeWidth="3.5" />
            ) : s.style === 'cross' ? (
              <g fill={s.color} stroke={s.accent} strokeWidth="1.2">
                <rect x={cx - 2.5} y="22" width="5" height="24" rx="1.5" />
                <rect x={cx - 8} y="28" width="16" height="5" rx="1.5" />
              </g>
            ) : s.style === 'stud' || s.style === 'pearl' ? (
              <circle cx={cx} cy="34" r="8" fill={s.color} stroke={s.accent} strokeWidth="2.5" />
            ) : (
              <g>
                <circle cx={cx} cy="22" r="4" fill={s.color} />
                <polygon points={`${cx},26 ${cx + 8},38 ${cx},50 ${cx - 8},38`} fill={s.color} stroke={s.accent} strokeWidth="1.8" />
              </g>
            )}
          </g>
        ))}
      </svg>
    )
  }

  if (item.category === 'wrist') {
    const s = wristStyles[item.index] ?? wristStyles[0]
    return (
      <svg viewBox="0 0 80 68" className="item-art-svg" aria-hidden="true">
        {s.style === 'watch' || s.style === 'holo' ? (
          <g>
            <rect x="12" y="27" width="56" height="14" rx="4" fill={s.color} />
            <rect x="27" y="19" width="26" height="30" rx="6" fill={s.color} stroke={s.accent} strokeWidth="2.5" />
            <circle cx="40" cy="34" r="8" fill={s.accent} opacity=".85" />
          </g>
        ) : (
          <g>
            <ellipse cx="40" cy="35" rx="24" ry="15" fill="none" stroke={s.color} strokeWidth="7" />
            <ellipse cx="40" cy="35" rx="24" ry="15" fill="none" stroke={s.accent} strokeWidth="2.4" strokeDasharray={s.style === 'pearl' ? '2 8' : undefined} />
            <circle cx="40" cy="20" r="4.5" fill={s.accent} />
          </g>
        )}
      </svg>
    )
  }

  if (item.category === 'wings') {
    const s = wingsStyles[item.index] ?? wingsStyles[0]
    return (
      <svg viewBox="0 0 80 68" className="item-art-svg" aria-hidden="true">
        <path
          d="M38 36 C28 16 12 10 6 22 C12 28 10 36 16 42 C22 48 32 46 38 42 Z"
          fill={s.color}
          stroke={s.accent}
          strokeWidth="2.2"
        />
        <path
          d="M42 36 C52 16 68 10 74 22 C68 28 70 36 64 42 C58 48 48 46 42 42 Z"
          fill={s.color}
          stroke={s.accent}
          strokeWidth="2.2"
        />
        <circle cx="40" cy="38" r="4" fill={s.accent} />
      </svg>
    )
  }

  const s = heldStyles[item.index] ?? heldStyles[0]
  const accent = s.accent ?? '#fde047'
  return (
    <svg viewBox="0 0 80 68" className="item-art-svg" aria-hidden="true">
      {s.shape === 'sword' ? (
        <g transform="translate(26 4)">
          <polygon points="14,0 23,12 19,44 9,44 5,12" fill="#ef4444" stroke="#fde047" strokeWidth="2" />
          <line x1="14" y1="8" x2="14" y2="41" stroke="#fef08a" strokeWidth="3" />
          <rect x="1" y="43" width="26" height="6" rx="2" fill="#f59e0b" />
          <rect x="10" y="49" width="8" height="12" rx="2" fill="#450a0a" />
        </g>
      ) : s.shape === 'wand' ? (
        <g transform="translate(24 4)">
          <rect x="13" y="22" width="6" height="38" rx="2" fill="#581c87" />
          <polygon points="16,2 21,12 32,16 21,20 16,30 11,20 0,16 11,12" fill="#e879f9" stroke="#f5d0fe" strokeWidth="1.5" />
        </g>
      ) : s.shape === 'trophy' ? (
        <g transform="translate(18 8)">
          <path d="M8 4h28v18q0 14-14 14T8 22z" fill="#facc15" stroke="#b45309" strokeWidth="2.4" />
          <rect x="17" y="36" width="10" height="8" fill="#ca8a04" />
          <rect x="10" y="44" width="24" height="7" rx="2" fill="#92400e" />
        </g>
      ) : s.shape === 'tablet' ? (
        <g transform="translate(20 8)">
          <rect x="0" y="0" width="40" height="52" rx="5" fill={s.color} />
          <rect x="4" y="4" width="32" height="42" rx="2" fill={accent} />
          <line x1="9" y1="14" x2="29" y2="14" stroke="#ffffff" strokeWidth="3" />
          <line x1="9" y1="23" x2="24" y2="23" stroke="#ffffff" strokeWidth="3" />
        </g>
      ) : s.shape === 'phone' ? (
        <g transform="translate(25 10)">
          <rect x="0" y="0" width="30" height="48" rx="5" fill={s.color} stroke={accent} strokeWidth="2" />
          <rect x="4" y="5" width="22" height="34" rx="2" fill={accent} opacity=".85" />
          <circle cx="15" cy="43" r="2" fill="#ffffff" />
        </g>
      ) : s.shape === 'icedDrink' ? (
        <g transform="translate(23 8)">
          <line x1="22" y1="0" x2="18" y2="16" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="4,16 30,16 26,50 8,50" fill={s.color} stroke={accent} strokeWidth="2" />
          <rect x="2" y="12" width="30" height="5" rx="2" fill={accent} />
        </g>
      ) : s.shape === 'skateboard' ? (
        <g transform="translate(10 22)">
          <rect x="4" y="6" width="52" height="14" rx="7" fill={s.color} stroke={accent} strokeWidth="2.4" />
          <circle cx="16" cy="24" r="5" fill="#1e293b" stroke={accent} strokeWidth="1.5" />
          <circle cx="44" cy="24" r="5" fill="#1e293b" stroke={accent} strokeWidth="1.5" />
        </g>
      ) : s.shape === 'briefcase' || s.shape === 'bag' ? (
        <g transform="translate(16 14)">
          <path d="M16 10 V4 Q24 0 32 4 V10" fill="none" stroke={accent} strokeWidth="3" />
          <rect x="4" y="10" width="40" height="32" rx="5" fill={s.color} stroke={accent} strokeWidth="2" />
          <rect x="20" y="21" width="8" height="6" rx="1.5" fill={accent} />
        </g>
      ) : s.shape === 'mirror' ? (
        <g transform="translate(22 6)">
          <ellipse cx="18" cy="22" rx="15" ry="18" fill={accent} stroke={s.color} strokeWidth="3.5" />
          <line x1="11" y1="14" x2="21" y2="24" stroke="#ffffff" strokeWidth="2.5" opacity=".8" />
          <rect x="14" y="40" width="8" height="16" rx="3" fill={s.color} />
        </g>
      ) : s.shape === 'orb' ? (
        <g transform="translate(16 10)">
          <circle cx="24" cy="24" r="18" fill={s.color} stroke={accent} strokeWidth="3" />
          <circle cx="24" cy="24" r="10" fill={accent} opacity=".75" />
          <ellipse cx="24" cy="24" rx="23" ry="7" fill="none" stroke={accent} strokeWidth="2" transform="rotate(-22 24 24)" />
        </g>
      ) : s.shape === 'book' ? (
        <g transform="translate(20 8)">
          <rect x="0" y="0" width="40" height="52" rx="4" fill="#16a34a" />
          <rect x="6" y="5" width="28" height="42" rx="2" fill="#dcfce7" />
          <line x1="11" y1="16" x2="28" y2="16" stroke="#15803d" strokeWidth="3" />
          <line x1="11" y1="25" x2="28" y2="25" stroke="#15803d" strokeWidth="3" />
        </g>
      ) : (
        <g transform="translate(22 10)">
          <rect x="4" y="10" width="28" height="36" rx="4" fill="#ffffff" stroke="#92400e" strokeWidth="2.5" />
          <rect x="6" y="21" width="24" height="12" fill="#92400e" />
          <rect x="1" y="5" width="34" height="7" rx="2" fill="#78350f" />
        </g>
      )}
    </svg>
  )
}

const ItemArtwork = memo(ItemArtworkInner)
export default ItemArtwork
