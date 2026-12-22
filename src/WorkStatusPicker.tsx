import { useLocale } from './locale'
import { useLocalWorkspace } from './localWorkspace'
import { workStatuses, type WorkStatus } from './characterStyle'

export default function WorkStatusPicker() {
  const { t } = useLocale()
  const { data, setWorkStatus } = useLocalWorkspace()
  const today = new Date()
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const current = data.status?.date === date ? data.status.value : ''
  return (
    <div className="work-status-picker">
      <label>
        {t('workStatus')}
        <select
          value={current}
          onChange={(event) => setWorkStatus(event.target.value as WorkStatus)}
        >
          <option value="" disabled>
            {t('selectStatus')}
          </option>
          {workStatuses.map((status) => (
            <option key={status} value={status}>
              {t(status)}
            </option>
          ))}
        </select>
      </label>
      <small>{t('statusLocalNote')}</small>
    </div>
  )
}
