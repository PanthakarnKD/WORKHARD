import { useLocale } from './locale'
import { useLocalWorkspace } from './localWorkspace'
import { workStatuses, type WorkStatus } from './characterStyle'
import { localDate } from './roomProcessDates'

export default function WorkStatusPicker() {
  const { t } = useLocale()
  const { data, setWorkStatus } = useLocalWorkspace()
  const current = data.status?.date === localDate() ? data.status.value : ''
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
