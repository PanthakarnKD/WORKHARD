import {
  bottomStyles,
  glassesStyles,
  hatStyles,
  heldStyles,
  shoeStyles,
  topStyles,
  type WardrobeItem,
} from './characterStyle'

export default function ItemArtwork({ item }: { item: WardrobeItem }) {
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
        {/* Left & Right 3D Voxel Shoes */}
        <g transform="translate(4 22)">
          <rect x="4" y="10" width="28" height="19" rx="3" fill={s.color} />
          <polygon points="32,10 38,6 38,25 32,29" fill={s.side} />
          <rect x="4" y="25" width="28" height="5" rx="1" fill={s.accent} />
          <rect x="9" y="14" width="15" height="3" rx="1" fill={s.accent} opacity=".85" />
          {(s.rarity === 'purple' || s.rarity === 'red') && (
            <polygon points="4,15 -4,7 1,21" fill={s.accent} />
          )}
        </g>
        <g transform="translate(38 22)">
          <rect x="4" y="10" width="28" height="19" rx="3" fill={s.color} />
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
        ) : s.shape === 'helm' ? (
          <g>
            <rect x="14" y="22" width="52" height="30" rx="6" fill={s.color} />
            <polygon points="66,22 74,17 74,47 66,52" fill={s.side} />
            <polygon points="14,28 3,10 22,22" fill={s.accent} />
            <polygon points="66,28 77,10 58,22" fill={s.accent} />
            <rect x="14" y="45" width="52" height="7" fill={s.accent} />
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

  const s = heldStyles[item.index] ?? heldStyles[0]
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
          <rect x="0" y="0" width="40" height="52" rx="5" fill="#1e293b" />
          <rect x="4" y="4" width="32" height="42" rx="2" fill="#38bdf8" />
          <line x1="9" y1="14" x2="29" y2="14" stroke="#e0f2fe" strokeWidth="3" />
          <line x1="9" y1="23" x2="24" y2="23" stroke="#e0f2fe" strokeWidth="3" />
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
