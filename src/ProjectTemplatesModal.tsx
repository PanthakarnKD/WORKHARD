import { useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Crown,
  FileStack,
  Layers3,
  Lock,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react'
import Modal from './Modal'
import { useTrackingText } from './tracking/ui'
import {
  MAX_PROJECT_TEMPLATES,
  MAX_TEMPLATE_STEPS,
  templateId,
  type ProjectTemplate,
  type TemplateStep,
} from './projectTemplates'
import './project-templates.css'

type DraftTemplate = {
  id?: string
  name: string
  description: string
  steps: TemplateStep[]
}

export default function ProjectTemplatesModal({
  scope,
  templates,
  canUse,
  isExpiredPremium = false,
  maxStepsAllowed = 30,
  projectLimitReached = false,
  projectLimitMessage = '',
  creatorName = '',
  initialDraft,
  onSaveTemplates,
  onQuickCreate,
  onCustomizeCreate,
  onRequestUpgrade,
  onClose,
}: {
  scope: 'personal' | 'room'
  templates: ProjectTemplate[]
  canUse: boolean
  isExpiredPremium?: boolean
  maxStepsAllowed?: number
  projectLimitReached?: boolean
  projectLimitMessage?: string
  creatorName?: string
  initialDraft?: DraftTemplate | null
  onSaveTemplates: (next: ProjectTemplate[]) => Promise<void> | void
  onQuickCreate: (template: ProjectTemplate) => Promise<void> | void
  onCustomizeCreate: (template: ProjectTemplate) => void
  onRequestUpgrade?: () => void
  onClose: () => void
}) {
  const { l } = useTrackingText()
  const [editing, setEditing] = useState<DraftTemplate | null>(() =>
    canUse && initialDraft ? initialDraft : null,
  )
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const atLimit = templates.length >= MAX_PROJECT_TEMPLATES

  const startNewTemplate = () => {
    if (atLimit) {
      setError(
        l(
          `บันทึกได้สูงสุด ${MAX_PROJECT_TEMPLATES} เทมเพลต กรุณาลบเทมเพลตเก่าก่อนเพิ่มใหม่`,
          `Maximum ${MAX_PROJECT_TEMPLATES} templates allowed. Delete an existing template first.`,
        ),
      )
      return
    }
    setError('')
    setEditing({
      name: '',
      description: '',
      steps: [{ name: '', description: '' }],
    })
  }

  const startEditTemplate = (tpl: ProjectTemplate) => {
    setError('')
    setEditing({
      id: tpl.id,
      name: tpl.name,
      description: tpl.description,
      steps: tpl.steps.map((s) => ({ ...s })),
    })
  }

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const cleanName = editing.name.trim()
    const cleanSteps = editing.steps
      .map((s) => ({
        name: s.name.trim(),
        description: s.description.trim(),
      }))
      .filter((s) => s.name.length > 0)

    if (!cleanName) {
      setError(l('กรุณากรอกชื่อเทมเพลต', 'Please enter a template name'))
      return
    }
    if (cleanSteps.length === 0) {
      setError(
        l(
          'กรุณาระบุขั้นตอนการทำงานอย่างน้อย 1 ขั้นตอน',
          'Please add at least 1 workflow step',
        ),
      )
      return
    }
    const isUpdate = Boolean(
      editing.id && templates.some((t) => t.id === editing.id),
    )
    if (!isUpdate && templates.length >= MAX_PROJECT_TEMPLATES) {
      setError(
        l(
          `บันทึกได้สูงสุด ${MAX_PROJECT_TEMPLATES} เทมเพลตเท่านั้น`,
          `You can save up to ${MAX_PROJECT_TEMPLATES} templates only.`,
        ),
      )
      return
    }

    setSaving(true)
    setError('')
    try {
      const nextTemplate: ProjectTemplate = {
        id: isUpdate && editing.id ? editing.id : templateId(),
        name: cleanName.slice(0, 100),
        description: editing.description.trim().slice(0, 500),
        steps: cleanSteps.slice(0, MAX_TEMPLATE_STEPS),
        createdAt: new Date().toISOString(),
        createdByName: creatorName.trim().slice(0, 60) || undefined,
      }
      const nextList = isUpdate
        ? templates.map((t) => (t.id === nextTemplate.id ? nextTemplate : t))
        : [nextTemplate, ...templates].slice(0, MAX_PROJECT_TEMPLATES)
      await onSaveTemplates(nextList)
      setEditing(null)
    } catch {
      setError(
        l(
          'บันทึกเทมเพลตไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
          'Failed to save template. Please try again.',
        ),
      )
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteTemplate = async (id: string) => {
    setBusyId(id)
    setError('')
    try {
      const nextList = templates.filter((t) => t.id !== id)
      await onSaveTemplates(nextList)
      setConfirmDeleteId(null)
    } catch {
      setError(
        l(
          'ลบเทมเพลตไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
          'Failed to delete template. Please try again.',
        ),
      )
    } finally {
      setBusyId(null)
    }
  }

  const handleQuickCreate = async (tpl: ProjectTemplate) => {
    if (projectLimitReached) {
      setError(
        projectLimitMessage ||
          l(
            'สร้างโปรเจกต์ครบโควต้าแล้ว ไม่สามารถสร้างเพิ่มได้',
            'Project limit reached. Cannot create more projects.',
          ),
      )
      return
    }
    setBusyId(tpl.id)
    setError('')
    try {
      await onQuickCreate(tpl)
      onClose()
    } catch {
      setError(
        l(
          'สร้างโปรเจกต์จากเทมเพลตไม่สำเร็จ กรุณาลองใหม่',
          'Could not create project from template. Please try again.',
        ),
      )
    } finally {
      setBusyId(null)
    }
  }

  const moveStep = (index: number, delta: number) => {
    if (!editing) return
    const target = index + delta
    if (target < 0 || target >= editing.steps.length) return
    const next = [...editing.steps]
    ;[next[index], next[target]] = [next[target], next[index]]
    setEditing({ ...editing, steps: next })
  }

  return (
    <Modal
      wide
      title={
        editing
          ? editing.id
            ? l('แก้ไขเทมเพลตโปรเจกต์', 'Edit Project Template')
            : l('บันทึกเทมเพลตโปรเจกต์ (SOP)', 'Save Project Template (SOP)')
          : l('เทมเพลตโปรเจกต์ (SOP)', 'Project Templates (SOP)')
      }
      onClose={onClose}
    >
      <div className="tpl-modal-body">
        {!canUse ? (
          <div className="tpl-locked-card">
            <div className="tpl-locked-icon">
              <Crown size={28} aria-hidden="true" />
            </div>
            <h3>
              {scope === 'personal'
                ? l(
                    'เทมเพลตงานส่วนตัวสำหรับ Gold Member',
                    'Personal Templates for Gold Members',
                  )
                : isExpiredPremium
                  ? l(
                      'Premium Office หมดอายุ Gold Member แล้ว',
                      'Premium Office Gold Membership Expired',
                    )
                  : l(
                      'ปลดล็อกเทมเพลตโปรเจกต์ (SOP)',
                      'Unlock Project Templates (SOP)',
                    )}
            </h3>
            <p>
              {scope === 'personal'
                ? l(
                    'บันทึกชุดขั้นตอนงานที่ใช้ซ้ำบ่อยๆ ได้สูงสุด 5 เทมเพลต และกดสร้างงานใหม่ได้ในคลิกเดียว ไม่ต้องนั่งพิมพ์ขั้นตอนเดิมทุกรอบ',
                    'Save up to 5 reusable workflow templates and create new tasks in one click without retyping every step.',
                  )
                : isExpiredPremium
                  ? l(
                      'เนื่องจากเจ้าของห้องหมดอายุ Gold Member แล้ว สมาชิกทั่วไปจึงไม่สามารถสร้างโปรเจกต์จากเทมเพลตได้ (ยกเว้นสมาชิกที่เป็น Gold Member ยังสามารถใช้งานได้ตามปกติ)',
                      'This Premium Office owner’s Gold Member has expired, so templates are paused for regular members (active Gold Members can still use templates).',
                    )
                  : l(
                      'ใช้งานเทมเพลตโปรเจกต์ (SOP) ได้ฟรีทุกคนในห้อง Premium Office หรือสำหรับสมาชิก Gold Member สูงสุด 5 เทมเพลต',
                      'Project Templates (SOP) are available to everyone in a Premium Office or for active Gold Members (up to 5 templates).',
                    )}
            </p>
            <div className="tpl-locked-perks">
              <span>
                <Sparkles size={14} aria-hidden="true" />
                {l('บันทึกได้สูงสุด 5 เทมเพลต', 'Save up to 5 templates')}
              </span>
              <span>
                <Zap size={14} aria-hidden="true" />
                {l('สร้างโปรเจกต์ใหม่ในคลิกเดียว', '1-click project creation')}
              </span>
            </div>
            <div className="tpl-locked-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={onClose}
              >
                {l('ปิดหน้าต่าง', 'Close')}
              </button>
              {onRequestUpgrade && (
                <button
                  type="button"
                  className="tpl-upgrade-btn"
                  onClick={() => {
                    onClose()
                    onRequestUpgrade()
                  }}
                >
                  <Crown size={15} aria-hidden="true" />
                  {scope === 'personal'
                    ? l('สมัคร Gold Member', 'Get Gold Member')
                    : l('อัปเกรด Gold / Premium', 'Upgrade Gold / Premium')}
                </button>
              )}
            </div>
          </div>
        ) : editing ? (
          <form className="tpl-editor-form" onSubmit={handleSaveDraft}>
            {error && (
              <p className="form-error" role="alert" style={{ margin: 0 }}>
                {error}
              </p>
            )}
            <label className="tpl-field">
              <span>{l('ชื่อเทมเพลต', 'Template name')} *</span>
              <input
                required
                maxLength={100}
                value={editing.name}
                onChange={(e) =>
                  setEditing({ ...editing, name: e.target.value })
                }
                placeholder={l(
                  'เช่น รับพนักงานใหม่ 10 ขั้นตอน, ผลิตสินค้าล็อตใหม่...',
                  'e.g. Employee Onboarding (10 steps), New Production Batch...',
                )}
              />
            </label>
            <label className="tpl-field">
              <span>
                {l('รายละเอียด (ไม่บังคับ)', 'Description (optional)')}
              </span>
              <textarea
                rows={2}
                maxLength={500}
                value={editing.description}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
                }
                placeholder={l(
                  'อธิบายสั้นๆ ว่าเทมเพลตนี้ใช้กับงานประเภทไหน...',
                  'Briefly describe when to use this SOP template...',
                )}
              />
            </label>

            <div className="tpl-steps-header">
              <strong>
                <Layers3 size={15} aria-hidden="true" />
                {l('ชุดขั้นตอนการทำงาน', 'Workflow steps')} (
                {editing.steps.length}/{MAX_TEMPLATE_STEPS})
              </strong>
              <button
                type="button"
                className="tpl-add-step-btn"
                disabled={editing.steps.length >= MAX_TEMPLATE_STEPS}
                onClick={() =>
                  setEditing({
                    ...editing,
                    steps: [...editing.steps, { name: '', description: '' }],
                  })
                }
              >
                <Plus size={14} aria-hidden="true" />
                {l('เพิ่มขั้นตอน', 'Add step')}
              </button>
            </div>

            <div className="tpl-steps-list">
              {editing.steps.map((step, idx) => (
                <div className="tpl-step-row" key={idx}>
                  <span className="tpl-step-num">{idx + 1}</span>
                  <div className="tpl-step-inputs">
                    <input
                      required
                      maxLength={120}
                      value={step.name}
                      onChange={(e) => {
                        const next = [...editing.steps]
                        next[idx] = { ...next[idx], name: e.target.value }
                        setEditing({ ...editing, steps: next })
                      }}
                      placeholder={l(
                        `ชื่อขั้นตอนที่ ${idx + 1}...`,
                        `Step ${idx + 1} name...`,
                      )}
                    />
                    <input
                      maxLength={500}
                      value={step.description}
                      onChange={(e) => {
                        const next = [...editing.steps]
                        next[idx] = {
                          ...next[idx],
                          description: e.target.value,
                        }
                        setEditing({ ...editing, steps: next })
                      }}
                      placeholder={l(
                        'รายละเอียดขั้นตอน (ไม่บังคับ)...',
                        'Step details (optional)...',
                      )}
                      className="tpl-step-desc-input"
                    />
                  </div>
                  <div className="tpl-step-controls">
                    <button
                      type="button"
                      className="icon-button"
                      disabled={idx === 0}
                      aria-label={l('เลื่อนขึ้น', 'Move up')}
                      onClick={() => moveStep(idx, -1)}
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      disabled={idx === editing.steps.length - 1}
                      aria-label={l('เลื่อนลง', 'Move down')}
                      onClick={() => moveStep(idx, 1)}
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-button tpl-del-step"
                      disabled={editing.steps.length <= 1}
                      aria-label={l('ลบขั้นตอน', 'Remove step')}
                      onClick={() =>
                        setEditing({
                          ...editing,
                          steps: editing.steps.filter((_, i) => i !== idx),
                        })
                      }
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="tpl-editor-footer">
              <button
                type="button"
                className="secondary-button"
                disabled={saving}
                onClick={() => {
                  setEditing(null)
                  setError('')
                }}
              >
                {l('ย้อนกลับ', 'Back')}
              </button>
              <button
                type="submit"
                className="primary-action"
                disabled={saving}
              >
                <BookmarkPlus size={15} aria-hidden="true" />
                {saving
                  ? l('กำลังบันทึก...', 'Saving...')
                  : l('บันทึกเทมเพลต', 'Save template')}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="tpl-toolbar">
              <div className="tpl-quota-pill">
                <FileStack size={14} aria-hidden="true" />
                <span>
                  {l('เทมเพลตที่บันทึกไว้', 'Saved templates')}:{' '}
                  <b>
                    {templates.length} / {MAX_PROJECT_TEMPLATES}
                  </b>
                </span>
              </div>
              <button
                type="button"
                className="primary-action tpl-new-btn"
                disabled={atLimit}
                onClick={startNewTemplate}
              >
                <Plus size={15} aria-hidden="true" />
                {l('สร้างเทมเพลตใหม่', 'New template')}
              </button>
            </div>

            {error && (
              <p className="form-error" role="alert" style={{ margin: 0 }}>
                {error}
              </p>
            )}

            {templates.length === 0 ? (
              <div className="tpl-empty-state">
                <FileStack size={32} aria-hidden="true" />
                <h4>
                  {l('ยังไม่มีเทมเพลตโปรเจกต์', 'No project templates yet')}
                </h4>
                <p>
                  {l(
                    'สร้างเทมเพลตชุดขั้นตอนที่ใช้ซ้ำบ่อยๆ เช่น "รับพนักงานใหม่ 10 ขั้นตอน" หรือกดปุ่มบันทึกเป็นเทมเพลตจากโปรเจกต์ที่มีอยู่แล้ว',
                    'Create reusable SOP workflows like "Employee Onboarding (10 steps)" or save any existing project as a template.',
                  )}
                </p>
                <button
                  type="button"
                  className="primary-action"
                  onClick={startNewTemplate}
                >
                  <Plus size={15} aria-hidden="true" />
                  {l('สร้างเทมเพลตแรก', 'Create first template')}
                </button>
              </div>
            ) : (
              <div className="tpl-card-list">
                {templates.map((tpl) => {
                  const exceedsCap = tpl.steps.length > maxStepsAllowed
                  const isBusy = busyId === tpl.id
                  const isConfirmDel = confirmDeleteId === tpl.id
                  return (
                    <article className="tpl-card" key={tpl.id}>
                      <div className="tpl-card-head">
                        <div className="tpl-card-title-wrap">
                          <h4>{tpl.name}</h4>
                          <span className="tpl-step-count-badge">
                            {tpl.steps.length} {l('ขั้นตอน', 'steps')}
                          </span>
                        </div>
                        <div className="tpl-card-icon-actions">
                          <button
                            type="button"
                            className="icon-button"
                            title={l('แก้ไขเทมเพลต', 'Edit template')}
                            aria-label={l('แก้ไขเทมเพลต', 'Edit template')}
                            onClick={() => startEditTemplate(tpl)}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="icon-button tpl-del-step"
                            title={l('ลบเทมเพลต', 'Delete template')}
                            aria-label={l('ลบเทมเพลต', 'Delete template')}
                            onClick={() =>
                              setConfirmDeleteId(isConfirmDel ? null : tpl.id)
                            }
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {tpl.description && (
                        <p className="tpl-card-desc">{tpl.description}</p>
                      )}

                      <div className="tpl-step-preview-chips">
                        {tpl.steps.slice(0, 4).map((s, idx) => (
                          <span className="tpl-step-chip" key={idx}>
                            <b>{idx + 1}.</b> {s.name}
                          </span>
                        ))}
                        {tpl.steps.length > 4 && (
                          <span className="tpl-step-chip is-more">
                            +{tpl.steps.length - 4}{' '}
                            {l('ขั้นตอน', 'more')}
                          </span>
                        )}
                      </div>

                      {exceedsCap && (
                        <p className="tpl-cap-warning">
                          <Lock size={12} aria-hidden="true" />
                          {l(
                            `ห้องนี้รองรับสูงสุด ${maxStepsAllowed} ขั้นตอน ระบบจะใช้ ${maxStepsAllowed} ขั้นตอนแรก`,
                            `This workspace allows up to ${maxStepsAllowed} steps; the first ${maxStepsAllowed} steps will be used.`,
                          )}
                        </p>
                      )}

                      {isConfirmDel ? (
                        <div className="tpl-confirm-del-bar">
                          <span>
                            {l('ยืนยันลบเทมเพลตนี้?', 'Delete this template?')}
                          </span>
                          <div>
                            <button
                              type="button"
                              className="secondary-button"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              {l('ยกเลิก', 'Cancel')}
                            </button>
                            <button
                              type="button"
                              className="tpl-danger-btn"
                              disabled={isBusy}
                              onClick={() => void handleDeleteTemplate(tpl.id)}
                            >
                              {isBusy
                                ? l('กำลังลบ...', 'Deleting...')
                                : l('ยืนยันลบ', 'Delete')}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="tpl-card-actions">
                          <button
                            type="button"
                            className="primary-action tpl-use-now-btn"
                            disabled={isBusy || projectLimitReached}
                            title={
                              projectLimitReached ? projectLimitMessage : undefined
                            }
                            onClick={() => void handleQuickCreate(tpl)}
                          >
                            <Zap size={14} aria-hidden="true" />
                            {isBusy
                              ? l('กำลังสร้าง...', 'Creating...')
                              : l('สร้างทันที', 'Create now')}
                          </button>
                          <button
                            type="button"
                            className="secondary-button tpl-customize-btn"
                            disabled={isBusy || projectLimitReached}
                            onClick={() => {
                              onClose()
                              onCustomizeCreate(tpl)
                            }}
                          >
                            <Pencil size={13} aria-hidden="true" />
                            {scope === 'room'
                              ? l('เลือกผู้รับผิดชอบก่อน', 'Assign & edit')
                              : l('แก้ไขก่อนสร้าง', 'Edit first')}
                          </button>
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
