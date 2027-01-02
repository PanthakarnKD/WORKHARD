import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Clock3,
  Crown,
  FolderKanban,
  History,
  Layers,
  LogOut,
  Pencil,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
  Trash2,
  UserMinus,
  Users,
  ListTodo,
  UserPlus,
  X,
} from 'lucide-react'
import { useLocale } from './locale'
import {
  demoLimits,
  getRoomDeleteCountdown,
  getRoomInactivityWarning,
  getRoomPeopleLimit,
  getRoomProcessLimit,
  getRoomProjectLimit,
  isRoomPremiumActive,
  isRoomPremiumExpired,
  useLocalWorkspace,
  type DemoPlan,
} from './localWorkspace'
import { canUseProjectTemplates } from './projectTemplates'
import { useAuth } from './authContext'
import { useEmailProfiles } from './useEmailNicknames'
import type { OfficeRole } from './lib/firebase/sharedRooms'
import type { RoomScene } from './roomScene'
import Modal from './Modal'
import RoomInviteModal from './RoomInviteModal'
import RoomProjects from './RoomProjects'
import RoomCalendar from './RoomCalendar'

const GoldStoreModal = lazy(() => import('./GoldStoreModal'))

type Room = ReturnType<typeof useLocalWorkspace>['data']['rooms'][number]

export default function RoomPage() {
  const { roomId } = useParams()
  const { data } = useLocalWorkspace()
  const { t } = useLocale()
  const room = data.rooms.find((entry) => entry.id === roomId)
  if (!room)
    return (
      <div className="content">
        <h1>{t('roomMissing')}</h1>
        <Link to="/rooms">{t('rooms')}</Link>
      </div>
    )
  return <RoomInterior key={room.id} room={room} />
}

