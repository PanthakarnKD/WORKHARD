import {
  bottomStyles,
  earringStyles,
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

function highestRarity(rarities: Rarity[]): Rarity {
  return rarities.reduce(
    (best, r) =>
      rarityOrder.indexOf(r) > rarityOrder.indexOf(best) ? r : best,
    'gray' as Rarity,
  )
}

export default function Character({
  gender,
  outfit,
  walking = false,
}: {
  gender: CharacterGender
  outfit: Outfit
  walking?: boolean
}) {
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

  const shoeMain = shoes?.color ?? '#475569'
  const shoeSide = shoes?.side ?? '#334155'
  const shoeAccent = shoes?.accent ?? '#e2e8f0'
  const shoeRarity: Rarity = shoes?.rarity ?? 'gray'

  const maxRarity = highestRarity([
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
  ])
  const auraColor =
    maxRarity === 'gold' || maxRarity === 'purple' || maxRarity === 'red'
      ? rarityMeta[maxRarity].color
      : null

  return (
    <svg
      viewBox="0 0 120 170"
      className={`dress-character voxel-3d ${walking ? 'walking' : ''}`}
      aria-hidden="true"
    >
      {/* 3D Floor Shadow & High-Rarity Aura Ring */}
      <ellipse cx="58" cy="158" rx="32" ry="7" fill="#1e293b" opacity=".22" />
      {auraColor && (
        <g opacity=".75">
          <ellipse
            cx="58"
            cy="157"
            rx="36"
            ry="8"
            fill="none"
            stroke={auraColor}
            strokeWidth="2.4"
          />
          <circle cx="22" cy="112" r="2.2" fill={auraColor} opacity=".85" />
          <circle cx="96" cy="96" r="2.6" fill={auraColor} opacity=".8" />
          <circle cx="26" cy="52" r="2" fill={auraColor} opacity=".7" />
          <circle cx="94" cy="44" r="2.3" fill={auraColor} opacity=".85" />
        </g>
      )}

      {/* Wings Layer (Behind Body) */}
      {wings && (
        <g opacity=".95">
          <path
            d="M40 84 C22 60 6 58 3 72 C10 80 8 92 18 98 C26 104 36 98 42 92 Z"
            fill={wings.color}
            stroke={wings.accent}
            strokeWidth="2"
          />
          <path
            d="M72 84 C90 60 108 58 113 72 C106 80 108 92 98 98 C90 104 80 98 74 92 Z"
            fill={wings.color}
            stroke={wings.accent}
            strokeWidth="2"
          />
        </g>
      )}

      {/* Back Hair Layer (Female defaults to long flowing hair; Male stays short) */}
      {(hairStyle === 'long' || (gender === 'female' && hairStyle === 'short')) && (
        <g>
          <rect x="26" y="34" width="58" height="68" rx="6" fill={hair.side} />
          <rect x="28" y="36" width="50" height="64" rx="5" fill={hair.main} />
        </g>
      )}
      {hairStyle === 'bob' && (
        <g>
          <rect x="29" y="34" width="52" height="40" rx="4" fill={hair.side} />
          <rect x="31" y="36" width="44" height="36" rx="3" fill={hair.main} />
        </g>
      )}
      {hairStyle === 'twinTails' && (
        <g>
          <rect x="17" y="42" width="13" height="44" rx="4" fill={hair.main} />
          <rect x="25" y="42" width="5" height="44" fill={hair.side} />
          <rect x="82" y="42" width="13" height="44" rx="4" fill={hair.main} />
          <rect x="90" y="42" width="5" height="44" fill={hair.side} />
          <rect x="22" y="40" width="9" height="5" rx="2" fill={top.accent} />
          <rect x="81" y="40" width="9" height="5" rx="2" fill={top.accent} />
        </g>
      )}
      {hairStyle === 'ponytail' && (
        <g>
          <polygon points="78,28 96,36 92,76 76,68" fill={hair.side} />
          <polygon points="76,30 92,38 88,74 75,66" fill={hair.main} />
          <rect x="74" y="29" width="7" height="8" rx="2" fill={top.accent} />
        </g>
      )}

      {/* 3D Voxel Legs & Shoes */}
      <g className="character-leg leg-left">
        {/* Leg front + 3D side */}
        <rect
          x="38"
          y="116"
          width="15"
          height="28"
          rx="2"
          fill={bottom.shape === 'pants' ? bottom.color : skin.main}
        />
        <polygon
          points="53,116 58,113 58,141 53,144"
          fill={bottom.shape === 'pants' ? bottom.side : skin.side}
        />
        {/* 3D Voxel Shoe Left */}
        <rect x="35" y="141" width="18" height="12" rx="2" fill={shoeMain} />
        <polygon points="53,141 58,138 58,150 53,153" fill={shoeSide} />
        <rect x="35" y="150" width="18" height="3.5" fill={shoeAccent} />
        <rect x="37" y="143" width="10" height="2" fill={shoeAccent} opacity=".8" />
        {(shoeRarity === 'purple' || shoeRarity === 'red') && (
          <polygon points="35,144 27,139 30,147" fill={shoeAccent} />
        )}
      </g>

      <g className="character-leg leg-right">
        <rect
          x="59"
          y="116"
          width="15"
          height="28"
          rx="2"
          fill={bottom.shape === 'pants' ? bottom.color : skin.main}
        />
        <polygon
          points="74,116 79,113 79,141 74,144"
          fill={bottom.shape === 'pants' ? bottom.side : skin.side}
        />
        {/* 3D Voxel Shoe Right */}
        <rect x="59" y="141" width="18" height="12" rx="2" fill={shoeMain} />
        <polygon points="77,141 82,138 82,150 77,153" fill={shoeSide} />
        <rect x="59" y="150" width="18" height="3.5" fill={shoeAccent} />
        <rect x="61" y="143" width="10" height="2" fill={shoeAccent} opacity=".8" />
        {(shoeRarity === 'purple' || shoeRarity === 'red') && (
          <polygon points="82,143 90,138 87,146" fill={shoeAccent} />
        )}
      </g>

      {/* 3D Voxel Bottom (Pants / Shorts / Skirt / Pleats) */}
      {bottom.shape === 'skirt' || bottom.shape === 'pleats' ? (
        <g>
          <polygon
            points="36,104 75,104 82,131 30,131"
            fill={bottom.color}
          />
          <polygon
            points="75,104 81,101 87,128 82,131"
            fill={bottom.side}
          />
          {bottom.shape === 'pleats' && (
            <path
              d="M42 106 38 130 M52 106 51 130 M62 106 63 130 M71 106 75 130"
              stroke={bottom.accent}
              strokeOpacity=".65"
              strokeWidth="2"
            />
          )}
          {(bottom.rarity === 'gold' ||
            bottom.rarity === 'purple' ||
            bottom.rarity === 'red') && (
            <line
              x1="31"
              y1="128"
              x2="81"
              y2="128"
              stroke={bottom.accent}
              strokeWidth="2.4"
            />
          )}
        </g>
      ) : (
        <g>
          {gender === 'female' ? (
            <>
              {/* Feminine fuller curved hips fitted with equipped pants/shorts */}
              <polygon
                points="36,104 76,104 83,124 29,124"
                fill={bottom.color}
              />
              <polygon
                points="76,104 82,101 89,121 83,124"
                fill={bottom.side}
              />
            </>
          ) : (
            <>
              <rect x="37" y="104" width="38" height="18" rx="2" fill={bottom.color} />
              <polygon points="75,104 80,101 80,119 75,122" fill={bottom.side} />
            </>
          )}
          {/* Belt & Buckle */}
          <rect x="37" y="104" width="38" height="4.5" fill="#1e293b" opacity=".55" />
          <rect x="52" y="103.5" width="8" height="5.5" rx="1" fill={bottom.accent} />
        </g>
      )}

      {/* 3D Voxel Left Arm */}
      <g className="character-arms">
        <rect x="23" y="74" width="13" height="27" rx="2" fill={top.color} />
        <polygon points="36,74 40,72 40,99 36,101" fill={top.side} />
        <rect x="23" y="99" width="13" height="10" rx="2" fill={skin.main} />
        <polygon points="36,99 40,97 40,107 36,109" fill={skin.side} />
        {/* Cuff detail */}
        <rect x="23" y="96" width="13" height="3.5" fill={top.accent} opacity=".85" />
        {/* Wrist Accessory on Left Arm */}
        {wrist && (
          <g>
            <rect x="22" y="99" width="15" height="4" rx="1.5" fill={wrist.color} stroke={wrist.accent} strokeWidth="0.9" />
            <circle cx="29.5" cy="101" r="2" fill={wrist.accent} />
          </g>
        )}
      </g>

      {/* 3D Voxel Torso Block */}
      <g>
        <rect x="37" y="72" width="38" height="35" rx="3" fill={top.color} />
        {/* Right 3D Depth Face */}
        <polygon points="75,72 81,69 81,104 75,107" fill={top.side} />
        {/* Top Shoulder Highlight */}
        <polygon points="37,72 43,69 81,69 75,72" fill={top.accent} opacity=".35" />
        {/* Feminine Fuller Bust Contour & Fitted Top Highlight */}
        {gender === 'female' && (
          <g>
            <ellipse cx="47" cy="85" rx="9.8" ry="7.4" fill={top.color} stroke={top.side} strokeWidth="1.35" />
            <ellipse cx="65" cy="85" rx="9.8" ry="7.4" fill={top.color} stroke={top.side} strokeWidth="1.35" />
            <path d="M40 90 Q47 95 55 90 M57 90 Q65 95 72 90" fill="none" stroke={top.side} strokeWidth="1.8" strokeLinecap="round" opacity=".78" />
          </g>
        )}

        {/* Rarity-scaled Clothing Details */}
        {top.detail === 'stripe' && (
          <path
            d="M38 82h36 M38 90h36 M38 98h36"
            stroke={top.accent}
            strokeWidth="3"
          />
        )}
        {top.detail === 'hood' && (
          <g stroke={top.accent} strokeWidth="2" fill="none">
            <path d="M42 74 Q56 85 70 74" />
            <line x1="51" y1="81" x2="51" y2="93" />
            <line x1="61" y1="81" x2="61" y2="93" />
            <rect x="44" y="94" width="24" height="9" rx="2" fill={top.side} stroke="none" />
          </g>
        )}
        {top.detail === 'collar' && (
          <g>
            <polygon points="44,72 56,82 68,72" fill={top.accent} />
            <circle cx="56" cy="86" r="1.8" fill={top.accent} />
            <circle cx="56" cy="92" r="1.8" fill={top.accent} />
          </g>
        )}
        {top.detail === 'knit' && (
          <path
            d="M39 82 l6 4 6-4 6 4 6-4 6 4 5-4 M39 94 l6 4 6-4 6 4 6-4 6 4 5-4"
            stroke={top.accent}
            strokeWidth="2"
            fill="none"
          />
        )}
        {top.detail === 'zip' && (
          <g>
            <line x1="56" y1="73" x2="56" y2="106" stroke={top.accent} strokeWidth="2.4" />
            <rect x="41" y="83" width="10" height="6" rx="1.5" fill={top.accent} opacity=".6" />
            <rect x="61" y="83" width="10" height="6" rx="1.5" fill={top.accent} opacity=".6" />
          </g>
        )}
        {(top.detail === 'buttons' || top.detail === 'cardigan') && (
          <g>
            <line x1="56" y1="73" x2="56" y2="106" stroke={top.accent} strokeWidth="2" />
            {[80, 88, 96].map((y) => (
              <circle key={y} cx="56" cy={y} r="2.2" fill={top.accent} />
            ))}
            <rect x="37" y="72" width="38" height="3.5" fill={top.accent} opacity=".8" />
          </g>
        )}
        {top.detail === 'badge' && (
          <g>
            {/* Legendary Arcane Pauldrons & Crystal Crest */}
            <rect x="35" y="71" width="11" height="7" rx="2" fill={top.accent} />
            <rect x="66" y="71" width="11" height="7" rx="2" fill={top.accent} />
            <polygon points="56,79 62,87 56,95 50,87" fill={top.accent} />
            <polygon points="56,82 59,87 56,92 53,87" fill="#c084fc" />
          </g>
        )}
        {top.detail === 'lapel' && (
          <g>
            {/* Mythic Sovereign Royal Armor Trim & Cape Clasp */}
            <polygon points="41,72 56,92 71,72" fill="#450a0a" />
            <path d="M41 72 L56 92 L71 72" fill="none" stroke={top.accent} strokeWidth="2.6" />
            <rect x="37" y="102" width="38" height="4" fill={top.accent} />
            <circle cx="43" cy="75" r="3" fill={top.accent} />
            <circle cx="69" cy="75" r="3" fill={top.accent} />
          </g>
        )}
        {/* Necklace Layer */}
        {necklace && (
          <g>
            <path d="M44 72 Q56 85 68 72" fill="none" stroke={necklace.color} strokeWidth="2.2" />
            <polygon points="56,79 60,84 56,89 52,84" fill={necklace.accent} stroke={necklace.color} strokeWidth="1" />
          </g>
        )}
      </g>

      {/* 3D Voxel Right Arm + Held Item */}
      <g className="character-arms">
        <rect x="76" y="74" width="13" height="27" rx="2" fill={top.color} />
        <polygon points="89,74 93,72 93,99 89,101" fill={top.side} />
        <rect x="76" y="99" width="13" height="10" rx="2" fill={skin.main} />
        <polygon points="89,99 93,97 93,107 89,109" fill={skin.side} />
        <rect x="76" y="96" width="13" height="3.5" fill={top.accent} opacity=".85" />

        {/* 3D Voxel Held Items */}
        {held?.shape === 'coffee' && (
          <g transform="translate(86 96)">
            <rect x="0" y="4" width="12" height="13" rx="2" fill="#ffffff" stroke="#92400e" strokeWidth="1.5" />
            <rect x="1" y="8" width="10" height="5" fill="#92400e" />
            <rect x="-1" y="2" width="14" height="3" rx="1" fill="#78350f" />
          </g>
        )}
        {held?.shape === 'book' && (
          <g transform="translate(86 94)">
            <rect x="0" y="0" width="14" height="18" rx="2" fill="#16a34a" />
            <rect x="2" y="2" width="10" height="14" fill="#dcfce7" />
            <line x1="4" y1="6" x2="10" y2="6" stroke="#15803d" strokeWidth="1.5" />
            <line x1="4" y1="10" x2="10" y2="10" stroke="#15803d" strokeWidth="1.5" />
          </g>
        )}
        {held?.shape === 'tablet' && (
          <g transform="translate(85 93)">
            <rect x="0" y="0" width="16" height="20" rx="2.5" fill="#1e293b" />
            <rect x="2" y="2" width="12" height="15" rx="1" fill="#38bdf8" />
            <line x1="4" y1="6" x2="12" y2="6" stroke="#e0f2fe" strokeWidth="1.5" />
            <line x1="4" y1="10" x2="10" y2="10" stroke="#e0f2fe" strokeWidth="1.5" />
          </g>
        )}
        {held?.shape === 'trophy' && (
          <g transform="translate(84 91)">
            <path d="M3 2h12v9q0 6-6 6t-6-6z" fill="#facc15" stroke="#b45309" strokeWidth="1.4" />
            <rect x="7" y="17" width="4" height="4" fill="#ca8a04" />
            <rect x="4" y="21" width="10" height="3" rx="1" fill="#92400e" />
          </g>
        )}
        {held?.shape === 'wand' && (
          <g transform="translate(84 72)">
            <rect x="6" y="10" width="4" height="30" rx="1.5" fill="#581c87" />
            <polygon points="8,0 11,6 17,8 11,11 8,17 5,11 -1,8 5,6" fill="#e879f9" stroke="#f5d0fe" strokeWidth="1" />
          </g>
        )}
        {held?.shape === 'sword' && (
          <g transform="translate(85 60)">
            <polygon points="7,0 12,8 10,36 4,36 2,8" fill="#ef4444" stroke="#fde047" strokeWidth="1.4" />
            <line x1="7" y1="6" x2="7" y2="33" stroke="#fef08a" strokeWidth="2" />
            <rect x="0" y="35" width="14" height="4" rx="1" fill="#f59e0b" />
            <rect x="5" y="39" width="4" height="9" rx="1" fill="#450a0a" />
          </g>
        )}
        {held?.shape === 'phone' && (
          <g transform="translate(86 94)">
            <rect x="0" y="0" width="11" height="17" rx="2" fill={held.color} stroke={held.accent ?? '#38bdf8'} strokeWidth="1.2" />
            <rect x="2" y="2" width="7" height="12" rx="1" fill={held.accent ?? '#38bdf8'} />
          </g>
        )}
        {held?.shape === 'icedDrink' && (
          <g transform="translate(86 92)">
            <line x1="8" y1="0" x2="6" y2="6" stroke={held.accent ?? '#fde68a'} strokeWidth="1.8" />
            <polygon points="1,6 12,6 10,19 3,19" fill={held.color} stroke={held.accent ?? '#fde68a'} strokeWidth="1.2" />
          </g>
        )}
        {held?.shape === 'skateboard' && (
          <g transform="translate(84 88)">
            <rect x="2" y="0" width="9" height="28" rx="4.5" fill={held.color} stroke={held.accent ?? '#38bdf8'} strokeWidth="1.5" />
          </g>
        )}
        {(held?.shape === 'briefcase' || held?.shape === 'bag') && (
          <g transform="translate(84 98)">
            <path d="M5 4 V1 Q9 -1 13 1 V4" fill="none" stroke={held.accent ?? '#fbbf24'} strokeWidth="1.5" />
            <rect x="1" y="4" width="16" height="13" rx="2" fill={held.color} stroke={held.accent ?? '#fbbf24'} strokeWidth="1.2" />
          </g>
        )}
        {held?.shape === 'mirror' && (
          <g transform="translate(84 84)">
            <ellipse cx="8" cy="9" rx="7" ry="9" fill={held.accent ?? '#f5d0fe'} stroke={held.color} strokeWidth="2" />
            <rect x="6" y="18" width="4" height="8" rx="1.5" fill={held.color} />
          </g>
        )}
        {held?.shape === 'orb' && (
          <g transform="translate(83 88)">
            <circle cx="9" cy="9" r="8" fill={held.color} stroke={held.accent ?? '#fde047'} strokeWidth="1.8" />
            <circle cx="9" cy="9" r="4" fill={held.accent ?? '#fde047'} opacity=".8" />
          </g>
        )}
      </g>

      {/* Neck (short & proportional) */}
      <rect x="46" y="66" width="20" height="7" rx="2" fill={skin.side} />
      <rect x="47" y="66" width="16" height="6" rx="2" fill={skin.main} />

      {/* 3D Voxel Head Cube */}
      <g>
        {/* Left Ear */}
        <rect x="28" y="42" width="6" height="11" rx="2.5" fill={skin.side} />
        <rect x="29" y="43" width="4" height="9" rx="2" fill={skin.main} />
        {/* Front Face */}
        <rect x="33" y="24" width="46" height="44" rx="5" fill={skin.main} />
        {/* Right 3D Depth Face */}
        <polygon points="79,24 86,20 86,64 79,68" fill={skin.side} />
        {/* Top Face */}
        <polygon points="33,24 40,20 86,20 79,24" fill={skin.light} />
        {/* Right Ear (in front of depth face so both ears are clearly visible) */}
        <rect x="81" y="41" width="6" height="11" rx="2.5" fill={skin.side} />
        <rect x="82" y="42" width="4" height="9" rx="2" fill={skin.main} />
        {/* Earrings on Left & Right Ears */}
        {earring && (
          <g>
            <circle cx="30" cy="52" r="2.6" fill={earring.color} stroke={earring.accent} strokeWidth="1" />
            <circle cx="84" cy="51" r="2.6" fill={earring.color} stroke={earring.accent} strokeWidth="1" />
          </g>
        )}

        {/* Expressive Voxel Eyes with Iris & Catchlight */}
        <g>
          {/* Left eye */}
          <rect x="41" y="43" width="9" height="9" rx="2" fill="#ffffff" />
          <rect x="43" y="44" width="6" height="7" rx="1.5" fill="#2b2d42" />
          <rect x="44" y="45" width="2.2" height="2.2" rx="1" fill="#ffffff" />
          {/* Right eye */}
          <rect x="62" y="43" width="9" height="9" rx="2" fill="#ffffff" />
          <rect x="63" y="44" width="6" height="7" rx="1.5" fill="#2b2d42" />
          <rect x="64" y="45" width="2.2" height="2.2" rx="1" fill="#ffffff" />
          {/* Eyebrows / Eyelashes */}
          <rect x="40" y="39.5" width="10" height="2" rx="1" fill={hair.main} />
          <rect x="62" y="39.5" width="10" height="2" rx="1" fill={hair.main} />
          {gender === 'female' && (
            <>
              <line x1="40" y1="43" x2="38" y2="41" stroke="#2b2d42" strokeWidth="1.6" />
              <line x1="72" y1="43" x2="74" y2="41" stroke="#2b2d42" strokeWidth="1.6" />
            </>
          )}
        </g>

        {/* Blush & Smile */}
        <rect x="37" y="53" width="7" height="3.5" rx="1.5" fill="#f08c84" opacity=".55" />
        <rect x="68" y="53" width="7" height="3.5" rx="1.5" fill="#f08c84" opacity=".55" />
        <path
          d="M50 58 Q56 63 62 58"
          fill="none"
          stroke="#8d554c"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>

      {/* 3D Voxel Hair Front / Top / Side */}
      <g>
        {/* Base Hair Cap */}
        <rect x="31" y="20" width="50" height="14" rx="3" fill={hair.main} />
        <polygon points="81,20 89,15 89,33 81,38" fill={hair.side} />
        <polygon points="31,20 39,15 89,15 81,20" fill={hair.light} />

        {/* Hair Style Bangs & Volume */}
        {hairStyle === 'spiky' && (
          <polygon
            points="32,20 38,9 46,19 54,7 63,19 72,10 80,20"
            fill={hair.main}
          />
        )}
        {hairStyle === 'sidePart' && (
          <polygon points="31,32 58,32 66,24 31,24" fill={hair.main} />
        )}
        {hairStyle === 'curly' && (
          <g fill={hair.main}>
            <circle cx="37" cy="22" r="7" />
            <circle cx="49" cy="19" r="8" />
            <circle cx="63" cy="19" r="8" />
            <circle cx="75" cy="22" r="7" />
          </g>
        )}
        {(hairStyle === 'short' ||
          hairStyle === 'bob' ||
          hairStyle === 'long' ||
          hairStyle === 'twinTails' ||
          hairStyle === 'ponytail') && (
          <path
            d="M32 32 h12 v5 h6 v-5 h12 v4 h8 v-4 h10 v-6 H32z"
            fill={hair.main}
          />
        )}
      </g>

      {/* 3D Voxel Glasses */}
      {glasses && (
        <g>
          {glasses.shape === 'visor' ? (
            <g>
              <rect
                x="35"
                y="41"
                width="42"
                height="13"
                rx="3"
                fill={glasses.color}
                fillOpacity=".75"
                stroke={glasses.accent}
                strokeWidth="2"
              />
              <line x1="39" y1="45" x2="55" y2="45" stroke="#ffffff" strokeWidth="2" opacity=".7" />
            </g>
          ) : glasses.shape === 'sun' ? (
            <g stroke={glasses.accent} strokeWidth="1.8" fill={glasses.color}>
              <rect x="37" y="42" width="16" height="11" rx="2.5" />
              <rect x="59" y="42" width="16" height="11" rx="2.5" />
              <line x1="53" y1="46" x2="59" y2="46" strokeWidth="2.4" />
            </g>
          ) : (
            <g stroke={glasses.color} strokeWidth="2.4" fill="rgba(255,255,255,0.2)">
              <circle cx="45" cy="47" r="7.5" />
              <circle cx="67" cy="47" r="7.5" />
              <line x1="52.5" y1="47" x2="59.5" y2="47" />
            </g>
          )}
        </g>
      )}

      {/* 3D Voxel Hats */}
      {hat?.shape === 'cap' && (
        <g>
          <rect x="31" y="13" width="50" height="15" rx="3" fill={hat.color} />
          <polygon points="81,13 89,9 89,24 81,28" fill={hat.side} />
          <polygon points="31,24 89,24 96,29 36,29" fill={hat.side} />
          <rect x="49" y="16" width="12" height="5" rx="1.5" fill={hat.accent} />
        </g>
      )}
      {hat?.shape === 'beanie' && (
        <g>
          <rect x="31" y="11" width="50" height="17" rx="6" fill={hat.color} />
          <rect x="29" y="23" width="54" height="7" rx="2" fill={hat.side} />
          <circle cx="56" cy="9" r="5" fill={hat.accent} />
        </g>
      )}
      {hat?.shape === 'crown' && (
        <g>
          {/* Epic Royal Gold Crown with 3 Jewels */}
          <polygon
            points="33,24 30,6 45,15 56,2 67,15 82,6 79,24"
            fill={hat.color}
            stroke={hat.side}
            strokeWidth="2"
          />
          <rect x="33" y="21" width="46" height="6" rx="2" fill={hat.side} />
          <circle cx="56" cy="14" r="3.4" fill={hat.accent} />
          <circle cx="42" cy="19" r="2.2" fill="#38bdf8" />
          <circle cx="70" cy="19" r="2.2" fill="#22c55e" />
        </g>
      )}
      {hat?.shape === 'helm' && (
        <g>
          {/* Mythic Crimson Crown-Helm */}
          <rect x="30" y="10" width="52" height="18" rx="4" fill={hat.color} />
          <polygon points="82,10 90,6 90,24 82,28" fill={hat.side} />
          <polygon points="30,14 21,3 35,10" fill={hat.accent} />
          <polygon points="82,14 91,3 77,10" fill={hat.accent} />
          <rect x="30" y="24" width="52" height="4" fill={hat.accent} />
        </g>
      )}
      {hat?.shape === 'bucket' && (
        <g>
          <polygon points="33,12 79,12 83,26 29,26" fill={hat.color} />
          <polygon points="23,29 89,29 84,23 28,23" fill={hat.side} />
          <rect x="31" y="21" width="50" height="3.5" fill={hat.accent} />
        </g>
      )}
      {hat?.shape === 'beret' && (
        <g>
          <ellipse cx="58" cy="18" rx="27" ry="10" fill={hat.color} />
          <rect x="34" y="23" width="46" height="4.5" rx="2" fill={hat.side} />
          <circle cx="72" cy="17" r="2.2" fill={hat.accent} />
        </g>
      )}
      {hat?.shape === 'visor' && (
        <g>
          <rect x="30" y="15" width="52" height="13" rx="4" fill={hat.color} stroke={hat.accent} strokeWidth="1.8" />
          <rect x="35" y="19" width="42" height="5" rx="2" fill={hat.accent} opacity=".9" />
        </g>
      )}
      {hat?.shape === 'tiara' && (
        <g>
          <path d="M33 24 Q56 4 79 24" fill="none" stroke={hat.color} strokeWidth="3" />
          <polygon points="56,6 61,15 56,20 51,15" fill={hat.accent} stroke={hat.side} strokeWidth="1" />
          <rect x="33" y="22" width="46" height="4.5" rx="2" fill={hat.side} />
        </g>
      )}
    </svg>
  )
}
