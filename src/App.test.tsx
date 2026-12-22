// @vitest-environment jsdom
import {
  render,
  screen,
  cleanup,
  fireEvent,
  within,
  waitFor,
} from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, test } from 'vitest'
import App from './App'
import { LocaleProvider } from './locale'
import { LocalWorkspaceProvider } from './localWorkspace'

function TestApp() {
  return (
    <LocalWorkspaceProvider>
      <App />
    </LocalWorkspaceProvider>
  )
}

afterEach(() => {
  cleanup()
  localStorage.clear()
})

test('opens Work zone first and collects a Santa gift', () => {
  render(
    <LocaleProvider>
      <MemoryRouter>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  expect(screen.getByRole('heading', { name: 'Work zone' })).toBeTruthy()
  fireEvent.click(screen.getByRole('link', { name: 'Work zone' }))
  expect(screen.getByRole('link', { name: /Create room/ })).toBeTruthy()
  fireEvent.click(
    screen.getByRole('button', { name: 'Click Santa for a gift' }),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Collect gift' }))
  const saved = JSON.parse(
    localStorage.getItem('workhard-local-workspace-v1') ?? '{}',
  )
  expect([10025, 10050, 10100]).toContain(saved.goldCoins)
})

test('saves a character outfit from the profile', () => {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }))
  fireEvent.click(screen.getByRole('button', { name: 'Dress up' }))
  const dialog = screen.getByRole('dialog', { name: 'Dress up' })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Mint polo' }))
  fireEvent.click(within(dialog).getByRole('button', { name: 'Coral skirt' }))
  fireEvent.click(within(dialog).getByRole('button', { name: 'Golden crown' }))
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
  const saved = JSON.parse(
    localStorage.getItem('workhard-local-workspace-v1') ?? '{}',
  )
  expect(saved.outfit).toEqual({ top: 3, bottom: 6, hat: 2 })
})

test('renders the workspace navigation and dashboard', async () => {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  expect(
    screen.getByRole('navigation', { name: 'Workspace navigation' }),
  ).toBeTruthy()
  expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeTruthy()
})

test('keeps four sidebar links and moves friends to the header', () => {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  const navigation = screen.getByRole('navigation', {
    name: 'Workspace navigation',
  })
  expect(within(navigation).getAllByRole('link')).toHaveLength(4)
  expect(within(navigation).queryByRole('link', { name: 'Friends' })).toBeNull()
  fireEvent.click(screen.getByRole('link', { name: 'Friends' }))
  expect(screen.getByRole('button', { name: 'Add friend' })).toBeTruthy()
})

test('switches to Thai and remembers the selection', async () => {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'ไทย' }))
  expect(await screen.findByRole('heading', { name: 'แดชบอร์ด' })).toBeTruthy()
  expect(localStorage.getItem('workhard-language')).toBe('th')
  expect(document.documentElement.lang).toBe('th')
})

test('collapses navigation and opens the team panel', () => {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }))
  expect(
    screen
      .getByRole('separator', { name: 'Resize sidebar' })
      .getAttribute('aria-valuenow'),
  ).toBe('72')
  fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }))
  expect(
    screen
      .getByRole('separator', { name: 'Resize sidebar' })
      .getAttribute('aria-valuenow'),
  ).toBe('258')
  fireEvent.click(screen.getByRole('button', { name: 'Show team panel' }))
  expect(screen.getByText('Presence unavailable')).toBeTruthy()
  const panel = screen.getByRole('complementary', { name: 'Team online' })
  fireEvent.click(
    within(panel).getByRole('button', { name: 'Hide team panel' }),
  )
  expect(
    screen.queryByRole('complementary', { name: 'Team online' }),
  ).toBeNull()
})

test('adds click feedback and removes it after the animation', () => {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  const sparks = document.querySelectorAll('.click-spark')
  const spark = sparks[sparks.length - 1]
  expect(spark).toBeTruthy()
  fireEvent.animationEnd(spark!)
  expect(spark.isConnected).toBe(false)
})

