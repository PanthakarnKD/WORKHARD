import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  UserRoundPlus,
  Pencil,
  Trash2,
  Search,
  Users,
  FolderKanban,
  Crown,
  ArrowRight,
  Plus,
  Lock,
  Sparkles,
  MailOpen,
  Check,
  Star,
  X,
} from 'lucide-react'
import { useLocale } from './locale'
import { useFlipList } from './useFlipList'
import {
  demoLimits,
  getRoomDeleteCountdown,
  getRoomInactivityWarning,
  getRoomPeopleLimit,
  getRoomProjectLimit,
  isRoomPremiumExpired,
  useLocalWorkspace,
  type DemoPlan,
  type RoomTier,
} from './localWorkspace'
import { useAuth } from './authContext'
import { useEmailProfiles } from './useEmailNicknames'
import type { RoomInvite } from './lib/firebase/roomInvites'
import Modal from './Modal'
import PlanBadge from './PlanBadge'

type Action =
  | { type: 'room' | 'friend' }
  | { type: 'rename' | 'remove'; id: string; nickname: string; plan: DemoPlan }

function OfficeIcon({ premium, size = 34 }: { premium?: boolean; size?: number }) {
  if (premium) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="premGold" x1="0" y1="0" x2="40" y2="40">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id="premBody" x1="8" y1="10" x2="32" y2="36">
            <stop offset="0%" stopColor="#fffbeb" />
            <stop offset="100%" stopColor="#fde68a" />
          </linearGradient>
        </defs>
        {/* Crown crest on roof */}
        <path
          d="M13 10L15.5 5.5L20 8.5L24.5 5.5L27 10H13Z"
          fill="url(#premGold)"
          stroke="#92400e"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Main executive tower */}
        <rect
          x="9"
          y="11"
          width="22"
          height="24"
          rx="3"
          fill="url(#premBody)"
          stroke="#b45309"
          strokeWidth="1.6"
        />
        {/* Side wings */}
        <rect
          x="4"
          y="19"
          width="5"
          height="16"
          rx="1.5"
          fill="#fcd34d"
          stroke="#b45309"
          strokeWidth="1.4"
        />
        <rect
          x="31"
          y="19"
          width="5"
          height="16"
          rx="1.5"
          fill="#fcd34d"
          stroke="#b45309"
          strokeWidth="1.4"
        />
        {/* Glass windows */}
        <rect x="13" y="15" width="4" height="3.5" rx="0.8" fill="#d97706" />
        <rect x="18" y="15" width="4" height="3.5" rx="0.8" fill="#d97706" />
        <rect x="23" y="15" width="4" height="3.5" rx="0.8" fill="#d97706" />
        <rect x="13" y="21" width="4" height="3.5" rx="0.8" fill="#f59e0b" />
        <rect x="18" y="21" width="4" height="3.5" rx="0.8" fill="#f59e0b" />
        <rect x="23" y="21" width="4" height="3.5" rx="0.8" fill="#f59e0b" />
        {/* Grand entrance */}
        <rect x="17" y="28" width="6" height="7" rx="1.2" fill="#92400e" />
        {/* Sparkle */}
        <path
          d="M34 6L35 8.5L37.5 9.5L35 10.5L34 13L33 10.5L30.5 9.5L33 8.5L34 6Z"
          fill="#f59e0b"
        />
      </svg>
    )
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="stdBody" x1="8" y1="6" x2="32" y2="35">
          <stop offset="0%" stopColor="#eff6ff" />
          <stop offset="100%" stopColor="#bfdbfe" />
        </linearGradient>
      </defs>
      {/* Main office building */}
      <rect
        x="8"
        y="7"
        width="18"
        height="28"
        rx="3"
        fill="url(#stdBody)"
        stroke="#2563eb"
        strokeWidth="1.6"
      />
      {/* Annex */}
      <rect
        x="26"
        y="16"
        width="8"
        height="19"
        rx="2"
        fill="#dbeafe"
        stroke="#2563eb"
        strokeWidth="1.5"
      />
      {/* Windows */}
      <rect x="12" y="11" width="4" height="3.5" rx="0.8" fill="#3b82f6" />
      <rect x="18" y="11" width="4" height="3.5" rx="0.8" fill="#3b82f6" />
      <rect x="12" y="17" width="4" height="3.5" rx="0.8" fill="#60a5fa" />
      <rect x="18" y="17" width="4" height="3.5" rx="0.8" fill="#60a5fa" />
      <rect x="12" y="23" width="4" height="3.5" rx="0.8" fill="#3b82f6" />
      <rect x="18" y="23" width="4" height="3.5" rx="0.8" fill="#3b82f6" />
      <rect x="28.5" y="20" width="3" height="3" rx="0.6" fill="#3b82f6" />
      <rect x="28.5" y="25" width="3" height="3" rx="0.6" fill="#3b82f6" />
      {/* Door */}
      <rect x="14.5" y="29" width="5" height="6" rx="1" fill="#1d4ed8" />
    </svg>
  )
}

