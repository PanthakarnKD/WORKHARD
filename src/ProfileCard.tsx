import { lazy, Suspense, useEffect, useState } from 'react'
import {
  Briefcase,
  Copy,
  Crown,
  Mail,
  Pencil,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react'
import { useLocale } from './locale'
import { useLocalWorkspace } from './localWorkspace'
import { useAuth } from './authContext'
import { isAdminUid } from './lib/accountHelpers'
import { useEmailProfiles } from './useEmailNicknames'
import Modal from './Modal'
import PlanBadge from './PlanBadge'
import Character from './Character'
import WorkStatusPicker from './WorkStatusPicker'
import GoldPromoModal from './GoldPromoModal'

const Character3D = lazy(() => import('./Character3D'))
const DressUp = lazy(() => import('./DressUp'))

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
  const { user, configured, signOut } = useAuth()
  // Cap friend presence lookup to first 25 visible friends (aligned with TeamPanel pagination)
  // to eliminate 400-read cold-load explosions on 200-friend accounts.
  const sampledFriends = data.friends.slice(0, 25)
  const { getProfile } = useEmailProfiles(
    sampledFriends.flatMap((f) => (f.email ? [f.email] : [])),
  )
  const onlineFriendsCount = sampledFriends.filter(
    (f) => getProfile(f.email, f.nickname, f.id).online,
  ).length
  const [editing, setEditing] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const [editingPos, setEditingPos] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [draftPos, setDraftPos] = useState('')
  const [copyMessage, setCopyMessage] = useState('')
  const [showPromo, setShowPromo] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [now, setNow] = useState(Date.now)

  const nameCooldown = data.nicknameChangedAt
    ? Math.max(0, data.nicknameChangedAt + DAY_MS - now)
    : 0
  const posCooldown = data.positionChangedAt
    ? Math.max(0, data.positionChangedAt + DAY_MS - now)
    : 0
  const hasActiveCooldown = nameCooldown > 0 || posCooldown > 0

  useEffect(() => {
    if (!editing || !hasActiveCooldown) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [editing, hasActiveCooldown])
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
          type="button"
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
        <Modal
          title={t('profile')}
          onClose={() => setEditing(false)}
          headerActions={
            <span className="profile-status-pill">
              <span className="profile-status-dot" aria-hidden="true" />
              {user?.emailVerified
                ? 'ONLINE · VERIFIED'
                : 'ONLINE'}
            </span>
          }
        >
          <div className="profile-sheet profile-modern is-light-glass">
            {/* 1. Email Bar */}
            <div className="profile-glass-row">
              <span className="profile-field-icon">
                <Mail size={16} aria-hidden="true" />
              </span>
              <div className="profile-field-body">
                <small>{l('อีเมล', 'Email')}</small>
                <span className="profile-email-val">{topIdentity}</span>
              </div>
              <button
                type="button"
                className="profile-copy-btn"
                onClick={copyIdentity}
                aria-label={l('คัดลอก Email', 'Copy email')}
                title={l('คัดลอก Email', 'Copy email')}
              >
                <span className="profile-copy-label">
                  <b>COPY</b>
                  <small>{l('คัดลอก', 'Copy')}</small>
                </span>
                <Copy size={15} aria-hidden="true" />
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
                    <User size={13} aria-hidden="true" /> {l('ชื่อ', 'Name')}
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
                      <div className="profile-cooldown-row" role="status">
                        <span className="nickname-cooldown">
                          {l('รอ', 'Wait')} {formatCountdown(nameCooldown)}
                        </span>
                        <span className="profile-cooldown-track" aria-hidden="true">
                          <span
                            className="profile-cooldown-fill"
                            style={{
                              width: `${Math.max(6, Math.min(100, Math.round(((DAY_MS - nameCooldown) / DAY_MS) * 100)))}%`,
                            }}
                          />
                        </span>
                      </div>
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
                    <div className="profile-pos-value-row">
                      <strong className="profile-meta-value">
                        {data.position || l('ยังไม่ระบุ', 'Not set')}
                      </strong>
                      {isAdminUid(user?.uid) && (
                        <span className="profile-admin-chip">
                          <ShieldCheck size={11} aria-hidden="true" />
                          ADMIN
                        </span>
                      )}
                    </div>
                    {!canEditPos && (
                      <div className="profile-cooldown-row" role="status">
                        <span className="nickname-cooldown">
                          {l('รอ', 'Wait')} {formatCountdown(posCooldown)}
                        </span>
                        <span className="profile-cooldown-track" aria-hidden="true">
                          <span
                            className="profile-cooldown-fill"
                            style={{
                              width: `${Math.max(6, Math.min(100, Math.round(((DAY_MS - posCooldown) / DAY_MS) * 100)))}%`,
                            }}
                          />
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* 3. Member / Gold Member Banner */}
            <div
              className={`profile-member-box ${data.plan === 'gold' ? 'is-gold' : ''}`}
            >
              <div className="profile-member-left">
                {data.plan === 'gold' ? (
                  <>
                    <span className="profile-gold-crown-orb" aria-hidden="true">
                      <Crown size={18} />
                    </span>
                    <strong className="profile-gold-title">★ Gold Member</strong>
                  </>
                ) : (
                  <PlanBadge plan={data.plan} />
                )}
              </div>
              {data.plan === 'gold' ? (
                <div className="profile-gold-right">
                  <span className="gold-expiry-text">
                    {data.goldExpiresAt
                      ? l(
                          `หมดอายุ: ${new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' }).format(data.goldExpiresAt)}`,
                          `Expires: ${new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(data.goldExpiresAt)}`,
                        )
                      : l('สมาชิก Gold Member', 'Gold Member active')}
                  </span>
                  <span className="profile-gold-bar" aria-hidden="true">
                    <span
                      style={{
                        width: `${
                          data.goldExpiresAt
                            ? Math.max(
                                10,
                                Math.min(
                                  100,
                                  Math.round(
                                    ((data.goldExpiresAt - now) /
                                      (30 * DAY_MS)) *
                                      100,
                                  ),
                                ),
                              )
                            : 100
                        }%`,
                      }}
                    />
                  </span>
                </div>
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

            {/* 4. 3D Stage with 360° Avatar, Holographic Pedestal & Bottom-Right Wardrobe Icon */}
            <div className="avatar-stage office-3d-stage is-light-pedestal">
              <div className="profile-holo-pedestal" aria-hidden="true" />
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
                <Suspense fallback={null}>
                  <DressUp iconOnly />
                </Suspense>
              </div>
            </div>

            {/* 5. PDPA/GDPR Self-Service Account Deletion */}
            {user && configured && !isAdminUid(user.uid) && (
              <div
                style={{
                  marginTop: 6,
                  paddingTop: 10,
                  borderTop: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'flex-end',
                }}
              >
                <button
                  type="button"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#dc2626',
                    fontSize: 12.5,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    cursor: 'pointer',
                    padding: '4px 6px',
                  }}
                  onClick={() => {
                    setDeleteConfirmText('')
                    setDeleteError('')
                    setDeleteOpen(true)
                  }}
                >
                  <Trash2 size={13} aria-hidden="true" />
                  {l('ลบบัญชีถาวร (PDPA)', 'Delete account permanently')}
                </button>
              </div>
            )}
          </div>
        </Modal>
      )}
      {deleteOpen && user && (
        <Modal
          title={l('ยืนยันการลบบัญชีถาวร', 'Permanently Delete Account')}
          onClose={() => !deleteBusy && setDeleteOpen(false)}
        >
          <div style={{ display: 'grid', gap: 14 }}>
            <p style={{ margin: 0, color: 'var(--ui-text)', lineHeight: 1.6, fontSize: 14 }}>
              {l(
                'การลบบัญชีจะลบข้อมูลทั้งหมดของคุณอย่างถาวร (โปรไฟล์, ห้องที่สร้าง, งานส่วนตัว, เหรียญ Gold และบัญชีเข้าสู่ระบบ) ไม่สามารถกู้คืนได้ พิมพ์คำว่า DELETE เพื่อยืนยัน',
                'Deleting your account permanently removes all your data (profile, owned offices, personal tasks, Gold balance, and login credentials). This cannot be undone. Type DELETE to confirm.',
              )}
            </p>
            <input
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
              aria-label={l('พิมพ์ DELETE เพื่อยืนยัน', 'Type DELETE to confirm')}
            />
            {deleteError && (
              <p className="form-error" role="alert" style={{ margin: 0 }}>
                {deleteError}
              </p>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="secondary-button"
                disabled={deleteBusy}
                onClick={() => setDeleteOpen(false)}
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                className="friend-remove-btn"
                disabled={
                  deleteBusy || deleteConfirmText.trim().toUpperCase() !== 'DELETE'
                }
                onClick={() => {
                  void (async () => {
                    setDeleteBusy(true)
                    setDeleteError('')
                    try {
                      const { getCurrentIdToken } = await import(
                        './lib/firebase/auth'
                      )
                      const token = await getCurrentIdToken()
                      if (!token) throw new Error('Not signed in')
                      const resp = await fetch('/api/account-delete', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({ targetUid: user.uid }),
                      })
                      if (!resp.ok) {
                        const body = (await resp.json().catch(() => ({}))) as {
                          error?: string
                        }
                        throw new Error(body.error || 'Delete failed')
                      }
                      try {
                        localStorage.removeItem(`workhard-workspace-v1:${user.uid}`)
                        localStorage.removeItem(`workhard-last-payment-v1:${user.uid}`)
                      } catch {
                        // ignore
                      }
                      setDeleteOpen(false)
                      setEditing(false)
                      await signOut()
                    } catch {
                      setDeleteError(
                        l(
                          'ไม่สามารถลบบัญชีได้ในขณะนี้ กรุณาลองใหม่หรือติดต่อเจ้าหน้าที่',
                          'Could not delete account right now. Please try again.',
                        ),
                      )
                    } finally {
                      setDeleteBusy(false)
                    }
                  })()
                }}
              >
                <Trash2 size={14} aria-hidden="true" />
                {deleteBusy
                  ? l('กำลังลบ...', 'Deleting...')
                  : l('ยืนยันลบบัญชีถาวร', 'Delete Permanently')}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
