import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { Check, Copy, Crown, RefreshCw, Search, Star, Trash2, UserRoundPlus, Users, X } from 'lucide-react'
import { useLocale } from './locale'
import { useLocalWorkspace } from './localWorkspace'
import { useFlipList } from './useFlipList'
import { useAuth } from './authContext'
import { useEmailProfiles } from './useEmailNicknames'
import { checkActionRateLimit, sanitizeEmailInput } from './lib/security'
import { effectivePlan, isAdminUid } from './lib/accountHelpers'
import { defaultOutfit } from './characterStyle'
import Character from './Character'
import Modal from './Modal'
import PlanBadge from './PlanBadge'
import type { DirectoryUser } from './lib/firebase/userDirectory'
import type { FriendRequest } from './lib/firebase/friendRequests'

const Character3D = lazy(() => import('./Character3D'))
const FRIENDS_PAGE_SIZE = 25

export default function TeamPanel({
  onClose,
  closable = true,
}: {
  onClose: () => void
  closable?: boolean
}) {
  const { locale, t } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const {
    data,
    incomingFriendRequests: incoming,
    addFriend,
    addFriendsBulk,
    removeFriend,
    toggleStarFriend,
  } = useLocalWorkspace()
  const { user, configured } = useAuth()
  const isAdmin = isAdminUid(user?.uid)
  const [syncingAll, setSyncingAll] = useState(false)
  const [syncNote, setSyncNote] = useState('')
  const [visibleCount, setVisibleCount] = useState(FRIENDS_PAGE_SIZE)
  const sortedFriends = [...data.friends].sort(
    (a, b) => (b.starred ? 1 : 0) - (a.starred ? 1 : 0),
  )
  const visibleFriends = sortedFriends.slice(0, visibleCount)
  const friendsFlipRef = useFlipList<HTMLDivElement>(
    visibleFriends.map((f) => f.id).join(','),
    1000,
  )
  const { getProfile } = useEmailProfiles(
    visibleFriends.flatMap((f) => (f.email ? [f.email] : [])),
  )

  const [adding, setAdding] = useState(false)
  const [searchEmail, setSearchEmail] = useState('')
  const [searching, setSearching] = useState(false)
  const [found, setFound] = useState<DirectoryUser | null>(null)
  const [searchError, setSearchError] = useState('')
  const [addedNotice, setAddedNotice] = useState('')
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null)
  const [confirmRemoveFriend, setConfirmRemoveFriend] = useState<{
    id: string
    name: string
  } | null>(null)
  const [liveFriend, setLiveFriend] = useState<DirectoryUser | null>(null)
  const [copiedEmail, setCopiedEmail] = useState(false)

  const selectedFriend = data.friends.find((f) => f.id === selectedFriendId)

  useEffect(() => {
    const targetEmail = selectedFriend?.email
    if (!targetEmail || !user || !configured) return
    let active = true
    let unsub: (() => void) | undefined
    import('./lib/firebase/userDirectory')
      .then(({ subscribeUserByEmail }) => {
        if (!active) return
        unsub = subscribeUserByEmail(targetEmail, (doc) => {
          if (active) setLiveFriend(doc)
        })
      })
      .catch(() => {})
    return () => {
      active = false
      unsub?.()
    }
  }, [selectedFriend?.email, user, configured])

  const addFriendsBulkRef = useRef(addFriendsBulk)
  useEffect(() => {
    addFriendsBulkRef.current = addFriendsBulk
  }, [addFriendsBulk])

  useEffect(() => {
    if (!user?.uid || !configured) return
    let active = true
    let unsubOut: (() => void) | undefined
    import('./lib/firebase/friendRequests')
      .then(({ subscribeAcceptedOutgoing, deleteFriendRequest }) => {
        if (!active) return
        unsubOut = subscribeAcceptedOutgoing(user.uid, (accepted) => {
          if (!active || accepted.length === 0) return
          addFriendsBulkRef.current(
            accepted.map((req) => ({
              id: req.toUid,
              nickname: req.toNickname,
              plan: 'member' as const,
              email: req.toEmail,
            })),
          )
          // Clean up synced accepted request docs to prevent unbounded lifetime reads & unfriend resurrection
          for (const req of accepted) {
            void deleteFriendRequest(req.id)
          }
        })
      })
      .catch(() => {})
    return () => {
      active = false
      unsubOut?.()
    }
  }, [user?.uid, configured])

  const openAdd = () => {
    setSearchEmail('')
    setFound(null)
    setSearchError('')
    setAddedNotice('')
    setAdding(true)
  }

  const handleSearch = async (event: FormEvent) => {
    event.preventDefault()
    const email = sanitizeEmailInput(searchEmail)
    setFound(null)
    setAddedNotice('')
    const gate = checkActionRateLimit('friend:search', 12, 60_000)
    if (!gate.allowed) {
      setSearchError(
        l(
          `ค้นหาถี่เกินไป กรุณารอ ${gate.retryAfterSec} วินาที`,
          `Too many searches. Please wait ${gate.retryAfterSec}s.`,
        ),
      )
      return
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setSearchError(l('ไม่พบอีเมลนี้มาทำงาน', 'This email was not found'))
      return
    }
    if (!user || !configured) {
      setSearchError(
        l(
          'กรุณาเข้าสู่ระบบก่อนค้นหาเพื่อนด้วย Email',
          'Please sign in to search friends by email',
        ),
      )
      return
    }
    setSearching(true)
    setSearchError('')
    try {
      const { lookupUserByEmail } = await import('./lib/firebase/userDirectory')
      const result = await lookupUserByEmail(email)
      if (!result) {
        setSearchError(l('ไม่พบอีเมลนี้มาทำงาน', 'This email was not found'))
      } else {
        setFound(result)
      }
    } catch {
      setSearchError(l('ไม่พบอีเมลนี้มาทำงาน', 'This email was not found'))
    } finally {
      setSearching(false)
    }
  }

  const handleSendRequest = async () => {
    if (!found || !user?.email) return
    if (found.uid === user.uid) {
      setSearchError(
        l('ไม่สามารถเพิ่มบัญชีของตัวเองได้', 'Cannot add your own account'),
      )
      return
    }
    if (
      data.friends.some(
        (f) =>
          f.id === found.uid ||
          (f.email && f.email.toLowerCase() === found.email.toLowerCase()),
      )
    ) {
      setSearchError(l('เป็นเพื่อนกันแล้ว', 'Already in your friends list'))
      return
    }
    try {
      const { sendFriendRequest } = await import('./lib/firebase/friendRequests')
      await sendFriendRequest({
        fromUid: user.uid,
        fromEmail: user.email,
        fromNickname: data.nickname || user.displayName || user.email.split('@')[0],
        toUid: found.uid,
        toEmail: found.email,
        toNickname: found.nickname,
      })
      setAddedNotice(
        l(
          `ส่งคำขอเป็นเพื่อนไปที่ ${found.nickname} แล้ว รออีกฝ่ายตอบรับ`,
          `Friend request sent to ${found.nickname}. Waiting for approval.`,
        ),
      )
    } catch {
      setSearchError(
        l('ส่งคำขอไม่สำเร็จ ลองใหม่อีกครั้ง', 'Could not send friend request'),
      )
    }
  }

  const handleRespond = async (
    req: FriendRequest,
    status: 'accepted' | 'rejected',
  ) => {
    try {
      const { respondFriendRequest } =
        await import('./lib/firebase/friendRequests')
      await respondFriendRequest(req.id, status)
      if (status === 'accepted') {
        addFriend(req.fromUid, req.fromNickname, 'member', req.fromEmail)
      }
    } catch {
      // Ignore transient error; snapshot keeps state accurate.
    }
  }

  const handleSyncAllUsers = async () => {
    if (!isAdmin || !configured || syncingAll) return
    setSyncingAll(true)
    setSyncNote('')
    try {
      const { listAllUsers } = await import('./lib/firebase/admin')
      const all = await listAllUsers()
      const myEmail = user?.email?.trim().toLowerCase() || ''
      const candidates = all
        .filter((u) => u.uid !== user?.uid && (!myEmail || u.email.toLowerCase() !== myEmail))
        .map((u) => ({
          id: u.uid,
          nickname: u.nickname || u.email.split('@')[0],
          plan: effectivePlan(u),
          email: u.email,
        }))
      const count = addFriendsBulk(candidates)
      setSyncNote(
        count > 0
          ? l(`เพิ่มเพื่อนใหม่ ${count} คนแล้ว`, `Added ${count} friends`)
          : l(`เป็นเพื่อนครบทุกคนแล้ว (${candidates.length} คน)`, `Already friends with all (${candidates.length})`),
      )
    } catch {
      setSyncNote(l('ดึงรายชื่อไม่สำเร็จ', 'Failed to load users'))
    } finally {
      setSyncingAll(false)
    }
  }

  const selectedProfile = selectedFriend
    ? getProfile(selectedFriend.email, selectedFriend.nickname, selectedFriend.id)
    : null
  const activeFriendProfile =
    selectedFriend && selectedProfile
      ? {
          nickname: liveFriend?.nickname || selectedProfile.nickname,
          position: liveFriend?.position ?? selectedProfile.position,
          gender: liveFriend?.gender ?? selectedProfile.gender,
          outfit: liveFriend?.outfit ?? selectedProfile.outfit,
          plan: liveFriend?.plan ?? selectedProfile.plan,
          todayStatus: selectedProfile.todayStatus,
        }
      : null

  return (
    <>
      <aside className="team-panel" aria-label={t('teamOnline')}>
        <div className="team-panel-header">
          <span className="team-heading-icon">
            <Users size={19} />
          </span>
          <h2>{t('friends')}</h2>
          <button
            type="button"
            className="icon-button"
            onClick={openAdd}
            aria-label={t('addFriend')}
            title={t('addFriend')}
          >
            <UserRoundPlus size={18} />
          </button>
          {closable && (
            <button
              className="icon-button team-close"
              onClick={onClose}
              aria-label={t('hideTeam')}
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="team-drawer-body">
          <div className="friend-section-header">
            <div className="friend-section-title">
              {t('friends')} ({data.friends.length})
            </div>
            {isAdmin && configured && (
              <button
                type="button"
                className="admin-sync-friends-btn"
                onClick={() => void handleSyncAllUsers()}
                disabled={syncingAll}
                title={l('ดึงผู้ใช้ทั้งหมดใน Database มาเป็นเพื่อน', 'Add all DB users as friends')}
              >
                <RefreshCw size={11} className={syncingAll ? 'spin' : undefined} />
                {syncingAll
                  ? l('กำลังดึง...', 'Syncing...')
                  : l('ดึงทั้งหมด', 'Sync all')}
              </button>
            )}
          </div>
          {syncNote && <div className="admin-sync-note">{syncNote}</div>}
          {data.friends.length === 0 ? (
            <div className="team-empty" role="status">
              <span className="team-empty-icon">
                <Users size={24} />
              </span>
              <strong>{t('friendEmpty')}</strong>
              <p>
                {l(
                  'กดปุ่มเพิ่มเพื่อนด้านบนเพื่อค้นหาด้วย Email',
                  'Click add friend above to search by email',
                )}
              </p>
            </div>
          ) : (
            <div className="team-friend-list" ref={friendsFlipRef}>
              {visibleFriends.map((friend) => {
                const profile = getProfile(
                  friend.email,
                  friend.nickname,
                  friend.id,
                )
                const statusKey = profile.todayStatus ?? 'working'
                const isGold = profile.plan === 'gold'
                return (
                  <div
                    key={friend.id}
                    data-flip-id={friend.id}
                    className={`team-friend-row ${friend.starred ? 'is-starred' : ''}`}
                  >
                    <button
                      type="button"
                      className={`team-friend-card is-polished ${isGold ? 'is-gold-friend' : ''}`}
                      onClick={() => {
                        setCopiedEmail(false)
                        setLiveFriend(null)
                        setSelectedFriendId(friend.id)
                      }}
                    >
                      <div className="team-friend-avatar is-floating">
                        <Character
                          gender={profile.gender}
                          outfit={profile.outfit}
                        />
                        {profile.online && (
                          <span
                            className="presence-online-dot"
                            title="Online"
                            aria-label="Online"
                          />
                        )}
                      </div>
                      <div className="team-friend-info">
                        {isGold && (
                          <span className="team-friend-gold-label">
                            <Crown size={10} aria-hidden="true" />
                            Gold
                          </span>
                        )}
                        <strong className="team-friend-nickname">
                          {profile.nickname}
                        </strong>
                        <span
                          className={`friend-status-capsule status-${statusKey}`}
                        >
                          <i className="status-dot" aria-hidden="true" />
                          {t(statusKey)}
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      className={`star-toggle-btn is-friend ${friend.starred ? 'is-starred' : ''}`}
                      aria-label={
                        friend.starred
                          ? l('ยกเลิกติดดาวเพื่อน', 'Unstar friend')
                          : l('ติดดาวเพื่อน', 'Star friend')
                      }
                      title={
                        friend.starred
                          ? l('ยกเลิกติดดาว', 'Remove star')
                          : l('ติดดาวไว้ด้านบน', 'Pin to top')
                      }
                      aria-pressed={Boolean(friend.starred)}
                      onClick={() => toggleStarFriend(friend.id)}
                    >
                      <Star
                        size={14}
                        fill={friend.starred ? '#f59e0b' : 'none'}
                        stroke={friend.starred ? '#f59e0b' : 'currentColor'}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                )
              })}
              {data.friends.length > visibleCount && (
                <button
                  type="button"
                  className="team-load-more-btn"
                  onClick={() =>
                    setVisibleCount((prev) => prev + FRIENDS_PAGE_SIZE)
                  }
                >
                  {l(
                    `แสดงเพื่อนเพิ่ม (+${Math.min(FRIENDS_PAGE_SIZE, data.friends.length - visibleCount)} / เหลือ ${data.friends.length - visibleCount})`,
                    `Show more (+${Math.min(FRIENDS_PAGE_SIZE, data.friends.length - visibleCount)} / ${data.friends.length - visibleCount} left)`,
                  )}
                </button>
              )}
            </div>
          )}

          {incoming.length > 0 && (
            <div className="friend-requests-section">
              <div className="friend-requests-title">
                {l('คำขอเป็นเพื่อน', 'Friend Requests')} ({incoming.length})
              </div>
              {incoming.map((req) => (
                <article key={req.id} className="friend-request-card">
                  <div className="friend-request-meta">
                    <strong>{req.fromNickname}</strong>
                    <small>{req.fromEmail}</small>
                  </div>
                  <div className="friend-request-actions">
                    <button
                      type="button"
                      className="req-accept-btn"
                      onClick={() => void handleRespond(req, 'accepted')}
                    >
                      <Check size={14} /> {l('ยอมรับ', 'Accept')}
                    </button>
                    <button
                      type="button"
                      className="req-reject-btn"
                      onClick={() => void handleRespond(req, 'rejected')}
                    >
                      <X size={14} /> {l('ปฏิเสธ', 'Reject')}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </aside>

      {adding && (
        <Modal title={t('addFriend')} onClose={() => setAdding(false)}>
          <form className="friend-search-form" onSubmit={handleSearch}>
            <div className="friend-search-bar">
              <input
                type="email"
                placeholder={l('กรอก Email เพื่อน…', 'Enter friend email…')}
                aria-label={l('กรอก Email เพื่อน', 'Friend email')}
                value={searchEmail}
                onChange={(e) => setSearchEmail(e.target.value)}
                required
              />
              <button
                type="submit"
                className="friend-search-btn"
                disabled={searching}
                aria-label={l('ค้นหาเพื่อน', 'Search friend')}
                title={l('ค้นหาเพื่อน', 'Search friend')}
              >
                <Search size={18} />
              </button>
            </div>
          </form>

          {searching && (
            <p className="modal-note" role="status">
              {l('กำลังค้นหา…', 'Searching…')}
            </p>
          )}
          {searchError && (
            <p className="form-error" role="alert">
              {searchError}
            </p>
          )}
          {addedNotice && (
            <p className="connection-success" role="status">
              {addedNotice}
            </p>
          )}

          {found && (
            <div className="found-friend-card">
              <div className="found-friend-top">
                <div className="found-friend-avatar">
                  <Character
                    gender={found.gender ?? 'male'}
                    outfit={found.outfit ?? defaultOutfit}
                  />
                </div>
                <div className="found-friend-meta">
                  <strong>{found.nickname}</strong>
                  <span>{found.email}</span>
                  <PlanBadge plan={found.plan ?? 'member'} />
                </div>
              </div>
              <button
                type="button"
                className="primary-action found-add-btn"
                onClick={() => void handleSendRequest()}
              >
                <UserRoundPlus size={18} /> Add Friend
              </button>
            </div>
          )}
        </Modal>
      )}

      {selectedFriend && activeFriendProfile && (
        <Modal
          title={activeFriendProfile.nickname}
          onClose={() => {
            setLiveFriend(null)
            setSelectedFriendId(null)
          }}
        >
          <div className="profile-sheet">
            <div className="profile-top-row">
              <span>{selectedFriend.email || selectedFriend.id}</span>
              <button
                type="button"
                className="icon-button"
                aria-label={l('คัดลอก Email', 'Copy email')}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      selectedFriend.email || selectedFriend.id,
                    )
                    setCopiedEmail(true)
                  } catch {
                    setCopiedEmail(false)
                  }
                }}
              >
                <Copy size={16} />
              </button>
            </div>
            {copiedEmail && (
              <small role="status">{l('คัดลอกแล้ว', 'Copied')}</small>
            )}
            <div className="profile-meta-grid">
              <div className="profile-meta-tile">
                <span className="profile-meta-label">Name</span>
                <strong className="profile-meta-value">
                  {activeFriendProfile.nickname}
                </strong>
                {activeFriendProfile.todayStatus && (
                  <span className="friend-status-line">
                    {t(activeFriendProfile.todayStatus)}
                  </span>
                )}
              </div>
              <div className="profile-meta-tile">
                <span className="profile-meta-label">
                  {l('ตำแหน่ง', 'Position')}
                </span>
                <strong className="profile-meta-value">
                  {activeFriendProfile.position || l('ยังไม่ระบุ', 'Not set')}
                </strong>
              </div>
            </div>
            <div
              className={`profile-member-box ${activeFriendProfile.plan === 'gold' ? 'is-gold' : ''}`}
            >
              <PlanBadge plan={activeFriendProfile.plan} />
            </div>
            <div className="avatar-stage office-3d-stage">
              <Suspense
                fallback={
                  <div className="avatar-stage-fallback">
                    <Character
                      gender={activeFriendProfile.gender}
                      outfit={activeFriendProfile.outfit}
                    />
                  </div>
                }
              >
                <Character3D
                  compact
                  gender={activeFriendProfile.gender}
                  outfit={activeFriendProfile.outfit}
                />
              </Suspense>
            </div>
            <button
              type="button"
              className="friend-remove-btn"
              onClick={() => {
                setConfirmRemoveFriend({
                  id: selectedFriend.id,
                  name: activeFriendProfile.nickname,
                })
              }}
            >
              <Trash2 size={15} /> {t('removeFriend')}
            </button>
          </div>
        </Modal>
      )}
      {confirmRemoveFriend && (
        <Modal
          title={l('ยืนยันการลบเพื่อน', 'Remove Friend')}
          onClose={() => setConfirmRemoveFriend(null)}
        >
          <div style={{ display: 'grid', gap: 14 }}>
            <p style={{ margin: 0, color: '#334155', lineHeight: 1.55 }}>
              {l(
                `ลบ ${confirmRemoveFriend.name} ออกจากรายชื่อเพื่อนหรือไม่?`,
                `Remove ${confirmRemoveFriend.name} from your friends list?`,
              )}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setConfirmRemoveFriend(null)}
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                className="friend-remove-btn"
                onClick={() => {
                  const id = confirmRemoveFriend.id
                  setConfirmRemoveFriend(null)
                  removeFriend(id)
                  setLiveFriend(null)
                  setSelectedFriendId(null)
                }}
              >
                <Trash2 size={14} aria-hidden="true" /> {t('removeFriend')}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