export default function LocalWorkspacePage({
  section,
}: {
  section: 'rooms' | 'friends'
}) {
  const { t, locale } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const {
    data,
    persistent,
    incomingRoomInvites: incomingInvites,
    createRoom,
    joinInvitedRoom,
    cancelRoomDelete,
    addFriend,
    renameFriend,
    removeFriend,
    toggleStarFriend,
    toggleStarRoom,
  } = useLocalWorkspace()
  const { user, configured } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const [exitingToRoomId, setExitingToRoomId] = useState<string | null>(null)
  const exitTimerRef = useRef<number | null>(null)
  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current)
      }
    }
  }, [])
  const [action, setAction] = useState<Action | null>(() =>
    section === 'rooms' && searchParams.get('create') === '1'
      ? { type: 'room' }
      : null,
  )
  const [error, setError] = useState('')
  const [roomSearch, setRoomSearch] = useState('')
  const [selectedTier, setSelectedTier] = useState<RoomTier>('office')
  const [invitesOpen, setInvitesOpen] = useState(() => {
    if (section !== 'rooms') return false
    if (searchParams.get('invites') === '1') return true
    try {
      return Boolean(sessionStorage.getItem('workhard-pending-invite'))
    } catch {
      return false
    }
  })
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null)

  // Clear pending-invite flag once invites modal has been triggered
  useEffect(() => {
    if (!invitesOpen) return
    try {
      sessionStorage.removeItem('workhard-pending-invite')
    } catch {
      // ignore
    }
  }, [invitesOpen])

  const handleInviteDecision = async (
    invite: RoomInvite,
    decision: 'accepted' | 'rejected',
  ) => {
    setBusyInviteId(invite.id)
    setError('')
    try {
      if (decision === 'accepted' && user?.uid && configured) {
        const { joinSharedRoom } = await import('./lib/firebase/sharedRooms')
        await joinSharedRoom(invite.roomId, {
          uid: user.uid,
          email: user.email || '',
          nickname:
            data.nickname || user.displayName || user.email || 'Member',
        })
      }
      const { respondRoomInvite } = await import('./lib/firebase/roomInvites')
      await respondRoomInvite(invite.id, decision, user?.uid)
      if (decision === 'accepted') {
        joinInvitedRoom({
          roomId: invite.roomId,
          roomName: invite.roomName,
          roomDescription: invite.roomDescription,
          roomTier: invite.roomTier,
          ownerUid: invite.fromUid,
        })
      }
    } catch {
      setError(
        l(
          'ไม่สามารถเข้าร่วมห้องนี้ได้ (ห้องอาจเต็ม ถูกลบ หรือสิทธิ์หมดอายุแล้ว)',
          'Could not join this Office (it may be full, deleted, or expired).',
        ),
      )
    } finally {
      setBusyInviteId(null)
    }
  }

  const limits = demoLimits[data.plan]
  const ownedActiveRooms = data.rooms.filter(
    (r) => !r.deletedAt && (!r.ownerUid || !user?.uid || r.ownerUid === user.uid),
  )
  const usedOffice = ownedActiveRooms.filter(
    (r) => (r.tier ?? 'office') === 'office',
  ).length
  const usedPremium = ownedActiveRooms.filter(
    (r) => r.tier === 'premium',
  ).length
  const canCreateOffice = usedOffice < limits.officeRooms
  const canCreatePremium = usedPremium < limits.premiumRooms
  const canCreateAnyRoom = canCreateOffice || canCreatePremium

  const { getProfile } = useEmailProfiles(
    data.friends.flatMap((f) => (f.email ? [f.email] : [])),
  )
  const roomRank = (room: (typeof data.rooms)[number]) => {
    if (room.deletedAt) return -1
    const starred = data.starredRoomIds.includes(room.id) ? 1 : 0
    const premium = room.tier === 'premium' ? 1 : 0
    const own = !room.ownerUid || room.ownerUid === user?.uid ? 1 : 0
    return starred * 4 + premium * 2 + own
  }
  const matchingRooms = data.rooms
    .filter((room) =>
      (room.name + ' ' + room.description)
        .toLocaleLowerCase()
        .includes(roomSearch.trim().toLocaleLowerCase()),
    )
    .sort((a, b) => roomRank(b) - roomRank(a))
  const sortedFriendsList = [...data.friends].sort(
    (a, b) => (b.starred ? 1 : 0) - (a.starred ? 1 : 0),
  )
  const roomsFlipRef = useFlipList<HTMLDivElement>(
    matchingRooms.map((r) => r.id).join(','),
    1000,
  )
  const friendsPageFlipRef = useFlipList<HTMLDivElement>(
    sortedFriendsList.map((f) => f.id).join(','),
    1000,
  )
  const open = (next: Action) => {
    setError('')
    if (next.type === 'room') {
      setSelectedTier(canCreateOffice ? 'office' : 'premium')
    }
    setAction(next)
  }
  const close = () => {
    setAction(null)
    setError('')
    if (searchParams.has('create')) setSearchParams({}, { replace: true })
  }
  const title =
    action?.type === 'room'
      ? t('createRoom')
      : action?.type === 'friend'
        ? t('addFriend')
        : action?.type === 'rename'
          ? t('renameFriend')
          : t('removeFriend')

  return (
    <div
      className={section === 'rooms' ? 'content workspace-index' : 'content'}
    >
      <div className="section-heading">
        <div>
          <h1>{t(section === 'rooms' ? 'workZone' : section)}</h1>
          {section === 'rooms' && (
            <div className="office-quota-strip">
              <span className="office-quota-pill">
                <OfficeIcon size={16} />
                <span>Office</span>
                <strong>
                  {usedOffice} / {limits.officeRooms}
                </strong>
              </span>
              <span className="office-quota-pill is-premium">
                <Crown size={13} aria-hidden="true" />
                <span>Premium Office</span>
                <strong>
                  {usedPremium} / {limits.premiumRooms}
                </strong>
              </span>
            </div>
          )}
        </div>
        <div className="workzone-header-actions">
          {section === 'rooms' && (
            <button
              type="button"
              className="office-invites-btn"
              onClick={() => setInvitesOpen(true)}
            >
              <MailOpen size={17} aria-hidden="true" />
              <span>{l('คำเชิญ', 'Invites')}</span>
              {incomingInvites.length > 0 && (
                <span className="office-invites-badge" aria-label="Pending invites">
                  {incomingInvites.length}
                </span>
              )}
            </button>
          )}
          <button
            className="primary-action"
            disabled={section === 'rooms' && !canCreateAnyRoom}
            onClick={() =>
              open({ type: section === 'rooms' ? 'room' : 'friend' })
            }
          >
            {section === 'rooms' ? (
              <Plus size={18} />
            ) : (
              <UserRoundPlus size={18} />
            )}
            {t(section === 'rooms' ? 'createRoom' : 'addFriend')}
          </button>
        </div>
      </div>

      {section === 'rooms' && !canCreateAnyRoom && (
        <p className="form-error">{t('roomLimit')}</p>
      )}
      {error && !action && !invitesOpen && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {!persistent && (
        <p className="form-error" role="alert">
          {t('storageWarning')}
        </p>
      )}

      {section === 'rooms' ? (
        data.rooms.length ? (
          <>
            <div className="room-list-toolbar">
              <label className="room-search">
                <Search size={18} />
                <input
                  value={roomSearch}
                  onChange={(e) => setRoomSearch(e.target.value)}
                  placeholder={t('searchRooms')}
                  aria-label={t('searchRooms')}
                />
              </label>
            </div>
            {matchingRooms.length === 0 && (
              <p role="status">{t('noMatchingRooms')}</p>
            )}
            <div
              className={`office-card-list ${exitingToRoomId ? 'is-exiting-to-room' : ''}`}
              ref={roomsFlipRef}
            >
              {matchingRooms.map((room, roomIndex) => {
                const isPremium = room.tier === 'premium'
                const isOwnRoom = !room.ownerUid || room.ownerUid === user?.uid
                const effectiveOwnerPlan: DemoPlan = isOwnRoom
                  ? data.plan
                  : 'gold'
                const isExpiredPremium = isRoomPremiumExpired(
                  room.tier,
                  effectiveOwnerPlan,
                )
                const activeProjects = room.scene.projects.filter(
                  (p) => !p.archivedAt && !p.deletedAt,
                ).length
                const roomCap = getRoomPeopleLimit(room.tier, effectiveOwnerPlan)
                const projectCap = getRoomProjectLimit(
                  room.tier,
                  effectiveOwnerPlan,
                )
                const inactivity = getRoomInactivityWarning(room)
                const deleteCountdown = getRoomDeleteCountdown(room)
                const isStarredRoom =
                  !deleteCountdown && data.starredRoomIds.includes(room.id)
                return (
                  <div
                    className={`office-card-row ${isStarredRoom ? 'is-starred' : ''} ${exitingToRoomId === room.id ? 'is-selected-exit' : ''}`}
                    key={room.id}
                    data-flip-id={room.id}
                    style={
                      {
                        '--card-i': Math.min(roomIndex, 8),
                      } as CSSProperties
                    }
                  >
                    <div
                      className={`office-left-star-slot ${isStarredRoom && !deleteCountdown ? 'is-open' : ''}`}
                      aria-hidden={!(isStarredRoom && !deleteCountdown)}
                    >
                      <button
                        type="button"
                        className="office-left-star-tab"
                        tabIndex={isStarredRoom && !deleteCountdown ? 0 : -1}
                        aria-label={l('ยกเลิกติดดาว Office', 'Unstar Office')}
                        title={l('คลิกเพื่อเอาดาวออก', 'Click to remove star')}
                        aria-pressed={isStarredRoom}
                        onClick={() => toggleStarRoom(room.id)}
                      >
                        <Star
                          size={18}
                          fill="#f59e0b"
                          stroke="#f59e0b"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                    <article
                      className={`office-card ${isPremium ? (isExpiredPremium ? 'is-expired-premium' : 'is-premium') : 'is-standard'} ${deleteCountdown ? 'is-pending-delete' : ''} ${isStarredRoom ? 'is-starred' : ''}`}
                    >
                      <div className="office-card-icon-col">
                        {isOwnRoom && (
                          <span className="office-owner-tag">Owner</span>
                        )}
                        <div
                          className={`office-card-icon ${isPremium ? (isExpiredPremium ? 'is-expired-premium' : 'is-premium') : ''}`}
                        >
                          <OfficeIcon premium={isPremium && !isExpiredPremium} size={36} />
                        </div>
                      </div>

                      <div className="office-card-body">
                        <div className="office-card-top">
                          <span
                            className={`office-tier-badge ${isPremium ? (isExpiredPremium ? 'is-expired-premium' : 'is-premium') : 'is-standard'}`}
                          >
                            {isPremium ? (
                              <>
                                <Crown size={12} aria-hidden="true" />
                                Premium Office
                              </>
                            ) : (
                              'Office'
                            )}
                          </span>
                          {deleteCountdown && isOwnRoom && (
                            <span className="office-delete-countdown" role="status">
                              {l(
                                `ลบห้องใน ${deleteCountdown.days} วัน ${deleteCountdown.hours} ชม.`,
                                `Deletes in ${deleteCountdown.days}d ${deleteCountdown.hours}h`,
                              )}
                            </span>
                          )}
                        </div>

                        <h2 className="office-card-title">{room.name}</h2>
                        {room.description && (
                          <p className="office-card-desc">{room.description}</p>
                        )}

                        <div className="office-card-stats">
                          <span className="office-stat-chip">
                            <Users size={14} aria-hidden="true" />
                            {l('จำนวนคน', 'People')}:{' '}
                            <b>
                              {room.memberIds.length + 1} / {roomCap}
                            </b>
                          </span>
                          <span className="office-stat-chip">
                            <FolderKanban size={14} aria-hidden="true" />
                            {l('จำนวนโปรเจค', 'Projects')}:{' '}
                            <b>
                              {activeProjects} / {projectCap}
                            </b>
                          </span>
                          {inactivity && !deleteCountdown && (
                            <span className="office-stat-chip is-warn">
                              {l(
                                `ไม่เคลื่อนไหว ${inactivity.daysInactive} วัน`,
                                `Inactive ${inactivity.daysInactive}d`,
                              )}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="office-card-cta">
                        {deleteCountdown ? (
                          isOwnRoom ? (
                            <button
                              type="button"
                              className="office-restore-btn is-primary-slot"
                              onClick={() => {
                                const ok = cancelRoomDelete(room.id)
                                if (!ok) {
                                  setError(
                                    l(
                                      'ไม่สามารถกู้คืนห้องนี้ได้เนื่องจากโควต้าห้องของคุณเต็มแล้ว กรุณาลบห้องอื่นหรืออัปเกรดเป็น Gold Member',
                                      'Cannot restore this room because your active room quota is full. Delete another room or upgrade to Gold Member.',
                                    ),
                                  )
                                } else {
                                  setError('')
                                }
                              }}
                            >
                              {l('ยกเลิกการลบ', 'Cancel delete')}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="office-deleting-disabled-btn"
                              disabled
                              aria-disabled="true"
                            >
                              {l('ห้องกำลังลบ', 'Deleting room')}
                            </button>
                          )
                        ) : (
                          <>
                            {!isStarredRoom && (
                              <button
                                type="button"
                                className="star-toggle-btn is-office"
                                aria-label={l('ติดดาว Office', 'Star Office')}
                                title={l('ติดดาวไว้ด้านบน', 'Pin to top')}
                                aria-pressed={false}
                                onClick={() => toggleStarRoom(room.id)}
                              >
                                <Star
                                  size={16}
                                  fill="none"
                                  stroke="currentColor"
                                  aria-hidden="true"
                                />
                              </button>
                            )}
                            <Link
                              className="enter-office-btn"
                              to={`/rooms/${room.id}`}
                              aria-label={`${t('openRoom')} ${room.name}`}
                              onClick={(e) => {
                                if (
                                  e.metaKey ||
                                  e.ctrlKey ||
                                  e.shiftKey ||
                                  e.altKey ||
                                  import.meta.env.MODE === 'test' ||
                                  window.matchMedia?.(
                                    '(prefers-reduced-motion: reduce)',
                                  ).matches
                                ) {
                                  return
                                }
                                e.preventDefault()
                                if (exitingToRoomId) return
                                setExitingToRoomId(room.id)
                                const totalMs =
                                  Math.min(matchingRooms.length, 8) * 55 + 230
                                exitTimerRef.current = window.setTimeout(() => {
                                  navigate(`/rooms/${room.id}`, {
                                    state: { fromOfficeCascade: true },
                                  })
                                }, totalMs)
                              }}
                            >
                              <span>{l('เข้า Office', 'Enter Office')}</span>
                              <ArrowRight size={17} aria-hidden="true" />
                            </Link>
                          </>
                        )}
                      </div>
                    </article>
                  </div>
                )
              })}
            </div>
          </>
        ) : (
          <div className="empty-card office-empty-card">
            <span className="office-card-icon">
              <OfficeIcon size={34} />
            </span>
            <div>
              <h2>{t('roomEmpty')}</h2>
              <p>{t('roomHelp')}</p>
            </div>
          </div>
        )
      ) : data.friends.length ? (
        <div className="local-list" ref={friendsPageFlipRef}>
          {sortedFriendsList.map((friend) => {
            const profile = getProfile(friend.email, friend.nickname, friend.id)
            return (
              <article
                className={`local-item ${friend.plan === 'gold' ? 'is-gold-friend' : ''} ${friend.starred ? 'is-starred' : ''}`}
                key={friend.id}
                data-flip-id={friend.id}
              >
                <span className="shortcut-icon green">
                  <UserRoundPlus size={21} />
                </span>
                <div className="local-item-copy">
                  <h2>{profile.nickname}</h2>
                  {profile.todayStatus && (
                    <span className="friend-status-line">
                      *{t(profile.todayStatus)}
                    </span>
                  )}
                  <small>{friend.email || friend.id}</small>
                  <PlanBadge plan={friend.plan} />
                </div>
                <button
                  type="button"
                  className={`star-toggle-btn ${friend.starred ? 'is-starred' : ''}`}
                  aria-label={
                    friend.starred
                      ? l('ยกเลิกติดดาวเพื่อน', 'Unstar friend')
                      : l('ติดดาวเพื่อน', 'Star friend')
                  }
                  aria-pressed={Boolean(friend.starred)}
                  onClick={() => toggleStarFriend(friend.id)}
                >
                  <Star
                    size={16}
                    fill={friend.starred ? '#f59e0b' : 'none'}
                    stroke={friend.starred ? '#f59e0b' : 'currentColor'}
                    aria-hidden="true"
                  />
                </button>
                <button
                  className="icon-button"
                  aria-label={t('renameFriend')}
                  onClick={() => open({ type: 'rename', ...friend })}
                >
                  <Pencil size={16} />
                </button>
                <button
                  className="icon-button"
                  aria-label={t('removeFriend')}
                  onClick={() => open({ type: 'remove', ...friend })}
                >
                  <Trash2 size={16} />
                </button>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="empty-card">
          <span className="empty-icon green">
            <UserRoundPlus size={23} />
          </span>
          <div>
            <h2>{t('friendEmpty')}</h2>
            <p>{t('friendHelp')}</p>
          </div>
        </div>
      )}

      {action && (
        <Modal title={title} onClose={close}>
          {action.type === 'remove' ? (
            <>
              <p>{t('removeConfirm')}</p>
              <div className="form-actions">
                <button onClick={close}>{t('cancel')}</button>
                <button
                  className="danger-action"
                  onClick={() => {
                    removeFriend(action.id)
                    close()
                  }}
                >
                  {t('removeFriend')}
                </button>
              </div>
            </>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault()
                const form = new FormData(event.currentTarget)
                const name = String(form.get('name') ?? '').trim()
                const id = String(form.get('id') ?? '')
                  .trim()
                  .toUpperCase()
                if (!name || (action.type === 'friend' && !id)) {
                  setError(t('required'))
                  return
                }
                if (action.type === 'friend' && !/^WH-[A-F0-9]{16}$/.test(id)) {
                  setError(t('invalidId'))
                  return
                }
                if (
                  action.type === 'room' &&
                  !createRoom(
                    name,
                    String(form.get('description') ?? '').trim(),
                    selectedTier,
                  )
                ) {
                  setError(t('roomLimit'))
                  return
                }
                const plan: DemoPlan =
                  form.get('plan') === 'gold' ? 'gold' : 'member'
                if (
                  action.type === 'friend' &&
                  !addFriend(
                    id,
                    name,
                    plan,
                    String(form.get('email') ?? '').trim() || undefined,
                  )
                ) {
                  setError(t('invalidFriend'))
                  return
                }
                if (action.type === 'rename')
                  renameFriend(action.id, name, plan)
                close()
              }}
            >
              {action.type === 'room' && (
                <div className="create-office-tier-section">
                  <div className="create-office-quota-header">
                    <span>{l('เลือกประเภท Office & โควต้าคงเหลือ', 'Choose Office Type & Quota')}</span>
                  </div>
                  <div className="create-office-tier-grid">
                    <button
                      type="button"
                      className={`tier-pick-card ${selectedTier === 'office' ? 'is-selected' : ''}`}
                      disabled={!canCreateOffice}
                      onClick={() => setSelectedTier('office')}
                    >
                      <span className="tier-pick-icon">
                        <OfficeIcon size={28} />
                      </span>
                      <div className="tier-pick-text">
                        <strong>Office</strong>
                        <small>
                          {l('โควต้า', 'Quota')}: {usedOffice} /{' '}
                          {limits.officeRooms}
                        </small>
                      </div>
                      {!canCreateOffice && (
                        <span className="tier-pick-tag is-full">
                          {l('เต็มแล้ว', 'Full')}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      className={`tier-pick-card is-premium ${selectedTier === 'premium' ? 'is-selected' : ''}`}
                      disabled={!canCreatePremium}
                      onClick={() => setSelectedTier('premium')}
                    >
                      <span className="tier-pick-icon is-premium">
                        <OfficeIcon premium size={28} />
                      </span>
                      <div className="tier-pick-text">
                        <strong>
                          <Sparkles size={12} aria-hidden="true" /> Premium Office
                        </strong>
                        <small>
                          {l('โควต้า', 'Quota')}: {usedPremium} /{' '}
                          {limits.premiumRooms}
                        </small>
                      </div>
                      {data.plan !== 'gold' ? (
                        <span className="tier-pick-tag is-gold-lock">
                          <Lock size={11} aria-hidden="true" /> Gold
                        </span>
                      ) : !canCreatePremium ? (
                        <span className="tier-pick-tag is-full">
                          {l('เต็มแล้ว', 'Full')}
                        </span>
                      ) : null}
                    </button>
                  </div>
                </div>
              )}

              {action.type === 'friend' && (
                <>
                  <label>
                    {t('friendId')}
                    <input name="id" required maxLength={40} />
                  </label>
                  <label>
                    {t('email')}
                    <input
                      name="email"
                      type="email"
                      placeholder="friend@example.com"
                      maxLength={120}
                    />
                  </label>
                </>
              )}
              <label>
                {t(action.type === 'room' ? 'roomName' : 'nickname')}
                <input
                  name="name"
                  required
                  maxLength={80}
                  placeholder={
                    action.type === 'room'
                      ? l('ระบุชื่อห้องทำงานของคุณ...', 'Enter office name...')
                      : undefined
                  }
                  defaultValue={action.type === 'rename' ? action.nickname : ''}
                />
              </label>
              {action.type === 'room' && (
                <label>
                  {t('roomDescription')}
                  <textarea
                    name="description"
                    maxLength={240}
                    rows={3}
                    placeholder={l(
                      'ระบุรายละเอียดสั้นๆ ของห้องทำงานนี้...',
                      'Brief description of this office...',
                    )}
                  />
                </label>
              )}
              {(action.type === 'friend' || action.type === 'rename') && (
                <label>
                  {t('plan')}
                  <select
                    name="plan"
                    defaultValue={
                      action.type === 'rename' ? action.plan : 'member'
                    }
                  >
                    <option value="member">{t('memberPlan')}</option>
                    <option value="gold">{t('goldPlan')}</option>
                  </select>
                </label>
              )}
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <div className="form-actions">
                <button type="button" onClick={close}>
                  {t('cancel')}
                </button>
                <button className="primary-action" type="submit">
                  {t('save')}
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}

      {invitesOpen && (
        <Modal
          title={l('คำเชิญเข้า Office', 'Office Invitations')}
          onClose={() => {
            setError('')
            setInvitesOpen(false)
          }}
        >
          <div className="office-invites-modal">
            {error && (
              <p className="form-error" role="alert" style={{ margin: '0 0 10px' }}>
                {error}
              </p>
            )}
            {incomingInvites.length ? (
              incomingInvites.map((invite) => {
                const isPrem = invite.roomTier === 'premium'
                const busy = busyInviteId === invite.id
                return (
                  <article
                    className={`office-invite-card ${isPrem ? 'is-premium' : ''}`}
                    key={invite.id}
                  >
                    <div className="office-invite-top">
                      <span
                        className={`office-tier-badge ${isPrem ? 'is-premium' : 'is-standard'}`}
                      >
                        {isPrem ? (
                          <>
                            <Crown size={11} aria-hidden="true" />
                            Premium Office
                          </>
                        ) : (
                          'Office'
                        )}
                      </span>
                    </div>
                    <h3>{invite.roomName}</h3>
                    {invite.roomDescription && <p>{invite.roomDescription}</p>}
                    <small className="office-invite-from">
                      {l('เชิญโดย', 'Invited by')}: {invite.fromNickname} (
                      {invite.fromEmail})
                    </small>
                    <div className="office-invite-actions">
                      <button
                        type="button"
                        className="office-invite-accept"
                        disabled={busy}
                        onClick={() =>
                          void handleInviteDecision(invite, 'accepted')
                        }
                      >
                        <Check size={15} aria-hidden="true" />
                        {l('ยอมรับ', 'Accept')}
                      </button>
                      <button
                        type="button"
                        className="office-invite-decline"
                        disabled={busy}
                        onClick={() =>
                          void handleInviteDecision(invite, 'rejected')
                        }
                      >
                        <X size={15} aria-hidden="true" />
                        {l('ปฏิเสธ', 'Decline')}
                      </button>
                    </div>
                  </article>
                )
              })
            ) : (
              <div className="office-invites-empty">
                <MailOpen size={28} aria-hidden="true" />
                <p>
                  {l('ยังไม่มีคำเชิญเข้า Office ในขณะนี้', 'No pending Office invitations')}
                </p>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
