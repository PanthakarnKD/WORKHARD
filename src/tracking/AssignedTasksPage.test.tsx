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

test('numbers assignments, shows deadlines, filters and confirms accept & completion in modal', () => {
  const scene = roomSceneSchema.parse({
    ...initialRoomScene(),
    projects: [
      {
        id: 'project',
        name: 'Product',
        description: 'Deliver release specs',
        dueDate: '',
        createdAt: '',
        processes: ['boss', 'Design SSM', 'Check stock'].map((name, index) => ({
          id: String(index),
          name,
          description: index === 0 ? 'Verify final checklist' : '',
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

  // Clicking Accept opens confirmation modal with task name, description, and due date
  const firstRow = screen.getAllByRole('listitem')[0]
  fireEvent.click(within(firstRow).getByRole('button', { name: 'Accept' }))
  const acceptDialog = screen.getByRole('dialog', {
    name: 'Confirm accept task',
  })
  expect(within(acceptDialog).getByText('boss')).toBeTruthy()
  expect(within(acceptDialog).getByText('Verify final checklist')).toBeTruthy()
  expect(within(acceptDialog).getByText('2026-01-01')).toBeTruthy()
  fireEvent.click(
    within(acceptDialog).getByRole('button', { name: 'Confirm accept' }),
  )

  // Verify status order: Assigned (Design SSM) -> In progress (boss) -> Completed (Check stock)
  const orderedRows = screen.getAllByRole('listitem')
  expect(within(orderedRows[0]).getByText('Design SSM')).toBeTruthy()
  expect(within(orderedRows[1]).getByText('boss')).toBeTruthy()
  expect(within(orderedRows[2]).getByText('Check stock')).toBeTruthy()

  // Clicking Mark completed on boss opens confirmation modal and saves completion on confirm
  fireEvent.click(
    within(orderedRows[1]).getByRole('button', {
      name: 'Mark completed',
    }),
  )
  const completeDialog = screen.getByRole('dialog', {
    name: 'Confirm task completion',
  })
  expect(within(completeDialog).getByText('boss')).toBeTruthy()
  fireEvent.click(
    within(completeDialog).getByRole('button', { name: 'Confirm complete' }),
  )

  const saved = JSON.parse(
    localStorage.getItem('workhard-local-workspace-v1') ?? '{}',
  )
  expect(saved.rooms[0].scene.projects[0].processes[0].completed).toBe(true)
})
