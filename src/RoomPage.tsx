import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Plus, Users, ListTodo, Layers3 } from 'lucide-react'
import { useLocale } from './locale'
import { demoLimits, useLocalWorkspace } from './localWorkspace'
import {
  responsibilities,
  sceneId,
  type RoomScene,
  type Responsibility,
} from './roomScene'
import RoomFloor from './RoomFloor'
import RoomMembersModal from './RoomMembersModal'
import Modal from './Modal'
import FurnitureShop from './FurnitureShop'

type Room = ReturnType<typeof useLocalWorkspace>['data']['rooms'][number]
type Editor =
  { kind: 'members' } | { kind: 'task' } | { kind: 'role'; id?: string }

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
  const { t } = useLocale()
  const { data, updateRoomScene } = useLocalWorkspace()
  const [editing, setEditing] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [editor, setEditor] = useState<Editor | null>(null)
  const scene = room.scene
  const members = data.friends.filter((friend) =>
    room.memberIds.includes(friend.id),
  )
  const people = [
    {
      id: 'owner',
      name: data.nickname || t('owner'),
      animal:
        data.avatar.type === 'animal' ? data.avatar.animal : ('cat' as const),
      outfit: data.outfit,
    },
    ...members.map((friend) => ({ id: friend.id, name: friend.nickname })),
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
      <div className="section-heading">
        <h1>{room.name}</h1>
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
      </div>
      {room.description && <p>{room.description}</p>}
      <p className="local-notice">{t('roomLocalNote')}</p>
      <div className="room-actions">
        <button onClick={() => setEditor({ kind: 'members' })}>
          <Users size={17} />
          {t('managePeople')}
        </button>
        <button onClick={() => setEditor({ kind: 'task' })}>
          <Plus size={17} />
          {t('addTask')}
        </button>
        <button onClick={() => setEditor({ kind: 'role' })}>
          <Layers3 size={17} />
          {t('addRole')}
        </button>
      </div>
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
      <div className="room-detail-grid">
        <section className="room-detail-card">
          <h2>
            <Users size={19} />
            {t('managePeople')} · {members.length}/
            {demoLimits[data.plan].people}
          </h2>
          {people.map((person) => (
            <div className="room-person" key={person.id}>
              <span>{person.name}</span>
              {person.id === 'owner' ? (
                <small>{t('owner')}</small>
              ) : (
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
              )}
            </div>
          ))}
        </section>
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
        <section className="room-detail-card">
          <h2>
            <Layers3 size={19} />
            {t('roles')}
          </h2>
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
      {editor?.kind === 'members' && (
        <RoomMembersModal roomId={room.id} onClose={() => setEditor(null)} />
      )}
      {editor?.kind === 'task' && (
        <Modal title={t('addTask')} onClose={() => setEditor(null)}>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const form = new FormData(event.currentTarget)
              const title = String(form.get('title') ?? '').trim()
              if (!title) return
              commit({
                ...scene,
                tasks: [
                  ...scene.tasks,
                  {
                    id: sceneId(),
                    title,
                    assignee: String(form.get('assignee') ?? ''),
                    completed: false,
                  },
                ],
              })
              setEditor(null)
            }}
          >
            <label>
              {t('taskTitle')}
              <input name="title" required maxLength={100} />
            </label>
            <label>
              {t('assignee')}
              <select name="assignee" defaultValue="">
                <option value="">{t('unassigned')}</option>
                {people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="form-actions">
              <button type="button" onClick={() => setEditor(null)}>
                {t('cancel')}
              </button>
              <button className="primary-action">{t('save')}</button>
            </div>
          </form>
        </Modal>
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
