import { lazy, Suspense, useCallback, useState } from 'react'
import { Coins, Crown, Eye, RotateCcw, Shirt, ShoppingBag, Sparkles } from 'lucide-react'
import Character from './Character'
import {
  faceStyles,
  hairColors,
  hairStyles,
  rarityMeta,
  rarityOrder,
  skinTones,
  wardrobeCatalog,
  type Outfit,
  type Rarity,
  type WardrobeCategory,
  type WardrobeItem,
} from './characterStyle'
import { useLocale } from './locale'
import { useLocalWorkspace } from './localWorkspace'
import Modal from './Modal'

const Character3D = lazy(() => import('./Character3D'))
const ItemArtwork = lazy(() => import('./ItemArtwork'))
const GoldStoreModal = lazy(() => import('./GoldStoreModal'))

const categories: readonly { id: WardrobeCategory; th: string; en: string }[] = [
  { id: 'hat', th: 'หมวก', en: 'Hats' },
  { id: 'top', th: 'เสื้อ', en: 'Tops' },
  { id: 'bottom', th: 'กางเกง', en: 'Bottoms' },
  { id: 'shoes', th: 'รองเท้า', en: 'Shoes' },
  { id: 'held', th: 'ของถือ', en: 'Held' },
  { id: 'necklace', th: 'สร้อย', en: 'Necklaces' },
  { id: 'earring', th: 'ต่างหู', en: 'Earrings' },
  { id: 'wrist', th: 'ข้อมือ', en: 'Wrist' },
  { id: 'wings', th: 'ปีก', en: 'Wings' },
  { id: 'glasses', th: 'แว่น', en: 'Glasses' },
]

function BrownWardrobeIcon({ size = 22 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-hidden="true"
      className="wardrobe-wood-svg"
    >
      <rect x="4" y="3" width="24" height="25" rx="3" fill="#8b5a2b" stroke="#5c3a1a" strokeWidth="1.6" />
      <rect x="6" y="5" width="9.5" height="21" rx="1.2" fill="#a86f3c" />
      <rect x="16.5" y="5" width="9.5" height="21" rx="1.2" fill="#9c6432" />
      <line x1="16" y1="4" x2="16" y2="27" stroke="#5c3a1a" strokeWidth="1.4" />
      <circle cx="13.5" cy="15.5" r="1.4" fill="#facc15" />
      <circle cx="18.5" cy="15.5" r="1.4" fill="#facc15" />
      <rect x="6" y="28" width="4" height="2.2" rx="1" fill="#5c3a1a" />
      <rect x="22" y="28" width="4" height="2.2" rx="1" fill="#5c3a1a" />
    </svg>
  )
}

