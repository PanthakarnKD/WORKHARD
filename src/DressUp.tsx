import { lazy, Suspense, useCallback, useMemo, useState } from 'react'
import {
  Briefcase,
  Crown,
  Eye,
  Feather,
  Footprints,
  Gem,
  Glasses,
  RotateCcw,
  Shirt,
  ShoppingBag,
  Smile,
  Sparkles,
  Watch,
} from 'lucide-react'
import GoldCoinIcon from './components/GoldCoinIcon'
import { useSlidingToggle } from './lib/useSlidingToggle'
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
import { useAuth } from './authContext'
import { useLocale } from './locale'
import { isLimitedWardrobeItem } from './avatar3d/catalogMeta'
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

function CategoryIcon({ id }: { id: WardrobeCategory }) {
  switch (id) {
    case 'hat':
      return <Crown size={18} aria-hidden="true" />
    case 'top':
      return <Shirt size={18} aria-hidden="true" />
    case 'bottom':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 3h12l1 18h-5l-2-10-2 10H5L6 3z" />
        </svg>
      )
    case 'shoes':
      return <Footprints size={18} aria-hidden="true" />
    case 'held':
      return <Briefcase size={18} aria-hidden="true" />
    case 'necklace':
      return <Gem size={18} aria-hidden="true" />
    case 'earring':
      return <Sparkles size={18} aria-hidden="true" />
    case 'wrist':
      return <Watch size={18} aria-hidden="true" />
    case 'wings':
      return <Feather size={18} aria-hidden="true" />
    case 'glasses':
      return <Glasses size={18} aria-hidden="true" />
  }
}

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
  const { user } = useAuth()
  const { data, setOutfit, setGender, buyWardrobeItem, pendingPurchaseKeys } =
    useLocalWorkspace()
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<'wardrobe' | 'shop' | 'appearance'>(
    'wardrobe',
  )
  const [lastCatalogMode, setLastCatalogMode] = useState<'wardrobe' | 'shop'>(
    'wardrobe',
  )
  const [category, setCategory] = useState<WardrobeCategory>('top')
  const [rarityFilter, setRarityFilter] = useState<Rarity | 'all'>('all')
  const [tryOn, setTryOn] = useState<Outfit | null>(null)
  const [notice, setNotice] = useState('')
  const modeToggleRef = useSlidingToggle(mode)
  const [goldStoreOpen, setGoldStoreOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const label = (name: readonly [string, string]) =>
    name[locale === 'th' ? 1 : 0]
  const isGold = data.plan === 'gold'
  const userName =
    data.nickname?.trim() ||
    user?.displayName?.trim() ||
    user?.email?.split('@')[0] ||
    'User'

  const displayedOutfit = useMemo(
    () =>
      !tryOn
        ? data.outfit
        : {
            ...tryOn,
            face: data.outfit.face,
            skin: data.outfit.skin,
            hairStyle: data.outfit.hairStyle,
            hairColor: data.outfit.hairColor,
          },
    [tryOn, data.outfit],
  )

  const hasAccess = (item: WardrobeItem) =>
    item.goldOnly ? isGold : data.ownedItems.includes(item.key)

  const isEquipped = (item: WardrobeItem) =>
    data.outfit[item.category] === item.index

  const isTryingItem = (item: WardrobeItem) =>
    Boolean(tryOn && tryOn[item.category] === item.index)

  // Preserve other tried-on categories when equipping/unequipping an item!
  const toggleEquip = (item: WardrobeItem) => {
    if (!hasAccess(item)) return
    const next = { ...data.outfit }
    if (item.category === 'top' || item.category === 'bottom') {
      next[item.category] = item.index
    } else {
      next[item.category] =
        data.outfit[item.category] === item.index ? -1 : item.index
    }
    setOutfit(next)
    setTryOn((prev) =>
      prev ? { ...prev, [item.category]: next[item.category] } : null,
    )
  }

  const handleTryOn = (item: WardrobeItem) => {
    setTryOn((prev) => {
      const base = prev ?? data.outfit
      if (prev && prev[item.category] === item.index) {
        return {
          ...prev,
          [item.category]: data.outfit[item.category],
        }
      }
      return {
        ...base,
        [item.category]: item.index,
      }
    })
  }

  // Automatically filter strictly by the avatar's current gender
  const categoryGenderItems = wardrobeCatalog.filter((item) => {
    if (item.category !== category) return false
    if (mode !== 'shop' && !hasAccess(item)) return false
    if (item.gender && item.gender !== data.gender) {
      return false
    }
    return true
  })

  const visibleItems = categoryGenderItems
    .filter((item) => rarityFilter === 'all' || item.rarity === rarityFilter)
    .sort((a, b) => {
      const ra = rarityOrder.indexOf(a.rarity)
      const rb = rarityOrder.indexOf(b.rarity)
      if (ra !== rb) return ra - rb
      return a.price - b.price
    })

  const groupedByRarity = rarityOrder
    .map((r) => ({
      rarity: r,
      items: visibleItems.filter((item) => item.rarity === r),
    }))
    .filter((group) => group.items.length > 0)

  const activeCatIndex = Math.max(
    0,
    categories.findIndex((c) => c.id === category),
  )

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
          setMode('wardrobe')
          setLastCatalogMode('wardrobe')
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
          title={l('โหมดแต่งตัว', 'Dress-Up Mode')}
          onClose={close}
        >
          <div className="wardrobe-studio">
            {/* Left: Full-bleed 3D Avatar Stage with User Name & Top-Right Edit Face Button */}
            <aside className="wardrobe-studio-left office-3d-stage is-full-stage">
              <div className="studio-stage-topbar">
                <div className="studio-stage-badge" title={userName}>
                  {userName}
                </div>
                <button
                  type="button"
                  className={`studio-edit-face-btn ${mode === 'appearance' ? 'is-active' : ''}`}
                  aria-pressed={mode === 'appearance'}
                  onClick={() => {
                    if (mode === 'appearance') {
                      setMode(lastCatalogMode)
                    } else {
                      setLastCatalogMode(mode)
                      setMode('appearance')
                    }
                    setNotice('')
                  }}
                >
                  <Smile size={15} aria-hidden="true" />
                  <span>{l('แก้ไข', 'Edit')}</span>
                </button>
              </div>

              <div className="studio-stage-canvas">
                <Suspense
                  fallback={
                    <div className="avatar-stage-fallback">
                      <Character gender={data.gender} outfit={displayedOutfit} />
                    </div>
                  }
                >
                  <Character3D
                    gender={data.gender}
                    outfit={displayedOutfit}
                    fullStage
                    hideControls
                  />
                </Suspense>
              </div>

              {tryOn && (
                <button
                  type="button"
                  className="studio-reset-floating"
                  onClick={() => setTryOn(null)}
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>{l('ล้างการลอง', 'Reset preview')}</span>
                </button>
              )}
            </aside>

            {/* Right: Wardrobe / Shop / Appearance */}
            <div className="wardrobe-studio-right">
              <div className="wardrobe-toolbar">
                <div
                  ref={modeToggleRef}
                  className="wardrobe-mode-tabs sliding-toggle is-tabs"
                >
                  <button
                    type="button"
                    aria-pressed={mode === 'wardrobe'}
                    onClick={() => {
                      setMode('wardrobe')
                      setLastCatalogMode('wardrobe')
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
                      setLastCatalogMode('shop')
                      setRarityFilter('all')
                      setNotice('')
                    }}
                  >
                    <ShoppingBag size={14} /> {l('ร้านค้าเสื้อผ้า', 'Shop')}
                  </button>
                </div>
                <button
                  type="button"
                  className="coin-balance coin-balance-btn"
                  onClick={() => setGoldStoreOpen(true)}
                  title={l('คลิกเพื่อเติม Gold', 'Click to top up Gold')}
                >
                  <GoldCoinIcon size={16} /> {data.goldCoins.toLocaleString(locale)}{' '}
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
                          onClick={() => setGender(option)}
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
                <div className="wardrobe-catalog-split">
                  {/* Vertical Sliding Category Icon Toggle Rail */}
                  <nav
                    className="wardrobe-cat-rail"
                    aria-label={l('หมวดหมู่เสื้อผ้า', 'Clothing categories')}
                  >
                    <div
                      className="wardrobe-cat-rail-track"
                      style={
                        {
                          '--active-idx': activeCatIndex,
                        } as React.CSSProperties
                      }
                    >
                      <span
                        className="wardrobe-cat-rail-thumb"
                        aria-hidden="true"
                      />
                      {categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          className={`wardrobe-cat-icon-btn ${category === cat.id ? 'is-active' : ''}`}
                          aria-pressed={category === cat.id}
                          aria-label={l(cat.th, cat.en)}
                          title={l(cat.th, cat.en)}
                          onClick={() => {
                            setCategory(cat.id)
                            setRarityFilter('all')
                          }}
                        >
                          <CategoryIcon id={cat.id} />
                        </button>
                      ))}
                    </div>
                  </nav>

                  {/* Right Column: Rarity Filter + Large 3D Item Cards */}
                  <div className="wardrobe-catalog-main">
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
                        {l('ทุกระดับ', 'All')}
                      </button>
                      {rarityOrder.map((r) => {
                        const hasAny = categoryGenderItems.some(
                          (i) => i.rarity === r,
                        )
                        if (!hasAny) return null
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
                            {meta.name[0]}
                          </button>
                        )
                      })}
                    </div>

                    {notice && (
                      <div className="wardrobe-notice-slot" role="status">
                        {notice}
                      </div>
                    )}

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
                          onClick={() => {
                            setMode('shop')
                            setLastCatalogMode('shop')
                          }}
                        >
                          <ShoppingBag size={15} />{' '}
                          {l('ไปร้านค้าเสื้อผ้า', 'Open shop')}
                        </button>
                      </div>
                    ) : (() => {
                      const renderCard = (item: WardrobeItem) => {
                        const owned = hasAccess(item)
                        const equipped = isEquipped(item)
                        const trying = isTryingItem(item)
                        const meta = rarityMeta[item.rarity]
                        const isMandatorySlot =
                          item.category === 'top' ||
                          item.category === 'bottom' ||
                          item.category === 'shoes'
                        const isLockedEquipped = equipped && isMandatorySlot
                        const isRemovableEquipped = equipped && !isMandatorySlot
                        return (
                          <article
                            key={item.key}
                            className={`wardrobe-card rarity-${item.rarity} ${equipped ? 'is-equipped' : ''}`}
                          >
                            {isLimitedWardrobeItem(item.key, item.rarity) && (
                              <span
                                style={{
                                  position: 'absolute',
                                  top: 8,
                                  left: 8,
                                  zIndex: 2,
                                  padding: '2px 7px',
                                  borderRadius: 999,
                                  background:
                                    'linear-gradient(135deg, #ec4899, #8b5cf6)',
                                  color: '#ffffff',
                                  fontSize: 10,
                                  fontWeight: 800,
                                  letterSpacing: '0.04em',
                                  boxShadow:
                                    '0 2px 8px rgba(236, 72, 153, 0.35)',
                                }}
                              >
                                LIMITED
                              </span>
                            )}
                            {item.goldOnly && (
                              <span className="gold-item-ribbon">
                                <Crown size={10} aria-hidden="true" /> GOLD
                              </span>
                            )}
                            <div className="wardrobe-item-art is-large">
                              <Suspense fallback={null}>
                                <ItemArtwork item={item} />
                              </Suspense>
                            </div>
                            <strong className="wardrobe-card-name">
                              {label(item.name)}
                            </strong>

                            <div className="wardrobe-card-footer">
                              <span
                                className="wardrobe-rarity-label is-tight"
                                style={{ color: meta.color }}
                              >
                                {meta.name[0]}
                              </span>
                              <div
                                className={`wardrobe-card-actions ${mode === 'shop' ? 'is-shop-split' : ''}`}
                              >
                                {mode === 'shop' ? (
                                  <>
                                    {item.goldOnly ? (
                                      <button
                                        type="button"
                                        className={`wardrobe-primary-action ${isLockedEquipped ? 'is-equipped-locked' : isRemovableEquipped ? 'is-unequip-danger' : ''}`}
                                        disabled={!isGold || isLockedEquipped}
                                        onClick={() => {
                                          if (isGold && !isLockedEquipped)
                                            toggleEquip(item)
                                        }}
                                      >
                                        {isGold
                                          ? isLockedEquipped
                                            ? l('กำลังสวมใส่', 'Equipped')
                                            : isRemovableEquipped
                                              ? l('ถอด', 'Unequip')
                                              : l('สวมใส่', 'Equip')
                                          : l('เฉพาะ Gold', 'Gold only')}
                                      </button>
                                    ) : owned ? (
                                      <button
                                        type="button"
                                        className={`wardrobe-primary-action ${isLockedEquipped ? 'is-equipped-locked' : isRemovableEquipped ? 'is-unequip-danger' : ''}`}
                                        disabled={
                                          pendingPurchaseKeys.includes(
                                            item.key,
                                          ) || isLockedEquipped
                                        }
                                        onClick={() => {
                                          if (!isLockedEquipped)
                                            toggleEquip(item)
                                        }}
                                      >
                                        {pendingPurchaseKeys.includes(item.key)
                                          ? l('กำลังยืนยัน…', 'Confirming…')
                                          : isLockedEquipped
                                            ? l('กำลังสวมใส่', 'Equipped')
                                            : isRemovableEquipped
                                              ? l('ถอด', 'Unequip')
                                              : l('สวมใส่', 'Equip')}
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        className="wardrobe-primary-action"
                                        disabled={data.goldCoins < item.price}
                                        onClick={() => {
                                          if (
                                            buyWardrobeItem(
                                              item.key,
                                              item.price,
                                            )
                                          ) {
                                            setTryOn((prev) =>
                                              prev
                                                ? {
                                                    ...prev,
                                                    [item.category]: item.index,
                                                  }
                                                : null,
                                            )
                                            setNotice(
                                              l(
                                                `ซื้อ ${label(item.name)} แล้ว!`,
                                                `Purchased ${label(item.name)}!`,
                                              ),
                                            )
                                          }
                                        }}
                                      >
                                        <GoldCoinIcon size={15} /> {item.price.toLocaleString(locale)}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      className={`wardrobe-try-eye-btn ${trying ? 'is-trying' : ''}`}
                                      aria-label={l('ลองเทียบ', 'Try on')}
                                      title={l('ลองเทียบ', 'Try on')}
                                      aria-pressed={trying}
                                      onClick={() => handleTryOn(item)}
                                    >
                                      <Eye size={15} aria-hidden="true" />
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    className={
                                      isLockedEquipped
                                        ? 'is-equipped-locked'
                                        : isRemovableEquipped
                                          ? 'is-unequip-danger'
                                          : ''
                                    }
                                    disabled={isLockedEquipped}
                                    onClick={() => {
                                      if (!isLockedEquipped) toggleEquip(item)
                                    }}
                                  >
                                    {isLockedEquipped
                                      ? l('กำลังสวมใส่', 'Equipped')
                                      : isRemovableEquipped
                                        ? l('ถอด', 'Unequip')
                                        : l('สวมใส่', 'Equip')}
                                  </button>
                                )}
                              </div>
                            </div>
                          </article>
                        )
                      }

                      if (mode === 'wardrobe') {
                        return (
                          <div className="wardrobe-grid">
                            {visibleItems.map(renderCard)}
                          </div>
                        )
                      }

                      return (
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
                                </header>
                                <div className="wardrobe-grid">
                                  {group.items.map(renderCard)}
                                </div>
                              </section>
                            )
                          })}
                        </div>
                      )
                    })()}
                  </div>
                </div>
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