function RoomInterior({ room }: { room: Room }) {
  const { t, locale } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const navigate = useNavigate()
  const {
    data,
    sharedRoomsById,
    updateRoomScene,
    patchRoomProcess,
    updateRoomInfo,
    leaveRoom,
    kickRoomMember,
    touchRoomActivity,
    scheduleRoomDelete,
    cancelRoomDelete,
    upgradeRoomToPremium,
    saveRoomTemplates,
  } = useLocalWorkspace()
  const { user, configured } = useAuth()
  const [historyOpen, setHistoryOpen] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [rosterOpen, setRosterOpen] = useState(false)
  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const [upgradeError, setUpgradeError] = useState('')
  const [goldStoreOpen, setGoldStoreOpen] = useState(false)
  const [editRoomOpen, setEditRoomOpen] = useState(false)
  const [editName, setEditName] = useState(room.name)
  const [editDesc, setEditDesc] = useState(room.description)
  const [editingRoomName, setEditingRoomName] = useState(false)
  const [editingRoomDesc, setEditingRoomDesc] = useState(false)
  const [renameNow, setRenameNow] = useState(Date.now)
  const [lastRenameAt, setLastRenameAt] = useState<number>(() => {
    try {
      const saved = Number(
        localStorage.getItem(`workhard-room-rename-at:${room.id}`) || '0',
      )
      return Number.isFinite(saved) && saved > 0 ? saved : 0
    } catch {
      return 0
    }
  })

  useEffect(() => {
    if (!editRoomOpen) return
    const timer = window.setInterval(() => setRenameNow(Date.now()), 30000)
    return () => window.clearInterval(timer)
  }, [editRoomOpen])

  const RENAME_COOLDOWN_MS = 24 * 60 * 60 * 1000
  const renameRemainingMs = Math.max(
    0,
    lastRenameAt + RENAME_COOLDOWN_MS - renameNow,
  )
  const isRenameLocked = renameRemainingMs > 0
  const renameTotalMins = Math.min(
    23 * 60 + 59,
    Math.max(1, Math.floor(renameRemainingMs / 60_000)),
  )
  const renameRemainingHours = Math.floor(renameTotalMins / 60)
  const renameRemainingMins = renameTotalMins % 60
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false)
  const [kickTarget, setKickTarget] = useState<{ id: string; name: string } | null>(null)
  const [cancelQuotaMsg, setCancelQuotaMsg] = useState('')
  const sharedMeta = sharedRoomsById[room.id] ?? null
  const [subProjects, setSubProjects] = useState<RoomScene['projects'] | null>(
    null,
  )
  const scene: RoomScene = subProjects
    ? { ...room.scene, projects: subProjects }
    : room.scene
  const inactivity = getRoomInactivityWarning(room)
  const deleteCountdown = getRoomDeleteCountdown(room)
  const isOwnRoom = !user?.uid
    ? true
    : sharedMeta
      ? sharedMeta.ownerUid === user.uid
      : !room.ownerUid || room.ownerUid === user.uid
  const myRole: OfficeRole = isOwnRoom
    ? 'owner'
    : sharedMeta
      ? (sharedMeta.memberRoles[user?.uid ?? ''] ?? 'member')
      : 'member'
  const canManageProjects = myRole === 'owner' || myRole === 'manager'
  const canEditRoom = myRole === 'owner'
  const isPremium = room.tier === 'premium'
  const members = sharedMeta
    ? sharedMeta.memberUids
      .filter((mUid) => mUid !== sharedMeta.ownerUid)
      .map((mUid) => {
        const info = sharedMeta.members[mUid]
        const friend = data.friends.find((f) => f.id === mUid)
        return {
          id: mUid,
          nickname: info?.nickname || friend?.nickname || info?.email || mUid,
          email: info?.email || friend?.email,
          plan: friend?.plan ?? ('member' as DemoPlan),
        }
      })
    : data.friends.filter((friend) => room.memberIds.includes(friend.id))
  const ownerEmailForProfile =
    sharedMeta && sharedMeta.ownerUid !== user?.uid
      ? sharedMeta.ownerEmail
      : ''
  const { getProfile } = useEmailProfiles([
    ...members.flatMap((friend) => (friend.email ? [friend.email] : [])),
    ...(ownerEmailForProfile ? [ownerEmailForProfile] : []),
  ])
  const ownerPlan: DemoPlan =
    isOwnRoom
      ? data.plan
      : sharedMeta
        ? getProfile(
          sharedMeta.ownerEmail,
          sharedMeta.ownerNickname,
          sharedMeta.ownerUid,
        ).plan
        : 'member'
  const isExpiredPremium = isRoomPremiumExpired(room.tier, ownerPlan)
  const isActivePremium = isRoomPremiumActive(room.tier, ownerPlan)
  const canUseTemplates = canUseProjectTemplates({
    scope: 'room',
    userPlan: data.plan,
    roomIsActivePremium: isActivePremium,
  })
  const roomTemplates = sharedMeta?.templates ?? room.templates ?? []
  const roomCap = getRoomPeopleLimit(room.tier, ownerPlan)
  const maxProjects = getRoomProjectLimit(room.tier, ownerPlan)
  const maxProcesses = getRoomProcessLimit(room.tier, ownerPlan)

  // Reuse sharedRoomsById from LocalWorkspaceProvider (no duplicate room onSnapshot!)
  // and subscribe ONLY to the active room's scalable projects subcollection.
  useEffect(() => {
    if (!user?.uid || !configured) return
    let active = true
    let unsubProjects: (() => void) | null = null
    import('./lib/firebase/sharedRooms')
      .then(({ subscribeRoomProjects, publishSharedRoom }) => {
        if (!active) return
        if (
          !sharedMeta &&
          (!room.ownerUid || room.ownerUid === user.uid) &&
          (room.scene.projects.length > 0 || room.memberIds.length > 0)
        ) {
          publishSharedRoom({
            id: room.id,
            name: room.name,
            description: room.description,
            tier: room.tier === 'premium' ? 'premium' : 'office',
            ownerUid: user.uid,
            ownerEmail: user.email || '',
            ownerNickname:
              data.nickname || user.displayName || user.email || 'Host',
            scene: room.scene,
          }).catch(() => { })
        }
        unsubProjects = subscribeRoomProjects(room.id, (list) => {
          if (active) setSubProjects(list)
        })
      })
      .catch(() => { })
    return () => {
      active = false
      unsubProjects?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.id, user?.uid, configured])

  const ownerLive =
    sharedMeta && !isOwnRoom
      ? getProfile(
        sharedMeta.ownerEmail,
        sharedMeta.ownerNickname,
        sharedMeta.ownerUid,
      )
      : null
  const people = [
    sharedMeta && !isOwnRoom
      ? {
        id: sharedMeta.ownerUid,
        name: ownerLive?.nickname || sharedMeta.ownerNickname || t('owner'),
        email: sharedMeta.ownerEmail,
        gender: ownerLive?.gender ?? ('male' as const),
        outfit: ownerLive?.outfit ?? data.outfit,
      }
      : {
        id: 'owner',
        name: data.nickname || user?.displayName || t('owner'),
        email: user?.email ?? '',
        gender: data.gender,
        outfit: data.outfit,
      },
    ...members.map((friend) => {
      const isMe = Boolean(user?.uid) && friend.id === user?.uid
      if (isMe) {
        return {
          id: friend.id,
          name: data.nickname || user?.displayName || friend.nickname,
          email: user?.email ?? friend.email ?? '',
          gender: data.gender,
          outfit: data.outfit,
        }
      }
      const live = getProfile(friend.email, friend.nickname, friend.id)
      return {
        id: friend.id,
        name: live.nickname,
        email: friend.email ?? '',
        gender: live.gender,
        outfit: live.outfit,
      }
    }),
  ]
  const commit = (next: RoomScene) => updateRoomScene(room.id, next)

  // Block non-owners from entering a room that is scheduled for deletion (even via direct URL)
  if (deleteCountdown && !isOwnRoom) {
    return (
      <div className="content room-page">
        <Link to="/rooms" className="room-back">
          <ArrowLeft size={17} />
          {t('rooms')}
        </Link>
        <section className="room-deleting-blocked-card" role="status">
          <h1>{room.name}</h1>
          <p>
            {l(
              'ห้องนี้กำลังอยู่ในขั้นตอนการลบโดยเจ้าของห้อง จึงไม่สามารถเข้าใช้งานได้',
              'This Office is currently being deleted by its owner and cannot be accessed.',
            )}
          </p>
          <Link to="/rooms" className="primary-action">
            {l('กลับไปหน้า Office zone', 'Back to Office zone')}
          </Link>
        </section>
      </div>
    )
  }

  return (
    <div className={`content room-page room-enter-stagger ${deleteCountdown ? 'is-pending-delete' : ''}`}>
      <Link to="/rooms" className="room-back">
        <ArrowLeft size={17} />
        {t('rooms')}
      </Link>
      <header
        className={`room-hero-card ${isPremium ? (isExpiredPremium ? 'is-expired-premium' : 'is-premium') : ''}`}
      >
        <div className="room-hero-info">
          <div className="room-hero-badges">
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
            <span className="room-hero-cap">
              <Users size={13} aria-hidden="true" />
              {members.length + 1} / {roomCap} {l('คน', 'people')}
            </span>
            <span className={`room-role-badge is-${myRole}`}>
              <Shield size={12} aria-hidden="true" />
              {myRole === 'owner'
                ? 'Owner'
                : myRole === 'manager'
                  ? 'Manager'
                  : 'Member'}
            </span>
          </div>
          <h1>{room.name}</h1>
          {room.description && (
            <p className="room-hero-desc">{room.description}</p>
          )}
        </div>
        <div className="room-header-actions">
          {canEditRoom && !isPremium && !deleteCountdown && (
            <button
              type="button"
              className="room-history-button"
              style={{
                background: 'linear-gradient(135deg, #fef3c7, #fde68a)',
                borderColor: '#f59e0b',
                color: '#92400e',
                fontWeight: 800,
              }}
              onClick={() => {
                if (data.plan !== 'gold') {
                  setGoldStoreOpen(true)
                  return
                }
                setUpgradeError('')
                setUpgradeOpen(true)
              }}
            >
              <Crown size={16} /> {l('อัปเกรด', 'Upgrade')}
            </button>
          )}
          <div className="room-roster-anchor">
            <button
              type="button"
              className={`room-history-button ${rosterOpen ? 'is-active' : ''}`}
              aria-expanded={rosterOpen}
              aria-controls="room-roster-popover"
              onClick={() => setRosterOpen(!rosterOpen)}
            >
              <Users size={17} /> {l('รายชื่อ', 'Members')} ({people.length}/
              {roomCap})
            </button>
            {rosterOpen && (
              <div
                id="room-roster-popover"
                className="room-roster-popover"
                role="dialog"
                aria-label={l('รายชื่อและสิทธิ์ในห้อง', 'Members & Permissions')}
              >
                <button
                  type="button"
                  className="icon-button room-roster-close-outer"
                  onClick={() => setRosterOpen(false)}
                  aria-label={l('ปิดรายชื่อ', 'Close members')}
                >
                  <X size={16} />
                </button>
                <div className="room-roster-head">
                  <h3>
                    <Users size={15} aria-hidden="true" />
                    {l('รายชื่อและสิทธิ์ในห้อง', 'Members & Permissions')} (
                    {people.length}/{roomCap})
                  </h3>
                  {canManageProjects && (
                    <button
                      type="button"
                      className="room-invite-button room-roster-invite-btn"
                      onClick={() => {
                        setRosterOpen(false)
                        setInviteOpen(true)
                      }}
                    >
                      <UserPlus size={15} aria-hidden="true" />
                      {l('เชิญคน', 'Invite')}
                    </button>
                  )}
                </div>
                <div className="room-roster-list">
                  {people.map((person, idx) => {
                    const live = getProfile(person.email, person.name, person.id)
                    const isOwnerRow =
                      person.id === 'owner' ||
                      (Boolean(sharedMeta?.ownerUid) &&
                        person.id === sharedMeta?.ownerUid)
                    const isManager =
                      isOwnerRow ||
                      sharedMeta?.memberRoles[person.id] === 'manager'
                    const statusText = live.todayStatus
                      ? t(live.todayStatus)
                      : t('working')
                    const isLeave =
                      live.todayStatus === 'vacation' ||
                      live.todayStatus === 'sickLeave' ||
                      live.todayStatus === 'personalLeave'
                    return (
                      <div className="room-roster-row" key={person.id}>
                        <div className="room-roster-main">
                          <span className="room-roster-num">{idx + 1}.</span>
                          <div className="room-roster-name">
                            <strong>{live.nickname}</strong>
                            <small>
                              {isOwnerRow
                                ? l('เจ้าของห้อง', 'Owner')
                                : isManager
                                  ? l('จัดการโปรเจค', 'Project Manager')
                                  : l('ผู้ใช้งาน', 'User')}
                            </small>
                          </div>
                        </div>
                        <div className="room-roster-mid">
                          {!isOwnerRow && myRole === 'owner' ? (
                            <label className="room-roster-perm-check">
                              <input
                                type="checkbox"
                                checked={isManager}
                                onChange={(e) => {
                                  const nextRole = e.target.checked
                                    ? 'manager'
                                    : 'member'
                                  if (sharedMeta) {
                                    import('./lib/firebase/sharedRooms')
                                      .then(({ updateRoomMemberRole }) =>
                                        updateRoomMemberRole(
                                          room.id,
                                          person.id,
                                          nextRole,
                                        ),
                                      )
                                      .catch(() => { })
                                  }
                                }}
                              />
                              <span>
                                {l('จัดการโปรเจค', 'Manage projects')}
                              </span>
                            </label>
                          ) : (
                            <span />
                          )}
                        </div>
                        <div className="room-roster-end">
                          <span
                            className={`room-roster-status ${isLeave ? 'is-leave' : ''}`}
                          >
                            {l('สถานะ', 'Status')}: <b>{statusText}</b>
                          </span>
                          {!isOwnerRow && myRole === 'owner' && (
                            <button
                              type="button"
                              className="icon-button room-roster-kick-btn"
                              title={l('นำออกจากห้อง', 'Remove from room')}
                              aria-label={l('นำออกจากห้อง', 'Remove from room')}
                              onClick={() =>
                                setKickTarget({
                                  id: person.id,
                                  name: live.nickname,
                                })
                              }
                            >
                              <UserMinus size={14} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            className="room-history-button"
            aria-expanded={historyOpen}
            aria-controls="room-project-history"
            onClick={() => setHistoryOpen(!historyOpen)}
          >
            <History size={17} /> {t('projectHistory')}
          </button>
          {canEditRoom && !deleteCountdown && (
            <button
              type="button"
              className="room-history-button"
              onClick={() => {
                setEditName(room.name)
                setEditDesc(room.description)
                setEditingRoomName(false)
                setEditingRoomDesc(false)
                setRenameNow(Date.now())
                setEditRoomOpen(true)
              }}
            >
              <Settings size={15} /> {l('จัดการห้อง', 'Manage room')}
            </button>
          )}
          {!canEditRoom && (
            <button
              type="button"
              className="room-delete-button"
              onClick={() => setConfirmLeaveOpen(true)}
            >
              <LogOut size={16} />
              {l('ออกจากห้อง', 'Leave room')}
            </button>
          )}
        </div>
      </header>
      {deleteCountdown && (
        <div className="room-delete-banner" role="alert">
          <Trash2 size={18} aria-hidden="true" />
          <div>
            <strong>
              {l(
                `ห้องนี้กำลังจะถูกลบถาวรในอีก ${deleteCountdown.days} วัน ${deleteCountdown.hours} ชม.`,
                `This room will be permanently deleted in ${deleteCountdown.days}d ${deleteCountdown.hours}h`,
              )}
            </strong>
            <small>
              {l(
                'หากเปลี่ยนใจสามารถกดยกเลิกการลบได้ตลอดเวลาก่อนครบ 7 วัน',
                'You can cancel deletion anytime before the 7-day countdown ends.',
              )}
            </small>
          </div>
          {canEditRoom && (
            <button
              type="button"
              onClick={() => {
                const ok = cancelRoomDelete(room.id)
                if (!ok) {
                  setCancelQuotaMsg(
                    l(
                      'ไม่สามารถกู้คืนห้องนี้ได้เนื่องจากโควต้าห้องของคุณเต็มแล้ว กรุณาลบห้องอื่นหรืออัปเกรดเป็น Gold Member',
                      'Cannot restore this room because your active room quota is full. Delete another room or upgrade to Gold Member.',
                    ),
                  )
                } else {
                  setCancelQuotaMsg('')
                }
              }}
            >
              <RotateCcw size={14} aria-hidden="true" />{' '}
              {l('ยกเลิกการลบ', 'Cancel delete')}
            </button>
          )}
        </div>
      )}
      {cancelQuotaMsg && (
        <p className="form-error" role="alert" style={{ margin: '0 0 12px' }}>
          {cancelQuotaMsg}
        </p>
      )}
      {inactivity && (
        <div className="room-inactivity-banner" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>
              {l(
                `แจ้งเตือน: ห้องนี้ไม่มีความเคลื่อนไหว ${inactivity.daysInactive} วัน`,
                `Notice: This Office has been inactive for ${inactivity.daysInactive} days`,
              )}
            </strong>
            <small>
              {l(
                'กดยืนยันการใช้งานหรือเชิญสมาชิกเพิ่มเพื่ออัปเดตสถานะความเคลื่อนไหวของห้อง',
                'Click Keep active or invite members to mark this workspace as active.',
              )}
            </small>
          </div>
          <button
            type="button"
            onClick={() => touchRoomActivity(room.id)}
          >
            {l('ยืนยันยังใช้งาน', 'Keep active')}
          </button>
        </div>
      )}
      <RoomCalendar roomName={room.name} scene={scene} people={people} />
      <RoomProjects
        projects={scene.projects}
        people={people}
        historyOpen={historyOpen}
        onCloseHistory={() => setHistoryOpen(false)}
        canManage={canManageProjects}
        isOwner={myRole === 'owner'}
        maxProjects={maxProjects}
        maxProcesses={maxProcesses}
        isExpiredPremium={isExpiredPremium}
        templates={roomTemplates}
        canUseTemplates={canUseTemplates}
        onSaveTemplates={(next) => saveRoomTemplates(room.id, next)}
        onRequestUpgrade={() => {
          if (canEditRoom && data.plan === 'gold' && !isPremium) {
            setUpgradeError('')
            setUpgradeOpen(true)
          } else {
            setGoldStoreOpen(true)
          }
        }}
        currentUserEmail={user?.email ?? ''}
        currentUserUid={user?.uid ?? ''}
        onDeleteProject={(projectId) => {
          if (user?.uid && configured) {
            import('./lib/firebase/sharedRooms')
              .then(({ deleteRoomProject }) =>
                deleteRoomProject(room.id, projectId),
              )
              .catch(() => {
                window.dispatchEvent(
                  new CustomEvent('workhard:toast', {
                    detail: {
                      kind: 'error',
                      message: l(
                        'ลบโปรเจกต์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
                        'Failed to delete project. Please try again.',
                      ),
                    },
                  }),
                )
              })
          }
        }}
        onPatchProcess={(projectId, next) => {
          const prevProj = (subProjects ?? scene.projects).find(
            (proj) => proj.id === projectId,
          )
          const prevProc = prevProj?.processes.find((p) => p.id === next.id)
          setSubProjects((prev) =>
            (prev ?? scene.projects).map((proj) =>
              proj.id === projectId
                ? {
                  ...proj,
                  processes: proj.processes.map((p) =>
                    p.id === next.id ? next : p,
                  ),
                }
                : proj,
            ),
          )
          void patchRoomProcess(room.id, projectId, next.id, () => next)
          if (user?.uid && configured && sharedMeta && prevProc) {
            const statusChanged =
              prevProc.status !== next.status ||
              prevProc.completed !== next.completed
            const commentAdded =
              (next.updates?.length ?? 0) > (prevProc.updates?.length ?? 0)
            if (statusChanged || commentAdded) {
              const recipientUids = new Set<string>()
              if (sharedMeta.ownerUid && sharedMeta.ownerUid !== user.uid) {
                recipientUids.add(sharedMeta.ownerUid)
              }
              if (
                next.assigneeId &&
                next.assigneeId !== 'owner' &&
                next.assigneeId !== user.uid &&
                sharedMeta.memberUids.includes(next.assigneeId)
              ) {
                recipientUids.add(next.assigneeId)
              }
              const actorName =
                data.nickname || user.displayName || user.email || 'Member'
              const latestComment = commentAdded
                ? next.updates[next.updates.length - 1]?.text ?? ''
                : ''
              const title = commentAdded
                ? l(
                    `คอมเมนต์ใหม่ใน "${next.name}"`,
                    `New comment on "${next.name}"`,
                  )
                : next.completed
                  ? l(
                      `ขั้นตอน "${next.name}" เสร็จแล้ว`,
                      `Step "${next.name}" completed`,
                    )
                  : l(
                      `อัปเดตสถานะ "${next.name}"`,
                      `Updated status on "${next.name}"`,
                    )
              const body = commentAdded
                ? latestComment.slice(0, 200)
                : `${room.name} · ${prevProj?.name ?? ''}`
              if (recipientUids.size > 0) {
                import('./lib/firebase/notifications')
                  .then(({ sendTaskNotification }) =>
                    Promise.all(
                      Array.from(recipientUids).map((toUid) =>
                        sendTaskNotification({
                          toUid,
                          fromUid: user.uid,
                          fromName: actorName,
                          roomId: room.id,
                          roomName: room.name,
                          title,
                          body,
                        }),
                      ),
                    ),
                  )
                  .catch(() => {})
              }
            }
          }
        }}
        onChange={(projects, changedProject) => {
          const isNewProject =
            Boolean(changedProject) &&
            !scene.projects.some((p) => p.id === changedProject?.id)
          setSubProjects(projects)
          if (isNewProject && changedProject && user?.uid && configured) {
            // Update local cache without duplicating Firestore write, then enforce quota via server Worker API
            updateRoomScene(room.id, { ...scene, projects }, { skipProjectWrite: true })
            import('./lib/serverApi')
              .then(({ createRoomProjectViaServer }) =>
                createRoomProjectViaServer(
                  room.id,
                  JSON.parse(JSON.stringify(changedProject)) as Record<
                    string,
                    unknown
                  >,
                ),
              )
              .then((res) => {
                if (res.ok) return
                if (res.networkUnavailable) {
                  return import('./lib/firebase/sharedRooms').then(
                    ({ saveRoomProject }) =>
                      saveRoomProject(room.id, changedProject),
                  )
                }
                setSubProjects(scene.projects)
                window.dispatchEvent(
                  new CustomEvent('workhard:toast', {
                    detail: {
                      kind: 'error',
                      message:
                        res.code === 'QUOTA_EXCEEDED'
                          ? l(
                              'สร้างโปรเจกต์ครบโควต้าห้องแล้ว',
                              'Room project quota reached.',
                            )
                          : l(
                              'ไม่สามารถสร้างโปรเจกต์ได้ กรุณาลองใหม่',
                              'Could not create project. Please try again.',
                            ),
                    },
                  }),
                )
              })
              .catch(() => {})
            return
          }
          // Single write path via updateRoomScene (eliminates duplicate saveRoomProject + N-member room fan-out!)
          commit({ ...scene, projects })
        }}
      />
      {scene.tasks.length > 0 && (
        <div className="room-detail-grid">
          <section className="room-detail-card">
            <h2>
              <ListTodo size={19} />
              {t('roomTasks')}
            </h2>
            {scene.tasks.map((task) => (
              <label className="room-person" key={task.id}>
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={(event) =>
                    commit({
                      ...scene,
                      tasks: scene.tasks.map((item) =>
                        item.id === task.id
                          ? { ...item, completed: event.target.checked }
                          : item,
                      ),
                    })
                  }
                />
                <span>{task.title}</span>
                <small>
                  {people.find((person) => person.id === task.assignee)?.name ??
                    t('unassigned')}
                </small>
              </label>
            ))}
          </section>
        </div>
      )}
      {inviteOpen && (
        <RoomInviteModal
          room={room}
          ownerPlan={ownerPlan}
          onClose={() => setInviteOpen(false)}
        />
      )}
      {upgradeOpen && (() => {
        const usedPremiumRooms = data.rooms.filter(
          (r) =>
            r.tier === 'premium' &&
            !r.deletedAt &&
            (!r.ownerUid || !user?.uid || r.ownerUid === user.uid),
        ).length
        const maxPremiumRooms = demoLimits.gold.premiumRooms
        return (
        <Modal
          title={l('อัปเกรดเป็น Premium Office', 'Upgrade to Premium Office')}
          onClose={() => setUpgradeOpen(false)}
        >
          <div className="upgrade-office-modal">
            {/* Hero Inspirational Banner */}
            <div className="upgrade-office-hero">
              <div className="upgrade-office-hero-top">
                <span className="upgrade-office-pill">
                  <Crown size={13} aria-hidden="true" />
                  PREMIUM OFFICE
                </span>
                <span className="upgrade-office-room-tag">
                  {room.name}
                </span>
              </div>
              <h3>
                {l(
                  'ยกระดับ Office เพื่อที่ทำงานที่ดีกว่าและทีมที่โตไม่หยุด',
                  'Elevate your Office for a better, limitless workplace',
                )}
              </h3>
              <p>
                {l(
                  '“ทีมที่ยอดเยี่ยมคู่ควรกับพื้นที่ทำงานที่ไร้ข้อจำกัด — รวมคนได้มากขึ้น วางแผนได้ลึกกว่า และปิดทุกโปรเจกต์ได้ไวกว่าเดิม”',
                  '“Great teams deserve a limitless workspace — bring more people together, plan deeper, and ship faster.”',
                )}
              </p>
            </div>

            {/* Visual Before -> After Perks Grid */}
            <div className="upgrade-office-grid">
              <div className="upgrade-perk-card">
                <span className="upgrade-perk-icon is-blue" aria-hidden="true">
                  <Users size={17} />
                </span>
                <div className="upgrade-perk-body">
                  <small>{l('สมาชิกในห้อง', 'Team capacity')}</small>
                  <div className="upgrade-perk-metric">
                    <span className="is-old">5</span>
                    <span className="is-arrow">→</span>
                    <strong>{l('35 คน', '35 people')}</strong>
                    <span className="upgrade-perk-mult">×7</span>
                  </div>
                  <p>{l('รองรับทีมใหญ่และหลายแผนกทำงานพร้อมกันได้ลื่นๆ', 'Fit larger teams & multiple departments effortlessly')}</p>
                </div>
              </div>

              <div className="upgrade-perk-card">
                <span className="upgrade-perk-icon is-mint" aria-hidden="true">
                  <FolderKanban size={17} />
                </span>
                <div className="upgrade-perk-body">
                  <small>{l('จำนวนโปรเจกต์', 'Active projects')}</small>
                  <div className="upgrade-perk-metric">
                    <span className="is-old">3</span>
                    <span className="is-arrow">→</span>
                    <strong>{l('30 โปรเจกต์', '30 projects')}</strong>
                    <span className="upgrade-perk-mult">×10</span>
                  </div>
                  <p>{l('บริหารงานหลายโปรเจกต์พร้อมกันในห้องเดียว', 'Run up to 30 concurrent projects in one room')}</p>
                </div>
              </div>

              <div className="upgrade-perk-card">
                <span className="upgrade-perk-icon is-gold" aria-hidden="true">
                  <Layers size={17} />
                </span>
                <div className="upgrade-perk-body">
                  <small>{l('ขั้นตอนงาน / โปรเจกต์', 'Steps per project')}</small>
                  <div className="upgrade-perk-metric">
                    <span className="is-old">5</span>
                    <span className="is-arrow">→</span>
                    <strong>{l('30 ขั้นตอน', '30 steps')}</strong>
                    <span className="upgrade-perk-mult">×6</span>
                  </div>
                  <p>{l('แตกขั้นตอนงานละเอียด ติดตามความคืบหน้าได้ทุกจุด', 'Break down complex workflows with granular tracking')}</p>
                </div>
              </div>

              <div className="upgrade-perk-card">
                <span className="upgrade-perk-icon is-vip" aria-hidden="true">
                  <Sparkles size={17} />
                </span>
                <div className="upgrade-perk-body">
                  <small>{l('สิทธิพิเศษระดับโปร', 'Pro workflow perks')}</small>
                  <div className="upgrade-perk-metric">
                    <strong>{l('เทมเพลต SOP & ตรามงกุฎ', 'SOP Templates & VIP')}</strong>
                  </div>
                  <p>{l('สร้างโปรเจกต์จากเทมเพลตในคลิกเดียว พร้อมตรามงกุฎ Premium โดดเด่น', '1-click SOP templates + distinguished Premium badge')}</p>
                </div>
              </div>
            </div>

            {data.plan !== 'gold' && (
              <p className="form-error" role="alert" style={{ margin: 0 }}>
                {l(
                  'ต้องเป็นสมาชิก Gold Member ก่อนจึงจะอัปเกรดห้องเป็น Premium Office ได้',
                  'Gold Member subscription is required to upgrade to Premium Office.',
                )}
              </p>
            )}
            {upgradeError && (
              <p className="form-error" role="alert" style={{ margin: 0 }}>
                {upgradeError}
              </p>
            )}

            {/* Single Balanced Footer Row: Quota Pill (Left) + Cancel & Upgrade (Right) */}
            <div className="upgrade-office-footer">
              <div className="upgrade-quota-bar">
                <div className="upgrade-quota-text">
                  <Crown size={15} aria-hidden="true" />
                  <span>
                    {l('โควต้า Premium Office ของคุณ:', 'Your Premium quota:')}{' '}
                    <strong>
                      {usedPremiumRooms} / {maxPremiumRooms} {l('ห้อง', 'rooms')}
                    </strong>
                  </span>
                </div>
                <div className="upgrade-quota-dots" aria-hidden="true">
                  {Array.from({ length: maxPremiumRooms }, (_, i) => (
                    <span
                      key={i}
                      className={`upgrade-quota-seg ${i < usedPremiumRooms ? 'is-used' : ''}`}
                    />
                  ))}
                </div>
              </div>

              <div className="upgrade-office-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setUpgradeOpen(false)}
                >
                  {t('cancel')}
                </button>
                <button
                  type="button"
                  className="primary-action upgrade-office-cta"
                  onClick={() => {
                    if (data.plan !== 'gold') {
                      setUpgradeOpen(false)
                      setGoldStoreOpen(true)
                      return
                    }
                    const res = upgradeRoomToPremium(room.id)
                    if (res.ok) {
                      setUpgradeOpen(false)
                      return
                    }
                    if (res.reason === 'limit_reached') {
                      setUpgradeError(
                        l(
                          'คุณใช้โควต้า Premium Office ครบ 3 ห้องแล้ว',
                          'You have already used all 3 Premium Office slots.',
                        ),
                      )
                    } else if (res.reason === 'not_gold') {
                      setUpgradeOpen(false)
                      setGoldStoreOpen(true)
                    } else {
                      setUpgradeError(
                        l('ไม่สามารถอัปเกรดห้องนี้ได้', 'Could not upgrade this room.'),
                      )
                    }
                  }}
                >
                  <Crown size={16} aria-hidden="true" />
                  {data.plan !== 'gold'
                    ? l('สมัคร Gold Member', 'Buy Gold Member')
                    : l('ยืนยันอัปเกรดเป็น Premium', 'Confirm Upgrade')}
                </button>
              </div>
            </div>
          </div>
        </Modal>
        )
      })()}
      {editRoomOpen && (
        <Modal
          title={l('จัดการห้อง', 'Manage Office')}
          onClose={() => {
            setEditRoomOpen(false)
            setEditingRoomName(false)
            setEditingRoomDesc(false)
          }}
        >
          <div className="manage-room-modal">
            {/* Office Name Field */}
            <div className="manage-room-field">
              <div className="manage-room-field-head">
                <span className="manage-room-label">
                  {l('ชื่อห้อง', 'Office name')}
                </span>
                {isRenameLocked && (
                  <span className="manage-room-cooldown" role="status">
                    <Clock3 size={12} aria-hidden="true" />
                    {l(
                      `เปลี่ยนชื่อได้อีกครั้งใน ${renameRemainingHours} ชม. ${renameRemainingMins} นาที`,
                      `Next rename in ${renameRemainingHours}h ${renameRemainingMins}m`,
                    )}
                  </span>
                )}
              </div>

              {editingRoomName && !isRenameLocked ? (
                <form
                  className="manage-room-inline-form"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const clean = editName.trim()
                    if (!clean) return
                    if (clean !== room.name.trim()) {
                      const stamp = Date.now()
                      setLastRenameAt(stamp)
                      setRenameNow(stamp)
                      try {
                        localStorage.setItem(
                          `workhard-room-rename-at:${room.id}`,
                          String(stamp),
                        )
                      } catch {
                        // ignore storage errors
                      }
                      updateRoomInfo(room.id, clean, room.description)
                    }
                    setEditingRoomName(false)
                  }}
                >
                  <input
                    value={editName}
                    maxLength={100}
                    required
                    autoFocus
                    onChange={(e) => setEditName(e.target.value)}
                  />
                  <div className="manage-room-inline-actions">
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => {
                        setEditName(room.name)
                        setEditingRoomName(false)
                      }}
                    >
                      {t('cancel')}
                    </button>
                    <button type="submit" className="primary-action">
                      {t('save')}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="manage-room-readonly-box">
                  <span className="manage-room-readonly-text">
                    {room.name}
                  </span>
                  <button
                    type="button"
                    className="icon-button manage-room-pencil-btn"
                    disabled={isRenameLocked}
                    aria-label={l('แก้ไขชื่อห้อง', 'Edit office name')}
                    title={
                      isRenameLocked
                        ? l(
                            `เปลี่ยนชื่อได้อีกครั้งใน ${renameRemainingHours} ชม. ${renameRemainingMins} นาที`,
                            `Next rename in ${renameRemainingHours}h ${renameRemainingMins}m`,
                          )
                        : l('แก้ไขชื่อห้อง (เปลี่ยนได้ 1 ครั้งต่อวัน)', 'Edit office name (once per day)')
                    }
                    onClick={() => {
                      setEditName(room.name)
                      setEditingRoomName(true)
                    }}
                  >
                    <Pencil size={15} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            {/* Office Description Field */}
            <div className="manage-room-field">
              <div className="manage-room-field-head">
                <span className="manage-room-label">
                  {l('รายละเอียด', 'Description')}
                </span>
              </div>

              {editingRoomDesc ? (
                <form
                  className="manage-room-inline-form"
                  onSubmit={(e) => {
                    e.preventDefault()
                    updateRoomInfo(room.id, room.name, editDesc.trim())
                    setEditingRoomDesc(false)
                  }}
                >
                  <textarea
                    rows={3}
                    value={editDesc}
                    maxLength={240}
                    autoFocus
                    placeholder={l(
                      'เพิ่มรายละเอียดเกี่ยวกับห้องนี้...',
                      'Add a description for this Office...',
                    )}
                    onChange={(e) => setEditDesc(e.target.value)}
                  />
                  <div className="manage-room-inline-actions">
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => {
                        setEditDesc(room.description)
                        setEditingRoomDesc(false)
                      }}
                    >
                      {t('cancel')}
                    </button>
                    <button type="submit" className="primary-action">
                      {t('save')}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="manage-room-readonly-box is-multiline">
                  <span
                    className={`manage-room-readonly-text ${!room.description?.trim() ? 'is-empty' : ''}`}
                  >
                    {room.description?.trim() ||
                      l('ยังไม่มีรายละเอียดเพิ่มเติม', 'No description yet')}
                  </span>
                  <button
                    type="button"
                    className="icon-button manage-room-pencil-btn"
                    aria-label={l('แก้ไขรายละเอียดห้อง', 'Edit office description')}
                    title={l('แก้ไขรายละเอียดห้อง', 'Edit office description')}
                    onClick={() => {
                      setEditDesc(room.description)
                      setEditingRoomDesc(true)
                    }}
                  >
                    <Pencil size={15} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            {/* Danger Zone */}
            <div className="manage-room-danger">
              <div className="manage-room-danger-copy">
                <strong>{l('ลบห้องนี้', 'Delete this Office')}</strong>
                <small>
                  {l(
                    'ห้องจะถูกตั้งเวลานับถอยหลัง 7 วันก่อนลบถาวร',
                    'Scheduled for permanent deletion after 7 days',
                  )}
                </small>
              </div>
              <button
                type="button"
                className="room-delete-button"
                onClick={() => {
                  setEditRoomOpen(false)
                  setConfirmDeleteOpen(true)
                }}
              >
                <Trash2 size={15} aria-hidden="true" />
                {l('ลบห้อง', 'Delete room')}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {confirmDeleteOpen && (
        <Modal
          title={l('ยืนยันการลบห้อง', 'Confirm Room Deletion')}
          onClose={() => setConfirmDeleteOpen(false)}
        >
          <div style={{ display: 'grid', gap: 14 }}>
            <p style={{ margin: 0, color: 'var(--ui-text)', lineHeight: 1.6 }}>
              {l(
                `ยืนยันลบห้อง "${room.name}" หรือไม่? ห้องจะแสดงเป็นสีจางและนับถอยหลัง 7 วันก่อนถูกลบถาวร (สามารถยกเลิกได้ภายใน 7 วัน)`,
                `Schedule "${room.name}" for deletion? It will stay faded for 7 days before permanent removal and can be canceled anytime before then.`,
              )}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setConfirmDeleteOpen(false)}
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                className="room-delete-button"
                onClick={() => {
                  setConfirmDeleteOpen(false)
                  scheduleRoomDelete(room.id)
                }}
              >
                <Trash2 size={15} aria-hidden="true" />
                {l('ยืนยันลบห้อง', 'Delete room')}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {confirmLeaveOpen && (
        <Modal
          title={l('ยืนยันออกจากห้อง', 'Leave Office')}
          onClose={() => setConfirmLeaveOpen(false)}
        >
          <div style={{ display: 'grid', gap: 14 }}>
            <p style={{ margin: 0, color: 'var(--ui-text)', lineHeight: 1.6 }}>
              {l(
                `ต้องการออกจากห้อง "${room.name}" หรือไม่? คุณจะต้องได้รับคำเชิญใหม่หากต้องการกลับเข้ามาอีกครั้ง`,
                `Leave "${room.name}"? You will need a new invitation to rejoin.`,
              )}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setConfirmLeaveOpen(false)}
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                className="room-delete-button"
                onClick={() => {
                  setConfirmLeaveOpen(false)
                  void leaveRoom(room.id).then((ok) => {
                    if (ok) void navigate('/rooms')
                  })
                }}
              >
                <LogOut size={15} aria-hidden="true" />
                {l('ยืนยันออกจากห้อง', 'Leave room')}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {kickTarget && (
        <Modal
          title={l('นำสมาชิกออกจากห้อง', 'Remove Member')}
          onClose={() => setKickTarget(null)}
        >
          <div style={{ display: 'grid', gap: 14 }}>
            <p style={{ margin: 0, color: 'var(--ui-text)', lineHeight: 1.6 }}>
              {l(
                `ต้องการนำ "${kickTarget.name}" ออกจากห้อง "${room.name}" หรือไม่?`,
                `Remove "${kickTarget.name}" from "${room.name}"?`,
              )}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setKickTarget(null)}
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                className="room-delete-button"
                onClick={() => {
                  const target = kickTarget
                  setKickTarget(null)
                  void kickRoomMember(room.id, target.id)
                }}
              >
                <UserMinus size={15} aria-hidden="true" />
                {l('นำออกจากห้อง', 'Remove')}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {goldStoreOpen && (
        <Suspense fallback={null}>
          <GoldStoreModal
            initialTab="member"
            onClose={() => setGoldStoreOpen(false)}
          />
        </Suspense>
      )}
    </div>
  )
}
