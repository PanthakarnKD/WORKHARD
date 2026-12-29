import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Crown,
  History,
  RotateCcw,
  Shield,
  Trash2,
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
  isRoomPremiumExpired,
  useLocalWorkspace,
  type DemoPlan,
} from './localWorkspace'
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
  const {
    data,
    sharedRoomsById,
    updateRoomScene,
    touchRoomActivity,
    scheduleRoomDelete,
    cancelRoomDelete,
    upgradeRoomToPremium,
  } = useLocalWorkspace()
  const { user, configured } = useAuth()
  const [historyOpen, setHistoryOpen] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [rosterOpen, setRosterOpen] = useState(false)
  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const [upgradeError, setUpgradeError] = useState('')
  const [goldStoreOpen, setGoldStoreOpen] = useState(false)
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
          const extraMembers = data.friends
            .filter((f) => room.memberIds.includes(f.id))
            .map((f) => ({
              uid: f.id,
              email: f.email || '',
              nickname: f.nickname,
            }))
          publishSharedRoom({
            id: room.id,
            name: room.name,
            description: room.description,
            tier: room.tier === 'premium' ? 'premium' : 'office',
            ownerUid: user.uid,
            ownerEmail: user.email || '',
            ownerNickname:
              data.nickname || user.displayName || user.email || 'Host',
            extraMembers,
            scene: room.scene,
          }).catch(() => {})
        }
        unsubProjects = subscribeRoomProjects(room.id, (list) => {
          if (active) setSubProjects(list)
        })
      })
      .catch(() => {})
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
  return (
    <div className={`content room-page ${deleteCountdown ? 'is-pending-delete' : ''}`}>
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
                <div className="room-roster-head">
                  <h3>
                    <Users size={15} aria-hidden="true" />
                    {l('รายชื่อและสิทธิ์ในห้อง', 'Members & Permissions')} (
                    {people.length}/{roomCap})
                  </h3>
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => setRosterOpen(false)}
                    aria-label={l('ปิดรายชื่อ', 'Close members')}
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="room-roster-list">
                  {people.map((person, idx) => {
                    const live = getProfile(person.email, person.name, person.id)
                    const isOwnerRow = person.id === 'owner'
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
                                      .catch(() => {})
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
                        <span
                          className={`room-roster-status ${isLeave ? 'is-leave' : ''}`}
                        >
                          {l('สถานะ', 'Status')}: <b>{statusText}</b>
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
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
              <Crown size={16} /> {l('อัปเกรด Premium', 'Upgrade Premium')}
            </button>
          )}
          {canManageProjects && (
            <button
              type="button"
              className="room-invite-button"
              onClick={() => setInviteOpen(true)}
            >
              <UserPlus size={17} /> {l('เชิญคน', 'Invite')}
            </button>
          )}
          <button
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
              className="room-delete-button"
              onClick={() => {
                const ok = window.confirm(
                  l(
                    `ยืนยันลบห้อง "${room.name}" หรือไม่?\nห้องจะยังแสดงเป็นสีจางและนับถอยหลัง 7 วันก่อนถูกลบถาวร (สามารถยกเลิกการลบได้ภายใน 7 วัน)`,
                    `Schedule "${room.name}" for deletion?\nIt will remain faded for 7 days before permanent removal and can be canceled anytime before then.`,
                  ),
                )
                if (ok) scheduleRoomDelete(room.id)
              }}
            >
              <Trash2 size={16} />
              {l('ลบห้อง', 'Delete room')}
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
              onClick={() => cancelRoomDelete(room.id)}
            >
              <RotateCcw size={14} aria-hidden="true" />{' '}
              {l('ยกเลิกการลบ', 'Cancel delete')}
            </button>
          )}
        </div>
      )}
      {inactivity && (
        <div className="room-inactivity-banner" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>
              {l(
                `แจ้งเตือน: ห้องนี้ไม่มีความเคลื่อนไหว ${inactivity.daysInactive} วัน`,
                `Warning: This Office has been inactive for ${inactivity.daysInactive} days`,
              )}
            </strong>
            <small>
              {l(
                `ระบบจะลบห้องนี้อัตโนมัติในอีก ${inactivity.daysLeft} วัน หากไม่มีการเชิญสมาชิกหรือใช้งาน`,
                `This room will be automatically deleted in ${inactivity.daysLeft} day(s) without activity.`,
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
        canManage={canManageProjects}
        isOwner={myRole === 'owner'}
        maxProjects={maxProjects}
        maxProcesses={maxProcesses}
        isExpiredPremium={isExpiredPremium}
        onRequestUpgrade={
          canEditRoom
            ? () => {
                if (data.plan !== 'gold') {
                  setGoldStoreOpen(true)
                } else {
                  setUpgradeError('')
                  setUpgradeOpen(true)
                }
              }
            : undefined
        }
        currentUserEmail={user?.email ?? ''}
        currentUserUid={user?.uid ?? ''}
        onDeleteProject={(projectId) => {
          if (user?.uid && configured) {
            import('./lib/firebase/sharedRooms')
              .then(({ deleteRoomProject }) =>
                deleteRoomProject(room.id, projectId),
              )
              .catch(() => {})
          }
        }}
        onChange={(projects, changedProject) => {
          setSubProjects(projects)
          commit({ ...scene, projects })
          if (user?.uid && configured && changedProject) {
            import('./lib/firebase/sharedRooms')
              .then(({ saveRoomProject }) =>
                saveRoomProject(room.id, changedProject),
              )
              .catch(() => {})
          }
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
      {upgradeOpen && (
        <Modal
          title={l('อัปเกรดเป็น Premium Office', 'Upgrade to Premium Office')}
          onClose={() => setUpgradeOpen(false)}
        >
          <div style={{ display: 'grid', gap: 14 }}>
            <p style={{ margin: 0, color: '#334155', lineHeight: 1.6 }}>
              {l(
                `อัปเกรดห้อง "${room.name}" จาก Office เป็น Premium Office เพื่อปลดล็อกโควต้าสูงสุด:`,
                `Upgrade "${room.name}" from Office to Premium Office to unlock:`,
              )}
            </p>
            <ul
              style={{
                margin: 0,
                paddingLeft: 20,
                display: 'grid',
                gap: 6,
                color: '#1e293b',
                fontWeight: 600,
                fontSize: 14,
              }}
            >
              <li>{l('สมาชิกสูงสุด 35 คน (จากเดิม 7 คน)', 'Up to 35 members (was 7)')}</li>
              <li>{l('โปรเจกต์สูงสุด 30 โปรเจกต์ (จากเดิม 7 โปรเจกต์)', 'Up to 30 projects (was 7)')}</li>
              <li>{l('ขั้นตอนงานสูงสุด 30 ขั้นตอน/โปรเจกต์ (จากเดิม 7)', 'Up to 30 steps/project (was 7)')}</li>
            </ul>
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 12,
                background: '#fffbeb',
                border: '1px solid #fcd34d',
                color: '#92400e',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {l('โควต้า Premium Office ของคุณ:', 'Your Premium Office quota:')}{' '}
              {
                data.rooms.filter(
                  (r) =>
                    r.tier === 'premium' &&
                    !r.deletedAt &&
                    (!r.ownerUid || !user?.uid || r.ownerUid === user.uid),
                ).length
              }{' '}
              / {demoLimits.gold.premiumRooms} {l('ห้อง', 'rooms')}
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
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setUpgradeOpen(false)}
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                className="primary-action"
                style={{
                  background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                  borderColor: '#d97706',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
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
                <Crown size={15} aria-hidden="true" />
                {data.plan !== 'gold'
                  ? l('สมัคร Gold Member', 'Buy Gold Member')
                  : l('ยืนยันอัปเกรดเป็น Premium', 'Confirm Upgrade')}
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
