import { useState } from 'react'
import Modal from './Modal'
import { getRoomPeopleLimit, useLocalWorkspace } from './localWorkspace'
import { useLocale } from './locale'

export default function RoomMembersModal({
  roomId,
  onClose,
}: {
  roomId: string
  onClose: () => void
}) {
  const { t } = useLocale()
  const { data, updateRoomMembers } = useLocalWorkspace()
  const room = data.rooms.find((entry) => entry.id === roomId)
  const [ids, setIds] = useState(room?.memberIds ?? [])
  const [error, setError] = useState(false)
  return (
    <Modal title={t('managePeople')} onClose={onClose}>
      <p className="modal-note">
        {t('roomPeople')}: {ids.length + 1} / {getRoomPeopleLimit(room?.tier)}
      </p>
      <div className="member-checks">
        {data.friends.length ? (
          data.friends.map((friend) => (
            <label key={friend.id}>
              <input
                type="checkbox"
                checked={ids.includes(friend.id)}
                onChange={(event) => {
                  setError(false)
                  setIds(
                    event.target.checked
                      ? [...ids, friend.id]
                      : ids.filter((id) => id !== friend.id),
                  )
                }}
              />
              {friend.nickname}
            </label>
          ))
        ) : (
          <p>{t('friendEmpty')}</p>
        )}
      </div>
      {error && (
        <p className="form-error" role="alert">
          {t('roomCapacity')}
        </p>
      )}
      <div className="form-actions">
        <button onClick={onClose}>{t('cancel')}</button>
        <button
          className="primary-action"
          onClick={() => {
            if (updateRoomMembers(roomId, ids)) onClose()
            else setError(true)
          }}
        >
          {t('save')}
        </button>
      </div>
    </Modal>
  )
}
