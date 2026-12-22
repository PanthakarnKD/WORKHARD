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
