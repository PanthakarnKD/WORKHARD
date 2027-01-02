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
import { LocaleProvider } from './locale'
import { LocalWorkspaceProvider } from './localWorkspace'
import { initialRoomScene, roomSceneSchema } from './roomScene'
import { localDate } from './roomProcessDates'
import DashboardPage from './DashboardPage'
import { dashboardGroups, dashboardItems } from './dashboardData'

vi.mock('./tracking/service', () => ({
  listTasks: vi.fn(async () => ({ items: [], cursor: undefined })),
}))

function offset(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return localDate(date)
}

function roomFixture() {
  const process = (id: string, days: number, assigneeId = 'owner') => ({
    id,
    name: id,
    assigneeId,
    assigneeName: 'Owner',
    completed: false,
    dueDate: offset(days),
  })
  return {
    id: 'room-1',
    name: 'Studio',
    description: '',
    createdAt: '',
    memberIds: [],
    scene: roomSceneSchema.parse({
      ...initialRoomScene(),
      projects: [
        {
          id: 'project',
          name: 'Product',
          description: '',
          dueDate: '',
          createdAt: '',
          processes: [
            process('Late', -2),
            process('Today', 0),
            process('Day seven', 7),
            process('Later', 8),
            process('Other person', 1, 'friend'),
          ],
        },
      ],
    }),
  }
}

afterEach(() => {
  cleanup()
  localStorage.clear()
})

test('groups all upcoming deadlines through day seven and excludes other assignees', () => {
  const items = dashboardItems([roomFixture()], 'me', [])
  const groups = dashboardGroups(items)
  expect(groups.overdue.map((i) => i.name)).toEqual(['Late'])
  expect(groups.soon.map((i) => i.name)).toEqual(['Today', 'Day seven'])
  expect(groups.later.map((i) => i.name)).toEqual(['Later'])
  expect(groups.nearest?.name).toBe('Today')
})

test('updates a room process directly from the dashboard', () => {
  localStorage.setItem('workhard-language', 'en')
  localStorage.setItem(
    'workhard-local-workspace-v1',
    JSON.stringify({
      id: 'me',
      nickname: 'Owner',
      friends: [],
      rooms: [roomFixture()],
    }),
  )
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <LocaleProvider>
      <LocalWorkspaceProvider>
        <QueryClientProvider client={client}>
          <MemoryRouter>
            <DashboardPage />
          </MemoryRouter>
        </QueryClientProvider>
      </LocalWorkspaceProvider>
    </LocaleProvider>,
  )
  const card = screen.getByRole('heading', { name: 'Late' }).closest('article')!
  fireEvent.click(within(card).getByRole('button', { name: 'Post update' }))
  const dialog = screen.getByRole('dialog')
  fireEvent.change(
    within(dialog).getByLabelText('What are you working on or waiting for?'),
    {
      target: { value: 'Waiting for parts' },
    },
  )
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
  const saved = JSON.parse(
    localStorage.getItem('workhard-local-workspace-v1') ?? '{}',
  )
  expect(saved.rooms[0].scene.projects[0].processes[0].updates[0].text).toBe(
    'Waiting for parts',
  )
})

test('hides overdue and 7-day sections when there are no matching tasks', () => {
  localStorage.setItem('workhard-language', 'th')
  localStorage.setItem(
    'workhard-local-workspace-v1',
    JSON.stringify({
      id: 'me',
      nickname: 'Owner',
      friends: [],
      rooms: [],
    }),
  )
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <LocaleProvider>
      <LocalWorkspaceProvider>
        <QueryClientProvider client={client}>
          <MemoryRouter>
            <DashboardPage />
          </MemoryRouter>
        </QueryClientProvider>
      </LocalWorkspaceProvider>
    </LocaleProvider>,
  )
  expect(screen.queryByText(/งานเลยกำหนด/)).toBeNull()
  expect(screen.queryByText(/งานที่ต้องส่งภายใน 7 วัน/)).toBeNull()
  expect(screen.queryByText(/กำหนดส่งใกล้ที่สุด/)).toBeNull()
})

test('groups all tasks into collapsible Office bars showing pending and in-progress counts', () => {
  localStorage.setItem('workhard-language', 'th')
  localStorage.setItem(
    'workhard-local-workspace-v1',
    JSON.stringify({
      id: 'me',
      nickname: 'Owner',
      friends: [],
      rooms: [
        {
          id: 'r-new',
          name: 'Office New product',
          description: '',
          createdAt: '',
          memberIds: [],
          scene: roomSceneSchema.parse({
            ...initialRoomScene(),
            projects: [
              {
                id: 'p-1',
                name: 'Launch',
                description: '',
                dueDate: '',
                createdAt: '',
                processes: [
                  {
                    id: 's1',
                    name: 'Step 1',
                    assigneeId: 'owner',
                    assigneeName: 'Owner',
                    status: 'assigned',
                    completed: false,
                    dueDate: offset(10),
                  },
                  {
                    id: 's2',
                    name: 'Step 2',
                    assigneeId: 'owner',
                    assigneeName: 'Owner',
                    status: 'in_progress',
                    completed: false,
                    dueDate: offset(12),
                  },
                ],
              },
            ],
          }),
        },
      ],
    }),
  )
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <LocaleProvider>
      <LocalWorkspaceProvider>
        <QueryClientProvider client={client}>
          <MemoryRouter>
            <DashboardPage />
          </MemoryRouter>
        </QueryClientProvider>
      </LocalWorkspaceProvider>
    </LocaleProvider>,
  )
  const barBtn = screen.getByRole('button', { name: /Office New product/ })
  expect(within(barBtn).getByText('รอรับงาน 1')).toBeTruthy()
  expect(within(barBtn).getByText('กำลังดำเนินการ 1')).toBeTruthy()
  expect(screen.queryByText('Step 1')).toBeNull()
  fireEvent.click(barBtn)
  expect(screen.getByText('Office New product — Launch')).toBeTruthy()
  expect(screen.getByText('Step 1')).toBeTruthy()
  expect(screen.getByText('Step 2')).toBeTruthy()
})
