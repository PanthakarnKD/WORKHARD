import { lazy, Suspense, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import type { DocumentSnapshot } from 'firebase/firestore'
import { CheckCircle2, ChevronDown, Crown, FileStack, History, Trash2, UserRound } from 'lucide-react'
import Modal from '../Modal'
import { useLocalWorkspace } from '../localWorkspace'
import { useAuth } from '../authContext'
import { useLocale } from '../locale'
import ProjectTemplatesModal from '../ProjectTemplatesModal'
import {
  canUseProjectTemplates,
  MAX_PROJECT_TEMPLATES,
  type ProjectTemplate,
} from '../projectTemplates'
import { PersonalTaskCreator, PersonalTaskList } from './PersonalTaskUI'
import { createTask, listTasks, updateTask } from './service'
import { personalStepLimits, personalTaskLimits } from './personalLimits'
import { trackingId, type TrackingTask } from './model'
import { useTrackingText } from './ui'
import { TaskListSkeleton } from '../components/Skeleton'
import './tracking.css'
import './personal-tasks.css'

const GoldStoreModal = lazy(() => import('../GoldStoreModal'))

export default function TrackingPage() {
  const { taskId } = useParams()
  const { data, toggleStarPersonalTask, savePersonalTemplates } =
    useLocalWorkspace()
  const { user } = useAuth()
  const { t } = useLocale()
  const workspaceId = user?.uid ?? data.id
  const actor = {
    id: workspaceId,
    name: data.nickname || user?.displayName || user?.email || workspaceId,
  }
  return (
    <TaskList
      workspaceId={workspaceId}
      actor={actor}
      plan={data.plan}
      signedIn={Boolean(user)}
      authNote={t('authRequiredTasks')}
      initialExpandedId={taskId ?? null}
      starredIds={data.starredPersonalTaskIds}
      templates={data.personalTemplates}
      onSaveTemplates={savePersonalTemplates}
      onToggleStar={toggleStarPersonalTask}
    />
  )
}
function TaskList({
  workspaceId,
  actor,
  plan,
  signedIn,
  authNote,
  initialExpandedId,
  starredIds,
  templates,
  onSaveTemplates,
  onToggleStar,
}: {
  workspaceId: string
  actor: { id: string; name: string }
  plan: 'member' | 'gold'
  signedIn: boolean
  authNote: string
  initialExpandedId?: string | null
  starredIds: string[]
  templates: ProjectTemplate[]
  onSaveTemplates: (next: ProjectTemplate[]) => void
  onToggleStar: (taskId: string) => void
}) {
  const { l } = useTrackingText()
  const client = useQueryClient()
  const [editing, setEditing] = useState<TrackingTask | 'new' | null>(null)
  const [templatePrefill, setTemplatePrefill] =
    useState<ProjectTemplate | null>(null)
  const [templatesModalOpen, setTemplatesModalOpen] = useState(false)
  const [templateDraft, setTemplateDraft] = useState<{
    name: string
    description: string
    steps: { name: string; description: string }[]
  } | null>(null)
  const [goldStoreOpen, setGoldStoreOpen] = useState(false)
  const [limitAlertOpen, setLimitAlertOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyTab, setHistoryTab] = useState<'completed' | 'deleted'>(
    'completed',
  )
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null)
  const canUseTemplates = canUseProjectTemplates({
    scope: 'personal',
    userPlan: plan,
  })
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])
  const result = useInfiniteQuery({
    queryKey: ['tracking-list', workspaceId],
    enabled: signedIn || !authNote,
    initialPageParam: undefined as DocumentSnapshot | undefined,
    queryFn: ({ pageParam }) => listTasks(workspaceId, pageParam),
    getNextPageParam: (page) => page.cursor,
    retry: false,
  })
  const allTasks = result.data?.pages.flatMap((p) => p.items) ?? []
  const tasks = allTasks.filter(
    (item) => item.state !== 'CANCELLED' && item.state !== 'ARCHIVED',
  )
  const completedHistory = allTasks.filter(
    (item) =>
      item.state === 'ARCHIVED' ||
      item.state === 'CLOSED' ||
      (item.state !== 'CANCELLED' &&
        item.processes.length > 0 &&
        item.processes.every((p) => p.status === 'COMPLETED')),
  )
  const deletedHistory = allTasks.filter((item) => item.state === 'CANCELLED')
  const limit = personalTaskLimits[plan]
  const full = tasks.length >= limit
  const formatDate = (stamp: number | null) => {
    if (stamp === null) return ''
    const d = new Date(stamp)
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
  }
  return (
    <div className="content tracking-page">
      <div className="section-heading">
        <div>
          <h1>{l('งานส่วนตัว', 'Personal tasks')}</h1>
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="tpl-trigger-btn"
            disabled={!signedIn}
            onClick={() => setHistoryOpen(true)}
          >
            <History size={15} aria-hidden="true" />
            {l('ประวัติงาน', 'History')} (
            {completedHistory.length + deletedHistory.length})
          </button>
          <button
            type="button"
            className={`tpl-trigger-btn ${!canUseTemplates ? 'is-locked' : ''}`}
            disabled={!signedIn}
            onClick={() => {
              setTemplateDraft(null)
              setTemplatesModalOpen(true)
            }}
          >
            {canUseTemplates ? (
              <FileStack size={15} aria-hidden="true" />
            ) : (
              <Crown size={15} aria-hidden="true" />
            )}
            {l('เทมเพลต', 'Templates')} ({templates.length}/{MAX_PROJECT_TEMPLATES})
          </button>
          <button
            className="primary-action"
            onClick={() => {
              if (full) {
                setLimitAlertOpen(true)
                return
              }
              setTemplatePrefill(null)
              setEditing('new')
            }}
            disabled={result.isError || result.isLoading}
          >
            {l('สร้างงาน', 'Create task')}
          </button>
        </div>
      </div>
      {result.isSuccess && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            marginBottom: 12,
          }}
        >
          <p role="status" style={{ margin: 0 }}>
            {l('งานส่วนตัวที่สร้าง', 'Personal tasks created')}: {tasks.length}
            {result.hasNextPage ? '+' : ''} / {limit}
            {full && l(' · ถึงขีดจำกัดสมาชิกแล้ว', ' · Member limit reached')}
          </p>
          {full && plan !== 'gold' && (
            <button
              type="button"
              onClick={() => setGoldStoreOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '5px 12px',
                borderRadius: 999,
                border: '1px solid #f59e0b',
                background: 'linear-gradient(135deg, #fef3c7, #fde68a)',
                color: '#92400e',
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              <Crown size={13} aria-hidden="true" />
              {l('ปลดล็อก 30 งาน · Gold Member', 'Unlock 30 tasks · Gold Member')}
            </button>
          )}
        </div>
      )}
      {!signedIn && (
        <p className="local-notice" role="status">
          {authNote}
        </p>
      )}
      {result.isLoading && (
        <TaskListSkeleton
          count={3}
          label={l('กำลังโหลดงาน...', 'Loading tasks...')}
        />
      )}
      {result.isError && (
        <div role="alert" className="form-error">
          {l('โหลดข้อมูลงานไม่สำเร็จ', 'Could not load tasks')}{' '}
          <button onClick={() => result.refetch()}>
            {l('ลองใหม่', 'Retry')}
          </button>
        </div>
      )}
      {result.isSuccess && (
        <>
          <PersonalTaskList
            tasks={tasks}
            now={now}
            initialExpandedId={initialExpandedId}
            starredIds={starredIds}
            onToggleStar={onToggleStar}
            onSaveAsTemplate={(task) => {
              setTemplateDraft({
                name: task.name,
                description: task.description,
                steps: task.processes.length
                  ? task.processes.map((p) => ({
                      name: p.name,
                      description: p.description ?? '',
                    }))
                  : [{ name: task.name, description: task.description }],
              })
              setTemplatesModalOpen(true)
            }}
            onArchiveTask={async (task) => {
              await updateTask(
                workspaceId,
                task.id,
                actor,
                { type: 'task_archived', text: 'Archived completed task' },
                (current, stamp) => ({
                  ...current,
                  state: 'ARCHIVED',
                  closedAt: current.closedAt ?? stamp,
                  updatedAt: stamp,
                }),
              )
              await client.invalidateQueries({
                queryKey: ['tracking-list', workspaceId],
              })
              import('../lib/serverApi')
                .then(({ claimProjectRewardViaServer }) =>
                  claimProjectRewardViaServer(),
                )
                .then((res) => {
                  if (res.ok && res.data.awarded > 0) {
                    window.dispatchEvent(
                      new CustomEvent('workhard:toast', {
                        detail: {
                          kind: 'success',
                          message: l(
                            `เก็บเข้าประวัติแล้ว! รับรางวัลปิดงาน +${res.data.awarded} Gold`,
                            `Archived! Earned +${res.data.awarded} Gold completion reward`,
                          ),
                        },
                      }),
                    )
                  } else {
                    window.dispatchEvent(
                      new CustomEvent('workhard:toast', {
                        detail: {
                          kind: 'success',
                          message: l(
                            'เก็บงานเข้าประวัติเรียบร้อยแล้ว',
                            'Task archived to history',
                          ),
                        },
                      }),
                    )
                  }
                })
                .catch(() => {})
            }}
            onEditTask={(task) => {
              setTemplatePrefill(null)
              setEditing(task)
            }}
            onDeleteTask={async (task) => {
              await updateTask(
                workspaceId,
                task.id,
                actor,
                { type: 'task_cancelled', text: 'Deleted personal task' },
                (current, stamp) => ({
                  ...current,
                  state: 'CANCELLED',
                  updatedAt: stamp,
                }),
              )
              await client.invalidateQueries({
                queryKey: ['tracking-list', workspaceId],
              })
            }}
            onChangeProcessStatus={async (task, processId, nextStatus) => {
              await updateTask(
                workspaceId,
                task.id,
                actor,
                {
                  type: 'process_status_changed',
                  processId,
                  text: nextStatus,
                },
                (current, stamp) => {
                  const nextProcesses = current.processes.map((p) =>
                    p.id === processId
                      ? {
                        ...p,
                        status: nextStatus,
                        progress:
                          nextStatus === 'COMPLETED'
                            ? 100
                            : nextStatus === 'IN_PROGRESS'
                              ? Math.max(25, Math.min(p.progress, 90))
                              : 0,
                        statusHistory: [
                          ...p.statusHistory,
                          {
                            status: nextStatus,
                            at: stamp,
                            actor,
                          },
                        ],
                      }
                      : p,
                  )
                  const allDone =
                    nextProcesses.length > 0 &&
                    nextProcesses.every((p) => p.status === 'COMPLETED')
                  return {
                    ...current,
                    processes: nextProcesses,
                    state: allDone ? 'CLOSED' : 'OPEN',
                    closedAt: allDone ? stamp : null,
                    updatedAt: stamp,
                  }
                },
              )
              await client.invalidateQueries({
                queryKey: ['tracking-list', workspaceId],
              })
            }}
            onPostponeProcess={async (task, processId, dueDateMs, reason) => {
              await updateTask(
                workspaceId,
                task.id,
                actor,
                {
                  type: 'due_changed',
                  processId,
                  text: reason || 'Updated step due date',
                },
                (current, stamp) => ({
                  ...current,
                  processes: current.processes.map((p) =>
                    p.id === processId
                      ? {
                        ...p,
                        dueDate: dueDateMs,
                        originalDue: p.originalDue ?? p.dueDate ?? dueDateMs,
                        dueHistory: [
                          ...p.dueHistory,
                          {
                            original: p.originalDue ?? p.dueDate ?? dueDateMs,
                            previous: p.dueDate,
                            next: dueDateMs,
                            reason,
                            at: stamp,
                            actor,
                          },
                        ],
                      }
                      : p,
                  ),
                  updatedAt: stamp,
                }),
              )
              await client.invalidateQueries({
                queryKey: ['tracking-list', workspaceId],
              })
            }}
          />
          {result.hasNextPage && (
            <div>
              <p>
                {l(
                  'สถิติแสดงเฉพาะรายการที่โหลดแล้ว',
                  'Statistics cover loaded tasks only',
                )}
              </p>
              <button
                onClick={() => result.fetchNextPage()}
                disabled={result.isFetchingNextPage}
              >
                {l('โหลดงานเพิ่ม', 'Load more tasks')}
              </button>
            </div>
          )}
        </>
      )}
      {editing && (
        <PersonalTaskCreator
          actor={actor}
          initialTask={editing === 'new' ? undefined : editing}
          initialTemplate={editing === 'new' ? templatePrefill : null}
          maxSteps={personalStepLimits[plan]}
          onRequestGold={() => {
            setEditing(null)
            setTemplatePrefill(null)
            setGoldStoreOpen(true)
          }}
          onClose={() => {
            setEditing(null)
            setTemplatePrefill(null)
          }}
          onSave={async (task) => {
            if (editing === 'new') {
              await createTask(workspaceId, task, plan)
            } else {
              await updateTask(
                workspaceId,
                editing.id,
                actor,
                { type: 'task_edited', text: task.name },
                (current, stamp) => {
                  const allDone =
                    task.processes.length > 0 &&
                    task.processes.every((p) => p.status === 'COMPLETED')
                  const nextState =
                    current.state === 'CANCELLED'
                      ? 'CANCELLED'
                      : allDone
                        ? 'CLOSED'
                        : 'OPEN'
                  return {
                    ...current,
                    name: task.name,
                    description: task.description,
                    dueDate: task.dueDate,
                    originalDue: current.originalDue ?? task.dueDate,
                    processes: task.processes,
                    state: nextState,
                    closedAt:
                      nextState === 'CLOSED'
                        ? (current.closedAt ?? stamp)
                        : null,
                    updatedAt: stamp,
                  }
                },
              )
            }
            await client.invalidateQueries({
              queryKey: ['tracking-list', workspaceId],
            })
          }}
        />
      )}
      {templatesModalOpen && (
        <ProjectTemplatesModal
          scope="personal"
          templates={templates}
          canUse={canUseTemplates}
          maxStepsAllowed={personalStepLimits[plan]}
          projectLimitReached={full}
          projectLimitMessage={l(
            `สร้างงานส่วนตัวครบโควต้าแล้ว (${tasks.length}/${limit} งาน)`,
            `Personal task limit reached (${tasks.length}/${limit} tasks)`,
          )}
          creatorName={actor.name}
          initialDraft={templateDraft}
          onSaveTemplates={(next) => {
            onSaveTemplates(next)
          }}
          onQuickCreate={async (tpl) => {
            const stamp = Date.now()
            const maxSteps = personalStepLimits[plan]
            const newTask: TrackingTask = {
              id: `WH-T-${trackingId()}`,
              name: tpl.name,
              description: tpl.description,
              project: '',
              department: '',
              priority: 'MEDIUM',
              createdBy: actor,
              createdAt: stamp,
              updatedAt: stamp,
              startDate: null,
              dueDate: null,
              originalDue: null,
              state: 'OPEN',
              closedAt: null,
              tags: [],
              watchers: [],
              notes: '',
              attachments: [],
              dueHistory: [],
              processes: tpl.steps.slice(0, maxSteps).map((s) => ({
                id: trackingId(),
                name: s.name,
                description: s.description,
                priority: 'MEDIUM',
                startDate: null,
                dueDate: null,
                originalDue: null,
                estimateMinutes: 0,
                weight: 1,
                progress: 0,
                mode: 'SEQUENTIAL',
                dependencies: [],
                delayCause: 'UNKNOWN',
                checklist: [],
                notes: '',
                attachments: [],
                status: 'NOT_STARTED',
                statusHistory: [{ status: 'NOT_STARTED', at: stamp, actor }],
                assignments: [{ people: [actor], at: stamp, actor, reason: '' }],
                dueHistory: [],
              })),
            }
            await createTask(workspaceId, newTask, plan)
            await client.invalidateQueries({
              queryKey: ['tracking-list', workspaceId],
            })
            window.dispatchEvent(
              new CustomEvent('workhard:toast', {
                detail: {
                  kind: 'success',
                  message: l(
                    `สร้างงานส่วนตัว "${newTask.name}" จากเทมเพลตแล้ว`,
                    `Created personal task "${newTask.name}" from template`,
                  ),
                },
              }),
            )
          }}
          onCustomizeCreate={(tpl) => {
            setTemplatePrefill(tpl)
            setEditing('new')
          }}
          onRequestUpgrade={() => setGoldStoreOpen(true)}
          onClose={() => {
            setTemplatesModalOpen(false)
            setTemplateDraft(null)
          }}
        />
      )}
      {limitAlertOpen && (
        <Modal
          title={l('ครบโควต้างานส่วนตัวแล้ว', 'Personal Task Limit Reached')}
          onClose={() => setLimitAlertOpen(false)}
        >
          <div className="quota-alert-body" role="alert">
            <div className="quota-alert-icon">
              <Crown size={24} aria-hidden="true" />
            </div>
            <h3>
              {l(
                `สร้างงานส่วนตัวครบโควต้าแล้ว (${tasks.length}/${limit} งาน)`,
                `Personal task limit reached (${tasks.length}/${limit} tasks)`,
              )}
            </h3>
            <p>
              {plan === 'gold'
                ? l(
                    `คุณสร้างงานส่วนตัวครบโควต้าสูงสุด ${limit} งานแล้ว กรุณาลบงานเก่าที่ไม่ใช้แล้วก่อนสร้างงานใหม่`,
                    `You have reached the maximum of ${limit} personal tasks. Delete an older task to create a new one.`,
                  )
                : l(
                    `สมาชิกทั่วไปสร้างงานส่วนตัวได้สูงสุด ${limit} งาน อัปเกรดเป็น Gold Member เพื่อปลดล็อกได้ถึง 30 งานและสูงสุด 30 ขั้นตอนต่องาน`,
                    `Free members can create up to ${limit} personal tasks. Upgrade to Gold Member to unlock 30 tasks and 30 steps per task.`,
                  )}
            </p>
            <div className="quota-alert-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setLimitAlertOpen(false)}
              >
                {l('ปิดหน้าต่าง', 'Close')}
              </button>
              {plan !== 'gold' && (
                <button
                  type="button"
                  className="tpl-upgrade-btn"
                  onClick={() => {
                    setLimitAlertOpen(false)
                    setGoldStoreOpen(true)
                  }}
                >
                  <Crown size={15} aria-hidden="true" />
                  {l('ปลดล็อก 30 งาน · Gold Member', 'Unlock 30 tasks · Gold Member')}
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
      {historyOpen && (
        <Modal
          wide
          title={l('ประวัติโปรเจกต์งานส่วนตัว', 'Personal Task History')}
          onClose={() => setHistoryOpen(false)}
        >
          <div className="history-modal-body">
            <div className="history-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={historyTab === 'completed'}
                className={`history-tab-btn ${historyTab === 'completed' ? 'is-active' : ''}`}
                onClick={() => setHistoryTab('completed')}
              >
                <CheckCircle2 size={14} aria-hidden="true" />
                {l('งานที่เสร็จแล้ว', 'Completed')} ({completedHistory.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={historyTab === 'deleted'}
                className={`history-tab-btn ${historyTab === 'deleted' ? 'is-active' : ''}`}
                onClick={() => setHistoryTab('deleted')}
              >
                <Trash2 size={14} aria-hidden="true" />
                {l('งานที่ลบแล้ว', 'Deleted')} ({deletedHistory.length})
              </button>
            </div>

            {(() => {
              const list =
                historyTab === 'completed' ? completedHistory : deletedHistory
              if (list.length === 0) {
                return (
                  <p className="history-empty">
                    {historyTab === 'completed'
                      ? l(
                          'ยังไม่มีงานส่วนตัวที่ทำเสร็จแล้ว',
                          'No completed personal tasks yet',
                        )
                      : l(
                          'ยังไม่มีงานส่วนตัวที่ลบแล้ว',
                          'No deleted personal tasks yet',
                        )}
                  </p>
                )
              }
              return (
                <div className="history-list">
                  {list.map((task) => {
                    const isExpanded = expandedHistoryId === task.id
                    return (
                      <article
                        className={`history-item-card ${historyTab === 'deleted' ? 'is-trash' : ''}`}
                        key={task.id}
                      >
                        <div className="history-item-head">
                          <button
                            type="button"
                            className="history-item-trigger"
                            aria-expanded={isExpanded}
                            onClick={() =>
                              setExpandedHistoryId(isExpanded ? null : task.id)
                            }
                          >
                            <div className="history-item-title-block">
                              <div className="history-item-title-row">
                                <h3>{task.name}</h3>
                                <span
                                  className={`history-badge ${historyTab === 'deleted' ? 'is-trash' : 'is-done'}`}
                                >
                                  {historyTab === 'deleted' ? (
                                    <>
                                      <Trash2 size={11} aria-hidden="true" />
                                      {l('ลบแล้ว', 'Deleted')}
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle2 size={11} aria-hidden="true" />
                                      {l('เสร็จสมบูรณ์', 'Completed')}
                                    </>
                                  )}
                                </span>
                                <span className="history-badge is-steps">
                                  {task.processes.length} {l('ขั้นตอน', 'steps')}
                                </span>
                              </div>
                              <div className="history-item-meta">
                                <span>
                                  <UserRound
                                    size={11}
                                    style={{ verticalAlign: -1, marginRight: 3 }}
                                    aria-hidden="true"
                                  />
                                  {l('ผู้รับผิดชอบ', 'Owner')}: <b>{actor.name}</b>
                                </span>
                                {task.dueDate !== null && (
                                  <span>
                                    {l('กำหนดส่ง', 'Due')}:{' '}
                                    <b>{formatDate(task.dueDate)}</b>
                                  </span>
                                )}
                              </div>
                            </div>
                            <ChevronDown
                              size={17}
                              className={`history-item-chevron ${isExpanded ? 'is-open' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="history-item-body">
                            {task.description && (
                              <p className="history-item-desc">
                                {task.description}
                              </p>
                            )}

                            {task.processes.length > 0 && (
                              <div className="history-steps-list">
                                {task.processes.map((proc, sIdx) => (
                                  <div className="history-step-row" key={proc.id}>
                                    <span className="history-step-idx">
                                      {sIdx + 1}
                                    </span>
                                    <div className="history-step-content">
                                      <div className="history-step-top">
                                        <strong>{proc.name}</strong>
                                        <span className="history-step-assignee">
                                          <UserRound size={11} aria-hidden="true" />
                                          {actor.name}
                                        </span>
                                      </div>
                                      {proc.description && (
                                        <p className="history-step-desc">
                                          {proc.description}
                                        </p>
                                      )}
                                      {proc.dueDate !== null && (
                                        <span className="history-step-due">
                                          {l('กำหนดส่งขั้นตอน', 'Step due')}:{' '}
                                          {formatDate(proc.dueDate)}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </article>
                    )
                  })}
                </div>
              )
            })()}
          </div>
        </Modal>
      )}
      {goldStoreOpen && (
        <Suspense fallback={null}>
          <GoldStoreModal
            initialTab="member"
            onClose={() => setGoldStoreOpen(false)}
          />
        </Suspense>
      )}
    </div>
  )
}
