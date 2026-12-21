import { useState } from 'react'
import { Pencil, UserRound, Copy } from 'lucide-react'
import { useLocale } from './locale'
import { useLocalWorkspace } from './localWorkspace'
import Modal from './Modal'

export default function ProfileCard() {
  const { t } = useLocale()
  const { data, setNickname, persistent } = useLocalWorkspace()
  const [editing, setEditing] = useState(false)
  const [copyMessage, setCopyMessage] = useState('')
  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(data.id)
      setCopyMessage(t('copied'))
    } catch {
      setCopyMessage(t('copyFailed'))
    }
  }
  return (
    <>
      <div className="profile-card">
        <button
          className="profile-edit"
          onClick={() => {
            setCopyMessage('')
            setEditing(true)
          }}
          aria-label={t('editProfile')}
          title={t('editProfile')}
        >
          <span className="profile-avatar">
            <UserRound size={20} />
          </span>
          <span className="profile-identity">
            <strong>{data.id}</strong>
            <small>{data.nickname || t('setNickname')}</small>
          </span>
          <Pencil className="profile-pencil" size={14} />
        </button>
        <div className="profile-stats">
          <span>
            {t('friendCount')} <b>{data.friends.length}</b>
          </span>
          <span className="online-count">
            {t('onlineFriends')} <b>—</b>
          </span>
        </div>
      </div>
      {editing && (
        <Modal title={t('editProfile')} onClose={() => setEditing(false)}>
          <p className="modal-note">{t('localNotice')}</p>
          {!persistent && (
            <p className="form-error" role="alert">
              {t('storageWarning')}
            </p>
          )}
          <div className="id-row">
            <span>{data.id}</span>
            <button
              className="icon-button"
              onClick={copyId}
              aria-label={t('copyId')}
            >
              <Copy size={16} />
            </button>
          </div>
          {copyMessage && <p role="status">{copyMessage}</p>}
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const form = new FormData(event.currentTarget)
              const name = String(form.get('nickname') ?? '').trim()
              if (name) {
                setNickname(name)
                setEditing(false)
              }
            }}
          >
            <label>
              {t('nickname')}
              <input
                name="nickname"
                defaultValue={data.nickname}
                required
                maxLength={40}
              />
            </label>
            <div className="form-actions">
              <button type="button" onClick={() => setEditing(false)}>
                {t('cancel')}
              </button>
              <button className="primary-action" type="submit">
                {t('save')}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
