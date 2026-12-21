import { useState } from 'react'
import { DoorOpen, UserRoundPlus, Pencil, Trash2 } from 'lucide-react'
import { useLocale } from './locale'
import { useLocalWorkspace } from './localWorkspace'
import Modal from './Modal'

type Action =
  | { type: 'room' | 'friend' }
  | { type: 'rename' | 'remove'; id: string; nickname: string }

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
  const [action, setAction] = useState<Action | null>(null)
  const [error, setError] = useState('')
  const open = (next: Action) => {
    setError('')
    setAction(next)
  }
  const close = () => {
    setAction(null)
    setError('')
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
    <div className="content">
      <div className="eyebrow">{t('workspace')}</div>
      <div className="section-heading">
        <h1>{t(section)}</h1>
        <button
          className="primary-action"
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
      {!persistent && (
        <p className="form-error" role="alert">
          {t('storageWarning')}
        </p>
      )}
      {section === 'rooms' ? (
        data.rooms.length ? (
          <div className="local-list">
            {data.rooms.map((room) => (
              <article className="local-item" key={room.id}>
                <span className="shortcut-icon yellow">
                  <DoorOpen size={21} />
                </span>
                <div>
                  <h2>{room.name}</h2>
                  {room.description && <p>{room.description}</p>}
                  <small>
                    {new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en', {
                      dateStyle: 'medium',
                    }).format(new Date(room.createdAt))}
                  </small>
                </div>
              </article>
            ))}
          </div>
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
                if (action.type === 'room')
                  createRoom(name, String(form.get('description') ?? '').trim())
                if (action.type === 'friend' && !addFriend(id, name)) {
                  setError(t('invalidFriend'))
                  return
                }
                if (action.type === 'rename') renameFriend(action.id, name)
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
    </div>
  )
}
