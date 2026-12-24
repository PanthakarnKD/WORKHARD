import { useEffect, useState, type FormEvent } from 'react'
import { Check, Copy, Search, Trash2, UserRoundPlus, Users, X } from 'lucide-react'
import { useLocale } from './locale'
import { useLocalWorkspace } from './localWorkspace'
import { useAuth } from './authContext'
import { useEmailProfiles } from './useEmailNicknames'
import { checkActionRateLimit, sanitizeEmailInput } from './lib/security'
import { defaultOutfit } from './characterStyle'
import Character from './Character'
import Character3D from './Character3D'
import Modal from './Modal'
import PlanBadge from './PlanBadge'
import type { DirectoryUser } from './lib/firebase/userDirectory'
import type { FriendRequest } from './lib/firebase/friendRequests'

export default function TeamPanel({ onClose }: { onClose: () => void }) {
  const { locale, t } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const { data, addFriend, removeFriend } = useLocalWorkspace()
  const { user, configured } = useAuth()
  const { getProfile } = useEmailProfiles(
    data.friends.flatMap((f) => (f.email ? [f.email] : [])),
  )

  const [adding, setAdding] = useState(false)
  const [searchEmail, setSearchEmail] = useState('')
  const [searching, setSearching] = useState(false)
  const [found, setFound] = useState<DirectoryUser | null>(null)
  const [searchError, setSearchError] = useState('')
  const [addedNotice, setAddedNotice] = useState('')
  const [incoming, setIncoming] = useState<FriendRequest[]>([])
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null)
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

  useEffect(() => {
    if (!user?.uid || !configured) return
    let active = true
    let unsubIn: (() => void) | undefined
    let unsubOut: (() => void) | undefined
    import('./lib/firebase/friendRequests')
      .then(({ subscribeIncomingRequests, subscribeAcceptedOutgoing }) => {
        if (!active) return
        unsubIn = subscribeIncomingRequests(user.uid, (list) => {
          if (active) setIncoming(list)
        })
        unsubOut = subscribeAcceptedOutgoing(user.uid, (accepted) => {
          if (!active) return
          for (const req of accepted) {
            addFriend(req.toUid, req.toNickname, 'member', req.toEmail)
          }
        })
      })
      .catch(() => {})
    return () => {
      active = false
      unsubIn?.()
      unsubOut?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      setIncoming((prev) => prev.filter((item) => item.id !== req.id))
    } catch {
      // Ignore transient error; snapshot keeps state accurate.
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
          <button
            className="icon-button team-close"
            onClick={onClose}
            aria-label={t('hideTeam')}
          >
            <X size={18} />
          </button>
        </div>

        <div className="team-drawer-body">
          <div className="friend-section-title">
            {t('friends')} ({data.friends.length})
          </div>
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
            <div className="team-friend-list">
              {data.friends.map((friend) => {
                const profile = getProfile(
                  friend.email,
                  friend.nickname,
                  friend.id,
                )
                return (
                  <button
                    type="button"
                    key={friend.id}
                    className={`team-friend-card ${profile.plan === 'gold' ? 'is-gold-friend' : ''}`}
                    onClick={() => {
                      setCopiedEmail(false)
                      setLiveFriend(null)
                      setSelectedFriendId(friend.id)
                    }}
                  >
                    <div className="team-friend-avatar">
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
                      <strong>{profile.nickname}</strong>
                      <span className="friend-status-line">
                        {profile.todayStatus
                          ? t(profile.todayStatus)
                          : t('working')}
                      </span>
                    </div>
                  </button>
                )
              })}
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
              <Character3D
                compact
                gender={activeFriendProfile.gender}
                outfit={activeFriendProfile.outfit}
              />
            </div>
            <button
              type="button"
              className="friend-remove-btn"
              onClick={() => {
                const ok = window.confirm(
                  l(
                    `ลบ ${activeFriendProfile.nickname} ออกจากรายชื่อเพื่อนหรือไม่?`,
                    `Remove ${activeFriendProfile.nickname} from your friends list?`,
                  ),
                )
                if (!ok) return
                removeFriend(selectedFriend.id)
                setLiveFriend(null)
                setSelectedFriendId(null)
              }}
            >
              <Trash2 size={15} /> {t('removeFriend')}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