test('creates a local room and manages a friend nickname', () => {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  fireEvent.click(screen.getByRole('link', { name: 'Work zone' }))
  fireEvent.click(screen.getByRole('button', { name: 'Create room' }))
  fireEvent.change(screen.getByLabelText('Room name'), {
    target: { value: 'Design' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(screen.getByRole('heading', { name: 'Design' })).toBeTruthy()
  fireEvent.click(screen.getByRole('link', { name: 'Friends' }))
  fireEvent.click(screen.getByRole('button', { name: 'Add friend' }))
  fireEvent.change(screen.getByLabelText('Friend ID'), {
    target: { value: 'WH-0123456789ABCDEF' },
  })
  fireEvent.change(screen.getByLabelText('Nickname'), {
    target: { value: 'Mali' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(screen.getByRole('heading', { name: 'Mali' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Change nickname' }))
  fireEvent.change(screen.getByLabelText('Nickname'), {
    target: { value: 'May' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(screen.getByRole('heading', { name: 'May' })).toBeTruthy()
})

test('saves a profile nickname', () => {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }))
  fireEvent.change(screen.getByLabelText('Nickname'), {
    target: { value: 'Pase' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(screen.getByText('Pase')).toBeTruthy()
})

test('saves a human character and work status on the device', () => {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }))
  fireEvent.change(screen.getByLabelText('Nickname'), {
    target: { value: 'Pase' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Woman' }))
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  const saved = JSON.parse(
    localStorage.getItem('workhard-local-workspace-v1') ?? '{}',
  )
  expect(saved.gender).toBe('female')
  fireEvent.change(screen.getByLabelText('Today’s work status'), {
    target: { value: 'working' },
  })
  const updated = JSON.parse(
    localStorage.getItem('workhard-local-workspace-v1') ?? '{}',
  )
  expect(updated.status.value).toBe('working')
})

test('opens the Gold test workspace from the welcome page', async () => {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/welcome']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Register' }))
  expect(screen.getByRole('heading', { name: 'Register' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Test app' }))
  fireEvent.click(screen.getByRole('button', { name: /Gold Member/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Woman' }))
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
  expect(await screen.findByRole('heading', { name: 'Work zone' })).toBeTruthy()
  const saved = JSON.parse(
    localStorage.getItem('workhard-local-workspace-v1') ?? '{}',
  )
  expect(saved.plan).toBe('gold')
})

test('shows the Google sign-in availability message', () => {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/welcome']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' }))
  expect(screen.getByText('Google sign-in is not connected yet.')).toBeTruthy()
})

test('limits the Member test workspace to three rooms', () => {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/rooms']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  for (const name of ['One', 'Two', 'Three']) {
    fireEvent.click(screen.getByRole('button', { name: 'Create room' }))
    fireEvent.change(screen.getByLabelText('Room name'), {
      target: { value: name },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  }
  expect(
    (screen.getByRole('button', { name: 'Create room' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true)
})

test('opens a room and saves layout, tasks and positions', async () => {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/rooms']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  fireEvent.click(screen.getByRole('button', { name: 'Create room' }))
  fireEvent.change(screen.getByLabelText('Room name'), {
    target: { value: 'Studio' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  fireEvent.click(screen.getByRole('link', { name: 'Open room Studio' }))
  expect(await screen.findByRole('heading', { name: 'Studio' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Edit room layout' }))
  expect(screen.getByText('10,000 Gold coins')).toBeTruthy()
  const classic = screen.getByText('Classic desk').closest('article')!
  fireEvent.click(within(classic).getByRole('button', { name: 'Buy & place' }))
  expect(screen.getByText('9,900 Gold coins')).toBeTruthy()
  const flowers = screen.getByText('Flower pot').closest('article')!
  fireEvent.click(within(flowers).getByRole('button', { name: 'Buy & place' }))
  const coffee = screen.getByText('Coffee table').closest('article')!
  fireEvent.click(within(coffee).getByRole('button', { name: 'Buy & place' }))
  fireEvent.click(screen.getByRole('button', { name: 'Add task' }))
  fireEvent.change(screen.getByLabelText('Task title'), {
    target: { value: 'Draft plan' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(screen.getByText('Draft plan')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Add position' }))
  fireEvent.change(screen.getByLabelText('Position name'), {
    target: { value: 'Coordinator' },
  })
  fireEvent.click(screen.getByRole('checkbox', { name: 'Create tasks' }))
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(screen.getByText('Coordinator')).toBeTruthy()
  const saved = JSON.parse(
    localStorage.getItem('workhard-local-workspace-v1') ?? '{}',
  )
  expect(saved.rooms[0].scene.desks).toHaveLength(2)
  expect(saved.rooms[0].scene.decor[0].kind).toBe('flowers')
  expect(saved.goldCoins).toBe(9540)
  expect(saved.rooms[0].scene.tasks).toHaveLength(1)
  expect(saved.rooms[0].scene.roles).toHaveLength(2)
  fireEvent.click(screen.getByRole('button', { name: 'Finish editing' }))
  fireEvent.click(screen.getAllByRole('button', { name: 'Sitting at desk' })[0])
  await waitFor(
    () =>
      expect(document.querySelector('.owner-worker.sitAtDesk')).toBeTruthy(),
    { timeout: 1500 },
  )
  fireEvent.click(screen.getByRole('button', { name: 'Drinking coffee' }))
  await waitFor(
    () =>
      expect(
        document.querySelector('.owner-worker.drinkingCoffee'),
      ).toBeTruthy(),
    { timeout: 1500 },
  )
})

test('enforces the Member room capacity in test mode', () => {
  const friends = Array.from({ length: 8 }, (_, index) => ({
    id: `WH-${index.toString(16).padStart(16, '0')}`,
    nickname: `Friend ${index}`,
    plan: 'member',
  }))
  localStorage.setItem(
    'workhard-local-workspace-v1',
    JSON.stringify({
      id: 'WH-FFFFFFFFFFFFFFFF',
      nickname: '',
      plan: 'member',
      friends,
      rooms: [
        {
          id: 'ROOM-1',
          name: 'Team',
          description: '',
          createdAt: '2026-01-01T00:00:00.000Z',
          memberIds: [],
        },
      ],
    }),
  )
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/rooms']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  fireEvent.click(screen.getByRole('button', { name: 'Manage room members' }))
  for (const friend of friends)
    fireEvent.click(screen.getByRole('checkbox', { name: friend.nickname }))
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(screen.getByRole('alert').textContent).toContain(
    'Room capacity reached',
  )
  fireEvent.click(screen.getByRole('checkbox', { name: friends[0].nickname }))
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(screen.getByText('People in room: 7 / 7')).toBeTruthy()
})
