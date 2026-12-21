import { Crown } from 'lucide-react'
import { demoLimits, useLocalWorkspace } from './localWorkspace'
import { useLocale } from './locale'

export default function GoldDashboard() {
  const { data } = useLocalWorkspace()
  const { t } = useLocale()
  if (data.plan !== 'gold') return null
  const memberships = data.rooms.reduce(
    (sum, room) => sum + room.memberIds.length,
    0,
  )
  return (
    <section className="gold-dashboard">
      <h2>
        <Crown size={20} />
        {t('detailedDashboard')}
      </h2>
      <div className="gold-metrics">
        <div>
          <small>{t('roomTotal')}</small>
          <strong>
            {data.rooms.length} / {demoLimits.gold.rooms}
          </strong>
        </div>
        <div>
          <small>{t('friendTotal')}</small>
          <strong>{data.friends.length}</strong>
        </div>
        <div>
          <small>{t('peopleTotal')}</small>
          <strong>{memberships}</strong>
        </div>
      </div>
      <h3>{t('roomBreakdown')}</h3>
      {data.rooms.length ? (
        data.rooms.map((room) => (
          <div className="room-progress" key={room.id}>
            <span>{room.name}</span>
            <span>
              {room.memberIds.length} / {demoLimits.gold.people}
            </span>
            <progress
              value={room.memberIds.length}
              max={demoLimits.gold.people}
            />
          </div>
        ))
      ) : (
        <p>{t('roomEmpty')}</p>
      )}
    </section>
  )
}
