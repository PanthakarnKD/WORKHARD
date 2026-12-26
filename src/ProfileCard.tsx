import { lazy, Suspense, useEffect, useState } from 'react'
import { Briefcase, Copy, Crown, Mail, Pencil, User } from 'lucide-react'
import { useLocale } from './locale'
import { useLocalWorkspace } from './localWorkspace'
import { useAuth } from './authContext'
import { useEmailProfiles } from './useEmailNicknames'
import Modal from './Modal'
import PlanBadge from './PlanBadge'
import Character from './Character'
import DressUp from './DressUp'
import WorkStatusPicker from './WorkStatusPicker'
import GoldPromoModal from './GoldPromoModal'

const Character3D = lazy(() => import('./Character3D'))

const DAY_MS = 24 * 60 * 60 * 1000

function formatCountdown(ms: number) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function ProfileCard() {
  const { locale, t } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const { data, setProfile, setPosition } = useLocalWorkspace()
  const { user } = useAuth()
  const { getProfile } = useEmailProfiles(
    data.friends.flatMap((f) => (f.email ? [f.email] : [])),
  )
  const onlineFriendsCount = data.friends.filter(
    (f) => getProfile(f.email, f.nickname, f.id).online,
  ).length
  const [editing, setEditing] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const [editingPos, setEditingPos] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [draftPos, setDraftPos] = useState('')
  const [copyMessage, setCopyMessage] = useState('')
  const [showPromo, setShowPromo] = useState(false)
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    if (!editing) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [editing])

  const nameCooldown = data.nicknameChangedAt
    ? Math.max(0, data.nicknameChangedAt + DAY_MS - now)
    : 0
  const posCooldown = data.positionChangedAt
    ? Math.max(0, data.positionChangedAt + DAY_MS - now)
    : 0
  const canEditName = nameCooldown <= 0
  const canEditPos = posCooldown <= 0
  const topIdentity = user?.email || data.id
  const displayName = data.nickname || user?.displayName || data.id

  const copyIdentity = async () => {
    try {
      await navigator.clipboard.writeText(topIdentity)
      setCopyMessage(l('คัดลอกแล้ว', 'Copied'))
    } catch {
      setCopyMessage(l('คัดลอกไม่สำเร็จ', 'Copy failed'))
    }
  }

  return (
    <>
      <div className={`profile-card ${data.plan === 'gold' ? 'is-gold-member' : ''}`}>
        <button
          className="profile-edit"
          onClick={() => {
            setNow(Date.now())
            setEditingName(false)
            setEditingPos(false)
            setShowPromo(false)
            setCopyMessage('')
            setEditing(true)
          }}
          aria-label={t('editProfile')}
          title={t('editProfile')}
        >
          <span className="profile-avatar">
            <Character gender={data.gender} outfit={data.outfit} />
          </span>
          <span className="profile-identity">
            <strong>{displayName}</strong>
            <small>{data.position || topIdentity}</small>
            <PlanBadge plan={data.plan} />
          </span>
          <Pencil className="profile-pencil" size={14} />
        </button>
        <div className="profile-stats">
          <span>
            {t('friendCount')} <b>{data.friends.length}</b>
          </span>
          <span className="online-count">
            {t('onlineFriends')} <b>{onlineFriendsCount}</b>
          </span>
        </div>
        <WorkStatusPicker />
      </div>

      {editing && (
        <Modal title={t('profile')} onClose={() => setEditing(false)}>
          <div className="profile-sheet profile-modern">
            {/* 1. Email Bar */}
            <div className="profile-glass-row">
              <span className="profile-field-icon">
                <Mail size={15} aria-hidden="true" />
              </span>
              <div className="profile-field-body">
                <small>Email</small>
                <span className="profile-email-val">{topIdentity}</span>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={copyIdentity}
                aria-label={l('คัดลอก Email', 'Copy email')}
                title={l('คัดลอก Email', 'Copy email')}
              >
                <Copy size={16} />
              </button>
            </div>
            {copyMessage && (
              <small className="profile-copied-pill" role="status">
                {copyMessage}
              </small>
            )}

            {/* 2. Name + Position Side-by-Side Glass Grid */}
            <div className="profile-meta-grid">
              {/* Name Card */}
              <div className="profile-meta-tile">
                <div className="profile-meta-head">
                  <span className="profile-meta-label">
                    <User size={13} aria-hidden="true" /> Name
                  </span>
                  {!editingName && (
                    <button
                      type="button"
                      className="profile-pencil-btn"
                      disabled={!canEditName}
                      aria-label={l('เปลี่ยนชื่อเล่น', 'Change nickname')}
                      title={
                        canEditName
                          ? l('เปลี่ยนชื่อ (ได้ทุก 1 วัน)', 'Edit name (every 24h)')
                          : l('รอครบ 24 ชั่วโมง', 'Cooldown active')
                      }
                      onClick={() => {
                        setDraftName(data.nickname)
                        setEditingName(true)
                      }}
                    >
                      <Pencil size={13} />
                    </button>
                  )}
                </div>
                {editingName ? (
                  <form
                    className="profile-inline-form"
                    onSubmit={(event) => {
                      event.preventDefault()
                      const clean = draftName.trim()
                      if (!clean) return
                      setProfile(clean, data.avatar, data.gender)
                      setEditingName(false)
                      setNow(Date.now())
                    }}
                  >
                    <input
                      value={draftName}
                      maxLength={40}
                      required
                      aria-label={t('nickname')}
                      onChange={(e) => setDraftName(e.target.value)}
                    />
                    <div className="profile-inline-btns">
                      <button type="submit" className="primary-action">
                        {t('save')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingName(false)}
                      >
                        {t('cancel')}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <strong className="profile-meta-value">
                      {displayName}
                    </strong>
                    {!canEditName && (
                      <span className="nickname-cooldown" role="status">
                        {l('รอ', 'Wait')} {formatCountdown(nameCooldown)}
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* Position Card */}
              <div className="profile-meta-tile">
                <div className="profile-meta-head">
                  <span className="profile-meta-label">
                    <Briefcase size={13} aria-hidden="true" />{' '}
                    {l('ตำแหน่ง', 'Position')}
                  </span>
                  {!editingPos && (
                    <button
                      type="button"
                      className="profile-pencil-btn"
                      disabled={!canEditPos}
                      aria-label={l('เปลี่ยนตำแหน่ง', 'Change position')}
                      title={
                        canEditPos
                          ? l(
                              'เปลี่ยนตำแหน่ง (ได้ทุก 1 วัน)',
                              'Edit position (every 24h)',
                            )
                          : l('รอครบ 24 ชั่วโมง', 'Cooldown active')
                      }
                      onClick={() => {
                        setDraftPos(data.position)
                        setEditingPos(true)
                      }}
                    >
                      <Pencil size={13} />
                    </button>
                  )}
                </div>
                {editingPos ? (
                  <form
                    className="profile-inline-form"
                    onSubmit={(event) => {
                      event.preventDefault()
                      setPosition(draftPos)
                      setEditingPos(false)
                      setNow(Date.now())
                    }}
                  >
                    <input
                      value={draftPos}
                      maxLength={60}
                      placeholder={l('ระบุตำแหน่งงานของคุณ...', 'Enter your job title...')}
                      aria-label={l('ตำแหน่ง', 'Position')}
                      onChange={(e) => setDraftPos(e.target.value)}
                    />
                    <div className="profile-inline-btns">
                      <button type="submit" className="primary-action">
                        {t('save')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPos(false)}
                      >
                        {t('cancel')}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <strong className="profile-meta-value">
                      {data.position || l('ยังไม่ระบุ', 'Not set')}
                    </strong>
                    {!canEditPos && (
                      <span className="nickname-cooldown" role="status">
                        {l('รอ', 'Wait')} {formatCountdown(posCooldown)}
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* 3. Member / Gold Member Banner */}
            <div
              className={`profile-member-box ${data.plan === 'gold' ? 'is-gold' : ''}`}
            >
              <PlanBadge plan={data.plan} />
              {data.plan === 'gold' ? (
                <span className="gold-expiry-text">
                  {data.goldExpiresAt
                    ? l(
                        `หมดอายุ: ${new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' }).format(data.goldExpiresAt)}`,
                        `Expires: ${new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(data.goldExpiresAt)}`,
                      )
                    : l('สมาชิก Gold Member', 'Gold Member active')}
                </span>
              ) : (
                <button
                  type="button"
                  className="gold-upgrade-btn"
                  onClick={() => setShowPromo(true)}
                >
                  <Crown size={14} />{' '}
                  {l('อัพเป็น Gold Member', 'Upgrade to Gold')}
                </button>
              )}
            </div>

            {data.plan !== 'gold' && showPromo && (
              <GoldPromoModal onClose={() => setShowPromo(false)} />
            )}

            {/* 4. 3D Stage with 360° Avatar & Bottom-Right Wardrobe Icon */}
            <div className="avatar-stage office-3d-stage">
              <Suspense
                fallback={
                  <div className="avatar-stage-fallback">
                    <Character gender={data.gender} outfit={data.outfit} />
                  </div>
                }
              >
                <Character3D
                  compact
                  gender={data.gender}
                  outfit={data.outfit}
                />
              </Suspense>
              <div className="avatar-stage-actions">
                <DressUp iconOnly />
              </div>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
