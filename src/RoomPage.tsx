import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Crown,
  History,
  Pencil,
  Shield,
  Users,
  ListTodo,
  Layers3,
  UserPlus,
} from 'lucide-react'
import { useLocale } from './locale'
import {
  getRoomInactivityWarning,
  getRoomPeopleLimit,
  useLocalWorkspace,
} from './localWorkspace'
import { useAuth } from './authContext'
import { useEmailProfiles } from './useEmailNicknames'
import type { OfficeRole, SharedRoomDoc } from './lib/firebase/sharedRooms'
import {
  responsibilities,
  sceneId,
  type RoomScene,
  type Responsibility,
} from './roomScene'
import RoomFloor from './RoomFloor'
import RoomMembersModal from './RoomMembersModal'
import RoomInviteModal from './RoomInviteModal'
import Modal from './Modal'
import FurnitureShop from './FurnitureShop'
import RoomProjects from './RoomProjects'
import RoomCalendar from './RoomCalendar'

type Room = ReturnType<typeof useLocalWorkspace>['data']['rooms'][number]
type Editor = { kind: 'members' } | { kind: 'role'; id?: string }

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
  const { data, updateRoomScene, updateRoomInfo, touchRoomActivity } =
    useLocalWorkspace()
  const { user, configured } = useAuth()
  const [editing, setEditing] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [rosterOpen, setRosterOpen] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [sharedMeta, setSharedMeta] = useState<SharedRoomDoc | null>(null)
  const [subProjects, setSubProjects] = useState<RoomScene['projects'] | null>(
    null,
  )
  const scene: RoomScene = subProjects
    ? { ...room.scene, projects: subProjects }
    : room.scene
  const inactivity = getRoomInactivityWarning(room)
  const myRole: OfficeRole =
    !user?.uid || !sharedMeta || sharedMeta.ownerUid === user.uid
      ? 'owner'
      : (sharedMeta.memberRoles[user.uid] ?? 'member')
  const canManageProjects = myRole === 'owner' || myRole === 'manager'
  const canEditRoom = myRole === 'owner'
  const isPremium = room.tier === 'premium'
  const roomCap = getRoomPeopleLimit(room.tier)
  const members = data.friends.filter((friend) =>
    room.memberIds.includes(friend.id),
  )
  const { getProfile } = useEmailProfiles(
    members.flatMap((friend) => (friend.email ? [friend.email] : [])),
  )

  // Subscribe to shared room metadata (roles) + scalable projects subcollection
  useEffect(() => {
    if (!user?.uid || !configured) return
    let active = true
    let unsubRoom: (() => void) | null = null
    let unsubProjects: (() => void) | null = null
    import('./lib/firebase/sharedRooms')
      .then(
        ({
          subscribeSharedRoom,
          subscribeRoomProjects,
          publishSharedRoom,
        }) => {
          if (!active) return
          unsubRoom = subscribeSharedRoom(room.id, (shared) => {
            if (!active) return
            if (shared) {
              setSharedMeta(shared)
              return
            }
            if (
              room.scene.projects.length === 0 &&
              room.memberIds.length === 0
            ) {
              return
            }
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
          })
          unsubProjects = subscribeRoomProjects(room.id, (list) => {
            if (active && list.length > 0) setSubProjects(list)
          })
        },
      )
      .catch(() => {})
    return () => {
      active = false
      unsubRoom?.()
      unsubProjects?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.id, user?.uid, configured])

  const people = [
    {
      id: 'owner',
      name: data.nickname || user?.displayName || t('owner'),
      email: user?.email ?? '',
      gender: data.gender,
      outfit: data.outfit,
    },
    ...members.map((friend) => {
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
  const move = (id: string, x: number, y: number) =>
    commit({
      ...scene,
      desks: scene.desks.map((desk) =>
        desk.id === id ? { ...desk, x, y } : desk,
      ),
      decor: scene.decor.map((item) =>
        item.id === id ? { ...item, x, y } : item,
      ),
    })
  const desk = scene.desks.find((item) => item.id === selected)
  const decor = scene.decor.find((item) => item.id === selected)
  const role =
    editor?.kind === 'role'
      ? scene.roles.find((item) => item.id === editor.id)
      : undefined
  const removeSelected = () => {
    commit({
      ...scene,
      desks: scene.desks.filter(
        (item) => item.id !== selected || item.occupant === 'owner',
      ),
      decor: scene.decor.filter((item) => item.id !== selected),
    })
    setSelected(null)
  }
  return (
    <div className="content room-page">
      <Link to="/rooms" className="room-back">
        <ArrowLeft size={17} />
        {t('rooms')}
      </Link>
      <header className={`room-hero-card ${isPremium ? 'is-premium' : ''}`}>
        <div className="room-hero-info">
          <div className="room-hero-badges">
            <span
              className={`office-tier-badge ${isPremium ? 'is-premium' : 'is-standard'}`}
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
                                  : l('พนักงาน', 'Staff')}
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
          {canEditRoom && (
            <button
              className="primary-action"
              onClick={() => {
                setEditing(!editing)
                setSelected(null)
              }}
            >
              <Pencil size={17} />
              {t(editing ? 'finishEditing' : 'editRoom')}
            </button>
          )}
        </div>
      </header>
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
        currentUserEmail={user?.email ?? ''}
        currentUserUid={user?.uid ?? ''}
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
      {editing && (
        <section className="room-management">
          <h2>{t('roomSettings')}</h2>
          <form
            className="room-info-form"
            onSubmit={(event) => {
              event.preventDefault()
              const form = new FormData(event.currentTarget)
              updateRoomInfo(
                room.id,
                String(form.get('name') ?? ''),
                String(form.get('description') ?? ''),
              )
            }}
          >
            <label>
              {t('roomName')}
              <input
                name="name"
                required
                maxLength={100}
                defaultValue={room.name}
              />
            </label>
            <label>
              {t('roomDescription')}
              <textarea
                name="description"
                maxLength={240}
                defaultValue={room.description}
              />
            </label>
            <button className="primary-action">{t('save')}</button>
          </form>
          <div className="room-detail-grid">
            <section className="room-detail-card">
              <h2>
                <Users size={19} />
                {t('managePeople')} · {members.length + 1}/{roomCap}
              </h2>
              <button onClick={() => setEditor({ kind: 'members' })}>
                {t('managePeople')}
              </button>
              {people.map((person) => (
                <div className="room-person" key={person.id}>
                  <span>{person.name}</span>
                  {person.id === 'owner' ? (
                    <small>{t('owner')}</small>
                  ) : (
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      {sharedMeta && myRole === 'owner' && (
                        <select
                          aria-label={l('สิทธิ์ในห้อง', 'Office permission')}
                          value={sharedMeta.memberRoles[person.id] ?? 'member'}
                          onChange={(e) => {
                            const nextRole =
                              e.target.value === 'manager'
                                ? 'manager'
                                : 'member'
                            import('./lib/firebase/sharedRooms')
                              .then(({ updateRoomMemberRole }) =>
                                updateRoomMemberRole(
                                  room.id,
                                  person.id,
                                  nextRole,
                                ),
                              )
                              .catch(() => {})
                          }}
                        >
                          <option value="member">Member</option>
                          <option value="manager">Manager</option>
                        </select>
                      )}
                      <select
                        aria-label={`${t('assignRole')} ${person.name}`}
                        value={scene.memberRoles[person.id] ?? 'member'}
                        onChange={(event) =>
                          commit({
                            ...scene,
                            memberRoles: {
                              ...scene.memberRoles,
                              [person.id]: event.target.value,
                            },
                          })
                        }
                      >
                        {scene.roles.map((entry) => (
                          <option key={entry.id} value={entry.id}>
                            {entry.id === 'member' && entry.name === 'Member'
                              ? t('memberPlan')
                              : entry.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              ))}
            </section>
            <section className="room-detail-card">
              <h2>
                <Layers3 size={19} />
                {t('roles')}
              </h2>
              <button onClick={() => setEditor({ kind: 'role' })}>
                <Layers3 size={16} /> {t('addRole')}
              </button>
              {scene.roles.map((entry) => (
                <div className="room-person" key={entry.id}>
                  <span>
                    {entry.id === 'member' && entry.name === 'Member'
                      ? t('memberPlan')
                      : entry.name}
                    <small>
                      {entry.responsibilities.map((r) => t(r)).join(' · ')}
                    </small>
                  </span>
                  <button
                    className="icon-button"
                    aria-label={`${t('editRole')} ${entry.name}`}
                    onClick={() => setEditor({ kind: 'role', id: entry.id })}
                  >
                    <Pencil size={15} />
                  </button>
                </div>
              ))}
            </section>
          </div>
        </section>
      )}
      <section className="room-floor-section">
        <h2>{t('roomScene')}</h2>
        <RoomFloor
          scene={scene}
          people={people}
          editing={editing}
          selected={selected}
          onSelect={setSelected}
          onMove={move}
        />
        {editing && (
          <div className="room-editor">
            <FurnitureShop roomId={room.id} />
            {(desk || decor) && (
              <div className="room-inspector">
                {desk && desk.occupant !== 'owner' && (
                  <label>
                    {t('assignDesk')}
                    <select
                      value={desk.occupant}
                      onChange={(event) =>
                        commit({
                          ...scene,
                          desks: scene.desks.map((item) =>
                            item.id === desk.id
                              ? { ...item, occupant: event.target.value }
                              : item,
                          ),
                        })
                      }
                    >
                      <option value="">{t('unassigned')}</option>
                      {people
                        .filter(
                          (person) =>
                            person.id !== 'owner' &&
                            !scene.desks.some(
                              (item) =>
                                item.id !== desk.id &&
                                item.occupant === person.id,
                            ),
                        )
                        .map((person) => (
                          <option key={person.id} value={person.id}>
                            {person.name}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                {(decor || desk?.occupant !== 'owner') && (
                  <button onClick={removeSelected}>{t('removeItem')}</button>
                )}
              </div>
            )}
          </div>
        )}
      </section>
      {editor?.kind === 'members' && (
        <RoomMembersModal roomId={room.id} onClose={() => setEditor(null)} />
      )}
      {inviteOpen && (
        <RoomInviteModal room={room} onClose={() => setInviteOpen(false)} />
      )}
      {editor?.kind === 'role' && (
        <Modal
          title={t(role ? 'editRole' : 'addRole')}
          onClose={() => setEditor(null)}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const form = new FormData(event.currentTarget)
              const name = String(form.get('name') ?? '').trim()
              if (!name) return
              const next = {
                id: role?.id ?? sceneId(),
                name,
                responsibilities: form
                  .getAll('responsibility')
                  .filter((value): value is Responsibility =>
                    responsibilities.includes(value as Responsibility),
                  ),
              }
              commit({
                ...scene,
                roles: role
                  ? scene.roles.map((item) =>
                    item.id === role.id ? next : item,
                  )
                  : [...scene.roles, next],
              })
              setEditor(null)
            }}
          >
            <label>
              {t('roleName')}
              <input
                name="name"
                required
                maxLength={40}
                defaultValue={role?.name ?? ''}
              />
            </label>
            <div className="member-checks">
              {responsibilities.map((r) => (
                <label key={r}>
                  <input
                    type="checkbox"
                    name="responsibility"
                    value={r}
                    defaultChecked={role?.responsibilities.includes(r)}
                  />
                  {t(r)}
                </label>
              ))}
            </div>
            <div className="form-actions">
              <button type="button" onClick={() => setEditor(null)}>
                {t('cancel')}
              </button>
              <button className="primary-action">{t('save')}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
