import { useEffect, useState } from 'react'
import { Pencil, Copy } from 'lucide-react'
import { useLocale } from './locale'
import { useLocalWorkspace, type Avatar } from './localWorkspace'
import Modal from './Modal'
import PlanBadge from './PlanBadge'
import { AnimalFace, animals } from './AnimalAvatar'
import Character from './Character'
import DressUp from './DressUp'

export default function ProfileCard() {
  const { t } = useLocale()
  const { data, setProfile, persistent } = useLocalWorkspace()
  const [editing, setEditing] = useState(false)
  const [avatar, setAvatar] = useState<Avatar>(data.avatar)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copyMessage, setCopyMessage] = useState('')
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )
  const open = () => {
    setAvatar(data.avatar)
    setFile(null)
    setPreview('')
    setError('')
    setCopyMessage('')
    setEditing(true)
  }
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
          onClick={open}
          aria-label={t('editProfile')}
          title={t('editProfile')}
        >
          <span className="profile-avatar">
            <Character
              animal={
                data.avatar.type === 'animal' ? data.avatar.animal : 'cat'
              }
              outfit={data.outfit}
            />
            {data.avatar.type === 'photo' && (
              <img
                className="profile-photo-badge"
                src={data.avatar.url}
                alt=""
              />
            )}
          </span>
          <span className="profile-identity">
            <strong>{data.id}</strong>
            <small>{data.nickname || t('setNickname')}</small>
            <PlanBadge plan={data.plan} />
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
        <DressUp />
      </div>
      {editing && (
        <Modal
          title={t('editProfile')}
          onClose={() => {
            if (!busy) setEditing(false)
          }}
        >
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
            onSubmit={async (event) => {
              event.preventDefault()
              const name = String(
                new FormData(event.currentTarget).get('nickname') ?? '',
              ).trim()
              if (!name) return
              setBusy(true)
              setError('')
              try {
                let selected = avatar
                if (file) {
                  const { uploadProfilePhoto } =
                    await import('./lib/firebase/storage')
                  selected = {
                    type: 'photo',
                    url: await uploadProfilePhoto(data.id, file),
                  }
                }
                setProfile(name, selected)
                setEditing(false)
              } catch {
                setError(t('photoError'))
              } finally {
                setBusy(false)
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
            <div>
              <p className="avatar-label">{t('chooseAvatar')}</p>
              <div className="avatar-options">
                {animals.map((animal) => (
                  <button
                    type="button"
                    key={animal}
                    className="avatar-option"
                    aria-label={t(animal)}
                    aria-pressed={
                      !file &&
                      avatar.type === 'animal' &&
                      avatar.animal === animal
                    }
                    onClick={() => {
                      setAvatar({ type: 'animal', animal })
                      setFile(null)
                      setPreview('')
                      setError('')
                    }}
                  >
                    <AnimalFace animal={animal} />
                  </button>
                ))}
              </div>
            </div>
            <label>
              {t('uploadPhoto')}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={(event) => {
                  const selected = event.target.files?.[0]
                  if (!selected) return
                  if (
                    !['image/jpeg', 'image/png', 'image/webp'].includes(
                      selected.type,
                    ) ||
                    selected.size > 5 * 1024 * 1024
                  ) {
                    setError(t('imageError'))
                    event.target.value = ''
                    return
                  }
                  setFile(selected)
                  setPreview(URL.createObjectURL(selected))
                  setError('')
                }}
              />
            </label>
            {preview && <img className="photo-preview" src={preview} alt="" />}
            <p className="modal-note">{t('photoNote')}</p>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="form-actions">
              <button
                type="button"
                disabled={busy}
                onClick={() => setEditing(false)}
              >
                {t('cancel')}
              </button>
              <button className="primary-action" type="submit" disabled={busy}>
                {t(busy ? 'loading' : 'save')}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
