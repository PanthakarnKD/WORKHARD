import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  DoorOpen,
  UserRoundPlus,
  Pencil,
  Trash2,
  Search,
  ArrowUpRight,
  Users,
  FolderKanban,
} from 'lucide-react'
import { useLocale } from './locale'
import { demoLimits, useLocalWorkspace, type DemoPlan } from './localWorkspace'
import Modal from './Modal'
import PlanBadge from './PlanBadge'
import RoomMembersModal from './RoomMembersModal'

type Action =
  | { type: 'room' | 'friend' }
  | { type: 'rename' | 'remove'; id: string; nickname: string; plan: DemoPlan }

export default function LocalWorkspacePage({
  section,
}: {
  section: 'rooms' | 'friends'
}) {
  const { t, locale } = useLocale()
  const {
    data,
    persistent,
    createRoom,
    addFriend,
    renameFriend,
    removeFriend,
  } = useLocalWorkspace()
  const [searchParams, setSearchParams] = useSearchParams()
  const [action, setAction] = useState<Action | null>(() =>
    section === 'rooms' && searchParams.get('create') === '1'
      ? { type: 'room' }
      : null,
  )
  const [error, setError] = useState('')
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null)
  const [roomSearch, setRoomSearch] = useState('')
  const matchingRooms = data.rooms.filter((room) =>
    (room.name + ' ' + room.description)
      .toLocaleLowerCase()
      .includes(roomSearch.trim().toLocaleLowerCase()),
  )
  const open = (next: Action) => {
    setError('')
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
      <div className="eyebrow">{t('workspace')}</div>
      <div className="section-heading">
        <h1>{t(section === 'rooms' ? 'workZone' : section)}</h1>
        <button
          className="primary-action"
          disabled={
            section === 'rooms' &&
            data.rooms.length >= demoLimits[data.plan].rooms
          }
          onClick={() =>
            open({ type: section === 'rooms' ? 'room' : 'friend' })
          }
        >
          {section === 'rooms' ? (
            <DoorOpen size={18} />
          ) : (
            <UserRoundPlus size={18} />
          )}
          {t(section === 'rooms' ? 'createRoom' : 'addFriend')}
        </button>
      </div>
      <p className="local-notice">{t('localNotice')}</p>
      {section === 'rooms' &&
        data.rooms.length >= demoLimits[data.plan].rooms && (
          <p className="form-error">{t('roomLimit')}</p>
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
              <span>
                {matchingRooms.length} / {data.rooms.length}
              </span>
            </div>
            {matchingRooms.length === 0 && (
              <p role="status">{t('noMatchingRooms')}</p>
            )}
            <div className="local-list room-tile-grid">
              {matchingRooms.map((room) => (
                <article className="local-item room-tile" key={room.id}>
                  <Link
                    className="room-open"
                    to={`/rooms/${room.id}`}
                    aria-label={`${t('openRoom')} ${room.name}`}
                  >
                    <span className="room-tile-icon">
                      <DoorOpen size={24} />
                    </span>
                    <ArrowUpRight className="room-tile-arrow" size={19} />
                    <div className="room-tile-copy">
                      <h2>{room.name}</h2>
                      {room.description && <p>{room.description}</p>}
                    </div>
                  </Link>
                  <div className="room-tile-metrics">
                    <span>
                    <Users size={15} /> {t('roomPeople')}: {room.memberIds.length} /{' '}
                      {demoLimits[data.plan].people}
                    </span>
                    <span>
                      <FolderKanban size={15} /> {t('roomProjects')}{' '}
                      {room.scene.projects.filter((p) => !p.archivedAt).length}
                    </span>
                  </div>
                  <div className="room-tile-footer">
                    <small>
                      {new Intl.DateTimeFormat(
                        locale === 'th' ? 'th-TH' : 'en',
                        { dateStyle: 'medium' },
                      ).format(new Date(room.createdAt))}
                    </small>
                    <button
                      className="room-manage"
                      onClick={() => setSelectedRoom(room.id)}
                    >
                      {t('managePeople')}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : (
          <div className="empty-card">
            <span className="empty-icon yellow">
              <DoorOpen size={23} />
            </span>
            <div>
              <h2>{t('roomEmpty')}</h2>
              <p>{t('roomHelp')}</p>
            </div>
          </div>
        )
      ) : data.friends.length ? (
        <div className="local-list">
          {data.friends.map((friend) => (
            <article className="local-item" key={friend.id}>
              <span className="shortcut-icon green">
                <UserRoundPlus size={21} />
              </span>
              <div className="local-item-copy">
                <h2>{friend.nickname}</h2>
                <small>{friend.id}</small>
                <PlanBadge plan={friend.plan} />
              </div>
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
          ))}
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
                  )
                ) {
                  setError(t('roomLimit'))
                  return
                }
                const plan: DemoPlan =
                  form.get('plan') === 'gold' ? 'gold' : 'member'
                if (action.type === 'friend' && !addFriend(id, name, plan)) {
                  setError(t('invalidFriend'))
                  return
                }
                if (action.type === 'rename')
                  renameFriend(action.id, name, plan)
                close()
              }}
            >
              {action.type === 'friend' && (
                <label>
                  {t('friendId')}
                  <input name="id" required maxLength={40} />
                </label>
              )}
              <label>
                {t(action.type === 'room' ? 'roomName' : 'nickname')}
                <input
                  name="name"
                  required
                  maxLength={80}
                  defaultValue={action.type === 'rename' ? action.nickname : ''}
                />
              </label>
              {action.type === 'room' && (
                <label>
                  {t('roomDescription')}
                  <textarea name="description" maxLength={240} rows={3} />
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
      {selectedRoom && (
        <RoomMembersModal
          roomId={selectedRoom}
          onClose={() => setSelectedRoom(null)}
        />
      )}
    </div>
  )
}
