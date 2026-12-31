// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LocaleProvider } from '../locale'
import { LocalWorkspaceProvider } from '../localWorkspace'
import { initialRoomScene, roomSceneSchema } from '../roomScene'
import AssignedTasksPage from './AssignedTasksPage'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

test('numbers assignments, shows deadlines, filters and saves completion', () => {
  const scene = roomSceneSchema.parse({
    ...initialRoomScene(),
    projects: [
      {
        id: 'project',
        name: 'Product',
        description: '',
        dueDate: '',
        createdAt: '',
        processes: ['boss', 'Design SSM', 'Check stock'].map((name, index) => ({
          id: String(index),
          name,
          assigneeId: 'owner',
          assigneeName: 'Boss',
          completed: index === 2,
          dueDate: '2026-01-01',
        })),
      },
    ],
  })
  localStorage.setItem('workhard-language', 'en')
  localStorage.setItem(
    'workhard-local-workspace-v1',
    JSON.stringify({
      id: 'me',
      nickname: 'Boss',
      friends: [],
      rooms: [
        {
          id: 'room',
          name: 'QC',
          description: '',
          createdAt: '2026-01-01',
          memberIds: [],
          scene,
        },
      ],
    }),
  )
  render(
    <LocaleProvider>
      <LocalWorkspaceProvider>
        <MemoryRouter>
          <AssignedTasksPage />
        </MemoryRouter>
      </LocalWorkspaceProvider>
    </LocaleProvider>,
  )
  const rows = screen.getAllByRole('listitem')
  expect(within(rows[0]).getByText('1.')).toBeTruthy()
  expect(within(rows[1]).getByText('Design SSM')).toBeTruthy()
  expect(within(rows[0]).getByText('2026-01-01')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /Completed/ }))
  expect(screen.getAllByRole('listitem')).toHaveLength(1)
  fireEvent.click(screen.getByRole('button', { name: /All/ }))
  const firstRow = screen.getAllByRole('listitem')[0]
  fireEvent.click(within(firstRow).getByRole('button', { name: 'Accept' }))
  fireEvent.click(
    within(screen.getAllByRole('listitem')[0]).getByRole('button', {
      name: 'Mark completed',
    }),
  )
  const saved = JSON.parse(
    localStorage.getItem('workhard-local-workspace-v1') ?? '{}',
  )
  expect(saved.rooms[0].scene.projects[0].processes[0].completed).toBe(true)
})