export default function DressUp({
  iconOnly = false,
}: {
  iconOnly?: boolean
}) {
  const { locale, t } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const { data, setOutfit, setGender, buyWardrobeItem } = useLocalWorkspace()
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<'wardrobe' | 'shop' | 'appearance'>(
    'wardrobe',
  )
  const [category, setCategory] = useState<WardrobeCategory>('top')
  const [genderFilter, setGenderFilter] = useState<'male' | 'female' | 'all'>(
    data.gender,
  )
  const [rarityFilter, setRarityFilter] = useState<Rarity | 'all'>('all')
  const [raritySort, setRaritySort] = useState<'asc' | 'desc'>('asc')
  const [tryOn, setTryOn] = useState<Outfit | null>(null)
  const [comparingCurrent, setComparingCurrent] = useState(false)
  const [notice, setNotice] = useState('')
  const [goldStoreOpen, setGoldStoreOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const label = (name: readonly [string, string]) =>
    name[locale === 'th' ? 1 : 0]
  const isGold = data.plan === 'gold'

  const displayedOutfit =
    comparingCurrent || !tryOn
      ? data.outfit
      : {
          ...tryOn,
          face: data.outfit.face,
          skin: data.outfit.skin,
          hairStyle: data.outfit.hairStyle,
          hairColor: data.outfit.hairColor,
        }

  const hasAccess = (item: WardrobeItem) =>
    item.goldOnly ? isGold : data.ownedItems.includes(item.key)

  const isEquipped = (item: WardrobeItem) =>
    data.outfit[item.category] === item.index

  const toggleEquip = (item: WardrobeItem) => {
    if (!hasAccess(item)) return
    const next = { ...data.outfit }
    if (item.category === 'top' || item.category === 'bottom') {
      next[item.category] = item.index
    } else {
      next[item.category] =
        data.outfit[item.category] === item.index ? -1 : item.index
    }
    setTryOn(null)
    setComparingCurrent(false)
    setOutfit(next)
  }

  const handleTryOn = (item: WardrobeItem) => {
    setComparingCurrent(false)
    setTryOn({
      ...(tryOn ?? data.outfit),
      [item.category]: item.index,
    })
  }

  const categoryGenderItems = wardrobeCatalog.filter((item) => {
    if (item.category !== category) return false
    if (mode !== 'shop' && !hasAccess(item)) return false
    if (genderFilter !== 'all' && item.gender && item.gender !== genderFilter) {
      return false
    }
    return true
  })

  const visibleItems = categoryGenderItems
    .filter((item) => rarityFilter === 'all' || item.rarity === rarityFilter)
    .sort((a, b) => {
      const ra = rarityOrder.indexOf(a.rarity)
      const rb = rarityOrder.indexOf(b.rarity)
      if (ra !== rb) return raritySort === 'asc' ? ra - rb : rb - ra
      return a.price - b.price
    })

  const orderedRarities =
    raritySort === 'asc' ? [...rarityOrder] : [...rarityOrder].reverse()
  const groupedByRarity = orderedRarities
    .map((r) => ({
      rarity: r,
      items: visibleItems.filter((item) => item.rarity === r),
    }))
    .filter((group) => group.items.length > 0)

  return (
    <>
      <button
        type="button"
        className={
          iconOnly ? 'avatar-stage-btn wardrobe-wood-btn' : 'dress-up-trigger'
        }
        aria-label={l('ตู้เสื้อผ้า', 'Wardrobe')}
        title={l('ตู้เสื้อผ้า / แต่งตัว', 'Wardrobe & Appearance')}
        onClick={() => {
          setTryOn(null)
          setComparingCurrent(false)
          setGenderFilter(data.gender)
          setMode('wardrobe')
          setNotice('')
          setOpen(true)
        }}
      >
        <BrownWardrobeIcon size={iconOnly ? 24 : 18} />
        {!iconOnly && <> {l('ตู้เสื้อผ้า', 'Wardrobe')}</>}
      </button>
      {open && (
        <Modal
          wide
          title={
            mode === 'wardrobe'
              ? l('ตู้เสื้อผ้า', 'Wardrobe')
              : mode === 'shop'
                ? l('ร้านค้าเสื้อผ้า', 'Clothing shop')
                : l('ปรับแต่งรูปลักษณ์', 'Appearance')
          }
          onClose={close}
        >
          <div className="wardrobe-studio">
            {/* Left: 3D Warm Wood Office Stage with 360° Turntable */}
            <aside className="wardrobe-studio-left office-3d-stage">
              <div className="studio-stage-badge">
                {tryOn && !comparingCurrent
                  ? l('กำลังลองชุด (Preview)', 'Trying on (Preview)')
                  : l('ชุดปัจจุบันของคุณ', 'Current outfit')}
              </div>

              <Suspense
                fallback={
                  <div className="avatar-stage-fallback">
                    <Character gender={data.gender} outfit={displayedOutfit} />
                  </div>
                }
              >
                <Character3D gender={data.gender} outfit={displayedOutfit} />
              </Suspense>

              <p className="studio-drag-hint">
                {l('คลิกค้างแล้วลากเพื่อหมุนดู 360°', 'Drag to rotate 360°')}
              </p>

              <div className="studio-compare-slot">
                {tryOn ? (
                  <div className="studio-compare-bar">
                    <button
                      type="button"
                      className="studio-compare-btn"
                      aria-pressed={comparingCurrent}
                      onClick={() => setComparingCurrent(!comparingCurrent)}
                    >
                      <Eye size={14} />{' '}
                      {comparingCurrent
                        ? l('ดูชุดที่ลอง', 'Show try-on')
                        : l('เทียบชุดปัจจุบัน', 'Compare current')}
                    </button>
                    <button
                      type="button"
                      className="studio-reset-btn"
                      onClick={() => {
                        setTryOn(null)
                        setComparingCurrent(false)
                      }}
                    >
                      <RotateCcw size={14} /> {l('ล้างการลอง', 'Reset')}
                    </button>
                  </div>
                ) : (
                  <span className="studio-compare-placeholder">
                    {l(
                      'กด "ลองเทียบ" ในร้านค้าเพื่อดูบนตัวละคร 3D',
                      'Click "Try on" in the shop to preview in 3D',
                    )}
                  </span>
                )}
              </div>
            </aside>

            {/* Right: Wardrobe / Shop / Appearance */}
            <div className="wardrobe-studio-right">
              <div className="wardrobe-toolbar">
                <div className="wardrobe-mode-tabs">
                  <button
                    type="button"
                    aria-pressed={mode === 'wardrobe'}
                    onClick={() => {
                      setMode('wardrobe')
                      setRarityFilter('all')
                      setNotice('')
                    }}
                  >
                    <Shirt size={14} /> {l('ตู้เสื้อผ้า', 'Wardrobe')}
                  </button>
                  <button
                    type="button"
                    aria-pressed={mode === 'shop'}
                    onClick={() => {
                      setMode('shop')
                      setRarityFilter('all')
                      setNotice('')
                    }}
                  >
                    <ShoppingBag size={14} /> {l('ร้านค้าเสื้อผ้า', 'Shop')}
                  </button>
                  <button
                    type="button"
                    aria-pressed={mode === 'appearance'}
                    onClick={() => {
                      setMode('appearance')
                      setNotice('')
                    }}
                  >
                    <Sparkles size={14} /> {l('รูปลักษณ์', 'Appearance')}
                  </button>
                </div>
                <button
                  type="button"
                  className="coin-balance coin-balance-btn"
                  onClick={() => setGoldStoreOpen(true)}
                  title={l('คลิกเพื่อเติม Gold', 'Click to top up Gold')}
                >
                  <Coins size={15} /> {data.goldCoins.toLocaleString(locale)}{' '}
                  Gold <span className="coin-plus-badge">+</span>
                </button>
              </div>

              {mode === 'appearance' ? (
                <div className="avatar-custom-panel">
                  <div className="avatar-custom-row">
                    <span className="avatar-custom-label">
                      {l('เพศ', 'Gender')}
                    </span>
                    <div className="gender-mini-row">
                      {(['female', 'male'] as const).map((option) => (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={data.gender === option}
                          onClick={() => {
                            setGender(option)
                            setGenderFilter(option)
                          }}
                        >
                          {t(option)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="avatar-custom-row">
                    <span className="avatar-custom-label">
                      {l('หน้าตา', 'Face')}
                    </span>
                    <div className="hair-pill-row">
                      {faceStyles.map((face) => (
                        <button
                          key={face.id}
                          type="button"
                          aria-pressed={(data.outfit.face ?? 0) === face.id}
                          onClick={() =>
                            setOutfit({ ...data.outfit, face: face.id })
                          }
                        >
                          {face.name[locale === 'th' ? 1 : 0]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="avatar-custom-row">
                    <span className="avatar-custom-label">
                      {l('สีผิว', 'Skin')}
                    </span>
                    <div className="swatch-row">
                      {skinTones.map((tone) => (
                        <button
                          key={tone.id}
                          type="button"
                          className="color-dot-btn"
                          style={{ background: tone.main }}
                          aria-label={tone.name[locale === 'th' ? 1 : 0]}
                          title={tone.name[locale === 'th' ? 1 : 0]}
                          aria-pressed={(data.outfit.skin ?? 1) === tone.id}
                          onClick={() =>
                            setOutfit({ ...data.outfit, skin: tone.id })
                          }
                        />
                      ))}
                    </div>
                  </div>

                  <div className="avatar-custom-row">
                    <span className="avatar-custom-label">
                      {l('ทรงผม', 'Hair')}
                    </span>
                    <div className="hair-pill-row">
                      {hairStyles.map((style) => (
                        <button
                          key={style.id}
                          type="button"
                          aria-pressed={
                            (data.outfit.hairStyle ?? 0) === style.id
                          }
                          onClick={() =>
                            setOutfit({ ...data.outfit, hairStyle: style.id })
                          }
                        >
                          {style.name[locale === 'th' ? 1 : 0]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="avatar-custom-row">
                    <span className="avatar-custom-label">
                      {l('สีผม', 'Hair Color')}
                    </span>
                    <div className="swatch-row">
                      {hairColors.map((color) => (
                        <button
                          key={color.id}
                          type="button"
                          className="color-dot-btn"
                          style={{ background: color.main }}
                          aria-label={color.name[locale === 'th' ? 1 : 0]}
                          title={color.name[locale === 'th' ? 1 : 0]}
                          aria-pressed={
                            (data.outfit.hairColor ?? 0) === color.id
                          }
                          onClick={() =>
                            setOutfit({ ...data.outfit, hairColor: color.id })
                          }
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="wardrobe-filter-bar">
                    <div className="wardrobe-cats">
                      {categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          aria-pressed={category === cat.id}
                          onClick={() => {
                            setCategory(cat.id)
                            setRarityFilter('all')
                          }}
                        >
                          {l(cat.th, cat.en)}
                        </button>
                      ))}
                    </div>
                    <div className="wardrobe-subfilters">
                      <div
                        className="wardrobe-gender-switch"
                        role="group"
                        aria-label={l('กรองตามเพศ', 'Filter by gender')}
                      >
                        {(
                          [
                            ['male', l('ผู้ชาย', 'Male')],
                            ['female', l('ผู้หญิง', 'Female')],
                            ['all', l('ทั้งหมด', 'All')],
                          ] as const
                        ).map(([g, text]) => (
                          <button
                            key={g}
                            type="button"
                            aria-pressed={genderFilter === g}
                            onClick={() => setGenderFilter(g)}
                          >
                            {text}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="wardrobe-sort-btn"
                        onClick={() =>
                          setRaritySort((s) => (s === 'asc' ? 'desc' : 'asc'))
                        }
                      >
                        {raritySort === 'asc'
                          ? l('เรียง: Common → Mythic', 'Sort: Common → Mythic')
                          : l('เรียง: Mythic → Common', 'Sort: Mythic → Common')}
                      </button>
                    </div>
                    <div
                      className="wardrobe-rarity-tabs"
                      role="group"
                      aria-label={l('กรองตามความแรร์', 'Filter by rarity')}
                    >
                      <button
                        type="button"
                        aria-pressed={rarityFilter === 'all'}
                        onClick={() => setRarityFilter('all')}
                      >
                        {l('ทุกระดับ', 'All')} ({categoryGenderItems.length})
                      </button>
                      {rarityOrder.map((r) => {
                        const count = categoryGenderItems.filter(
                          (i) => i.rarity === r,
                        ).length
                        if (count === 0) return null
                        const meta = rarityMeta[r]
                        return (
                          <button
                            key={r}
                            type="button"
                            className={`rarity-pill-${r}`}
                            aria-pressed={rarityFilter === r}
                            onClick={() => setRarityFilter(r)}
                          >
                            <span
                              className="rarity-dot"
                              style={{ background: meta.color }}
                              aria-hidden="true"
                            />
                            {meta.name[0]} ({count})
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="wardrobe-notice-slot" role="status">
                    {notice}
                  </div>

                  {visibleItems.length === 0 ? (
                    <div className="wardrobe-empty">
                      <p>
                        {l(
                          'ตู้เสื้อผ้าหมวดนี้ยังว่างเปล่า กดปุ่มร้านค้าเพื่อเลือกซื้อเสื้อผ้าได้เลย!',
                          'This wardrobe category is empty. Visit the shop to buy outfits!',
                        )}
                      </p>
                      <button
                        type="button"
                        className="primary-action"
                        onClick={() => setMode('shop')}
                      >
                        <ShoppingBag size={15} />{' '}
                        {l('ไปร้านค้าเสื้อผ้า', 'Open shop')}
                      </button>
                    </div>
                  ) : (
                    <div className="wardrobe-rarity-sections">
                      {groupedByRarity.map((group) => {
                        const groupMeta = rarityMeta[group.rarity]
                        return (
                          <section
                            key={group.rarity}
                            className={`wardrobe-rarity-group group-${group.rarity}`}
                          >
                            <header className="wardrobe-rarity-heading">
                              <span
                                className="rarity-dot"
                                style={{ background: groupMeta.color }}
                                aria-hidden="true"
                              />
                              <strong style={{ color: groupMeta.color }}>
                                {groupMeta.name[0]}
                              </strong>
                              <small>{group.items.length}</small>
                            </header>
                            <div className="wardrobe-grid">
                              {group.items.map((item) => {
                                const owned = hasAccess(item)
                                const equipped = isEquipped(item)
                                const meta = rarityMeta[item.rarity]
                                return (
                                  <article
                                    key={item.key}
                                    className={`wardrobe-card rarity-${item.rarity} ${equipped ? 'is-equipped' : ''}`}
                                  >
                                    {item.goldOnly && (
                                      <span className="gold-item-ribbon">
                                        <Crown size={10} aria-hidden="true" /> GOLD
                                      </span>
                                    )}
                                    <div className="wardrobe-item-art">
                                      <Suspense fallback={null}>
                                        <ItemArtwork item={item} />
                                      </Suspense>
                                    </div>
                                    <strong>{label(item.name)}</strong>
                                    <span className="wardrobe-rarity-label">
                                      {meta.name[0]}
                                    </span>
                                    <div className="wardrobe-card-actions">
                                      {mode === 'shop' ? (
                                        <>
                                          <button
                                            type="button"
                                            className="wardrobe-try-btn"
                                            onClick={() => handleTryOn(item)}
                                          >
                                            <Eye size={12} /> {l('ลองเทียบ', 'Try on')}
                                          </button>
                                          {item.goldOnly ? (
                                            <button type="button" disabled>
                                              {isGold
                                                ? l('มีในตู้แล้ว', 'In wardrobe')
                                                : l('เฉพาะ Gold', 'Gold only')}
                                            </button>
                                          ) : owned ? (
                                            <button
                                              type="button"
                                              onClick={() => toggleEquip(item)}
                                            >
                                              {equipped
                                                ? l('กำลังใส่', 'Equipped')
                                                : l('สวมใส่', 'Equip')}
                                            </button>
                                          ) : (
                                            <button
                                              type="button"
                                              disabled={data.goldCoins < item.price}
                                              onClick={() => {
                                                if (
                                                  buyWardrobeItem(
                                                    item.key,
                                                    item.price,
                                                  )
                                                ) {
                                                  setNotice(
                                                    l(
                                                      `ซื้อ ${label(item.name)} แล้ว!`,
                                                      `Purchased ${label(item.name)}!`,
                                                    ),
                                                  )
                                                }
                                              }}
                                            >
                                              🪙 {item.price.toLocaleString(locale)}
                                            </button>
                                          )}
                                        </>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => toggleEquip(item)}
                                        >
                                          {equipped
                                            ? item.category === 'top' ||
                                              item.category === 'bottom'
                                              ? l('กำลังใส่', 'Equipped')
                                              : l('ถอด', 'Unequip')
                                            : l('สวมใส่', 'Equip')}
                                        </button>
                                      )}
                                    </div>
                                  </article>
                                )
                              })}
                            </div>
                          </section>
                        )
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </Modal>
      )}
      {goldStoreOpen && (
        <Suspense fallback={null}>
          <GoldStoreModal onClose={() => setGoldStoreOpen(false)} />
        </Suspense>
      )}
    </>
  )
}
