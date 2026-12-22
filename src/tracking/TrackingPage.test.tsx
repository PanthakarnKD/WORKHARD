// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { LocaleProvider } from '../locale'
import { LocalWorkspaceProvider } from '../localWorkspace'
import TrackingPage from './TrackingPage'
import TaskDetail from './TaskDetail'
import { createTask, getTask, updateTask } from './service'
import type { TrackingTask } from './model'

vi.mock('./service', () => ({
  listTasks: vi.fn(async () => ({ items: [], cursor: undefined })),
  createTask: vi.fn(async () => 'WH-T-test'),
  getTask: vi.fn(),
  updateTask: vi.fn(),
  listActivity: vi.fn(async () => ({ items: [], cursor: undefined })),
  uploadAttachment: vi.fn(),
}))
function mount(node: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <LocaleProvider>
      <LocalWorkspaceProvider>
        <QueryClientProvider client={client}>
          <MemoryRouter>{node}</MemoryRouter>
        </QueryClientProvider>
      </LocalWorkspaceProvider>
    </LocaleProvider>,
  )
}
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.clearAllMocks()
})
test('creates a task using the data service', async () => {
  localStorage.setItem('workhard-language', 'en')
  mount(<TrackingPage />)
  const create = await screen.findByRole('button', { name: 'Create task' })
  await vi.waitFor(() =>
    expect((create as HTMLButtonElement).disabled).toBe(false),
  )
  fireEvent.click(create)
  const dialog = screen.getByRole('dialog', { name: 'Create task' })
  fireEvent.change(within(dialog).getByLabelText('Task name'), {
    target: { value: 'Inspection' },
  })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
  await vi.waitFor(() => expect(createTask).toHaveBeenCalled())
  expect(vi.mocked(createTask).mock.calls[0][1].name).toBe('Inspection')
})
test('adds a process and records a status change', async () => {
  localStorage.setItem('workhard-language', 'en')
  const actor = { id: 'person', name: 'Person' }
  let task: TrackingTask = {
    id: 'WH-T-test',
    name: 'Inspection',
    description: '',
    project: '',
    department: '',
    priority: 'MEDIUM',
    createdBy: actor,
    createdAt: 1,
    updatedAt: 1,
    startDate: null,
    dueDate: null,
    originalDue: null,
    state: 'OPEN',
    closedAt: null,
    tags: [],
    watchers: [],
    notes: '',
    attachments: [],
    processes: [],
    dueHistory: [],
  }
  vi.mocked(getTask).mockImplementation(async () => task)
  vi.mocked(updateTask).mockImplementation(
    async (_workspace, _id, _actor, _event, edit) => {
      task = { ...edit(task, Date.now()), updatedAt: task.updatedAt + 1 }
    },
  )
  mount(
    <TaskDetail
      workspaceId="workspace"
      id={task.id}
      actor={actor}
      people={[actor]}
    />,
  )
  fireEvent.click(await screen.findByRole('button', { name: 'Add process' }))
  const dialog = screen.getByRole('dialog', { name: 'Add process' })
  fireEvent.change(within(dialog).getByLabelText('Process name'), {
    target: { value: 'Quality' },
  })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
  await screen.findByRole('heading', { name: '1. Quality' })
  fireEvent.change(screen.getByLabelText('Status'), {
    target: { value: 'IN_PROGRESS' },
  })
  await vi.waitFor(() => expect(task.processes[0].status).toBe('IN_PROGRESS'))
  expect(task.processes[0].statusHistory.at(-1)?.actor).toEqual(actor)
})
