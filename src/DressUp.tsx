import { useCallback, useState } from 'react'
import { Shirt } from 'lucide-react'
import Character from './Character'
import {
  bottomStyles,
  hatStyles,
  topStyles,
  type Outfit,
} from './characterStyle'
import { useLocale } from './locale'
import { useLocalWorkspace } from './localWorkspace'
import Modal from './Modal'

export default function DressUp() {
  const { t, locale } = useLocale()
  const { data, setOutfit } = useLocalWorkspace()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<Outfit>(data.outfit)
  const close = useCallback(() => setOpen(false), [])
  const animal = data.avatar.type === 'animal' ? data.avatar.animal : 'cat'
  const label = (name: readonly [string, string]) =>
    name[locale === 'th' ? 1 : 0]
  return (
    <>
      <button
        className="dress-up-trigger"
        onClick={() => {
          setDraft(data.outfit)
          setOpen(true)
        }}
      >
        <Shirt size={15} /> {t('dressUp')}
      </button>
      {open && (
        <Modal title={t('dressUp')} onClose={close}>
          <div className="dress-preview">
            <Character animal={animal} outfit={draft} />
          </div>
          <div className="dress-options">
            <fieldset>
              <legend>{t('tops')}</legend>
              <div className="dress-grid">
                {topStyles.map((style, index) => (
                  <button
                    type="button"
                    key={style.name[0]}
                    aria-pressed={draft.top === index}
                    onClick={() => setDraft({ ...draft, top: index })}
                  >
                    <i style={{ background: style.color }} />
                    {label(style.name)}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>{t('bottoms')}</legend>
              <div className="dress-grid">
                {bottomStyles.map((style, index) => (
                  <button
                    type="button"
                    key={style.name[0]}
                    aria-pressed={draft.bottom === index}
                    onClick={() => setDraft({ ...draft, bottom: index })}
                  >
                    <i style={{ background: style.color }} />
                    {label(style.name)}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>{t('hats')}</legend>
              <div className="dress-grid">
                <button
                  type="button"
                  aria-pressed={draft.hat === -1}
                  onClick={() => setDraft({ ...draft, hat: -1 })}
                >
                  {t('noHat')}
                </button>
                {hatStyles.map((style, index) => (
                  <button
                    type="button"
                    key={style.name[0]}
                    aria-pressed={draft.hat === index}
                    onClick={() => setDraft({ ...draft, hat: index })}
                  >
                    <i style={{ background: style.color }} />
                    {label(style.name)}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
          <div className="form-actions">
            <button onClick={close}>{t('cancel')}</button>
            <button
              className="primary-action"
              onClick={() => {
                setOutfit(draft)
                close()
              }}
            >
              {t('save')}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
