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
import { afterEach, expect, test, vi } from 'vitest'
import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import { LocaleProvider } from './locale'
import { LocalWorkspaceProvider } from './localWorkspace'

vi.mock('./tracking/service', () => ({
  listTasks: vi.fn(async () => ({ items: [], cursor: undefined })),
}))

function TestApp() {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  )
  return (
    <QueryClientProvider client={client}>
      <LocalWorkspaceProvider>
        <App />
      </LocalWorkspaceProvider>
    </QueryClientProvider>
  )
}

afterEach(() => {
  cleanup()
  localStorage.clear()
})

test('opens Welcome first, enters Work zone and collects a Santa gift', () => {
  render(
    <LocaleProvider>
      <MemoryRouter>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  expect(
    screen.getByRole('heading', { name: 'Welcome to WORKHARD' }),
  ).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Register' }))
  expect(screen.getByRole('heading', { name: 'Register' })).toBeTruthy()
  expect(screen.getByPlaceholderText('Nickname')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
  expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Test app' }))
  fireEvent.click(screen.getByRole('button', { name: /^Member/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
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
  expect([25, 50, 100]).toContain(saved.goldCoins)
})

test('buys and equips items from the empty wardrobe shop', () => {
  localStorage.setItem(
    'workhard-local-workspace-v1',
    JSON.stringify({
      id: 'WH-0000000000000001',
      nickname: '',
      friends: [],
      rooms: [],
      goldCoins: 500,
    }),
  )
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }))
  fireEvent.click(screen.getByRole('button', { name: 'Wardrobe' }))
  const dialog = screen.getByRole('dialog', { name: 'Wardrobe' })
  expect(
    within(dialog).getByText(
      'This wardrobe category is empty. Visit the shop to buy outfits!',
    ),
  ).toBeTruthy()
  fireEvent.click(within(dialog).getByRole('button', { name: 'Open shop' }))
  const shop = screen.getByRole('dialog', { name: 'Clothing shop' })
  const mintCard = within(shop).getByText('Mint Polo').closest('article')!
  fireEvent.click(within(mintCard).getByRole('button', { name: /180/ }))
  fireEvent.click(within(mintCard).getByRole('button', { name: 'Equip' }))
  const saved = JSON.parse(
    localStorage.getItem('workhard-local-workspace-v1') ?? '{}',
  )
  expect(saved.ownedItems).toContain('top:3')
  expect(saved.outfit.top).toBe(3)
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

test('separates personal and assigned tasks in the sidebar and opens friends drawer', () => {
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
  expect(within(navigation).getAllByRole('link')).toHaveLength(5)
  expect(
    within(navigation).getByRole('link', { name: 'Personal tasks' }),
  ).toBeTruthy()
  expect(
    within(navigation).getByRole('link', { name: 'Assigned tasks' }),
  ).toBeTruthy()
  expect(within(navigation).queryByRole('link', { name: 'Friends' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Show team panel' }))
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
  expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeTruthy()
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
  expect(screen.getByText('No friends added yet')).toBeTruthy()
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
      <MemoryRouter initialEntries={['/friends']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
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
  fireEvent.click(screen.getByRole('link', { name: 'Work zone' }))
  fireEvent.click(screen.getByRole('button', { name: 'Create room' }))
  fireEvent.change(screen.getByLabelText('Room name'), {
    target: { value: 'Design' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(screen.getByRole('heading', { name: 'Design' })).toBeTruthy()
})

test('saves a profile nickname and starts 24h cooldown', () => {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }))
  fireEvent.click(screen.getByRole('button', { name: 'Change nickname' }))
  fireEvent.change(screen.getByLabelText('Nickname'), {
    target: { value: 'Pase' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(screen.getAllByText('Pase').length).toBeGreaterThan(0)
  expect(
    (screen.getByRole('button', { name: 'Change nickname' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true)
  expect(screen.getByText(/Wait \d{2}:\d{2}:\d{2}/)).toBeTruthy()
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
  fireEvent.click(screen.getByRole('button', { name: 'Wardrobe' }))
  const wardrobe = screen.getByRole('dialog', { name: 'Wardrobe' })
  fireEvent.click(within(wardrobe).getByRole('button', { name: 'Appearance' }))
  const appearance = screen.getByRole('dialog', { name: 'Appearance' })
  fireEvent.click(within(appearance).getByRole('button', { name: 'Woman' }))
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

test('shows Firebase configuration notice when auth is not configured', () => {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/welcome']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  expect(screen.getByText('Firebase configuration is incomplete.')).toBeTruthy()
  expect(
    (screen.getByRole('button', { name: 'Continue with Google' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true)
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
  localStorage.setItem(
    'workhard-local-workspace-v1',
    JSON.stringify({
      id: 'WH-0000000000000002',
      nickname: '',
      friends: [],
      rooms: [],
      goldCoins: 10000,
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
  fireEvent.click(screen.getByRole('button', { name: 'Create room' }))
  fireEvent.change(screen.getByLabelText('Room name'), {
    target: { value: 'Studio' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  fireEvent.click(screen.getByRole('link', { name: 'Open room Studio' }))
  expect(await screen.findByRole('heading', { name: 'Studio' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Manage room' }))
  expect(screen.getByText('10,000 Gold coins')).toBeTruthy()
  const classic = screen.getByText('Classic desk').closest('article')!
  fireEvent.click(within(classic).getByRole('button', { name: 'Buy & place' }))
  expect(screen.getByText('9,900 Gold coins')).toBeTruthy()
  const flowers = screen.getByText('Flower pot').closest('article')!
  fireEvent.click(within(flowers).getByRole('button', { name: 'Buy & place' }))
  const coffee = screen.getByText('Coffee table').closest('article')!
  fireEvent.click(within(coffee).getByRole('button', { name: 'Buy & place' }))
  fireEvent.click(screen.getByRole('button', { name: 'Create project' }))
  const projectDialog = screen.getByRole('dialog', { name: 'Create project' })
  fireEvent.change(within(projectDialog).getByLabelText('Project name'), {
    target: { value: 'New Product' },
  })
  fireEvent.change(within(projectDialog).getByLabelText('Process name'), {
    target: { value: 'Design' },
  })
  fireEvent.change(within(projectDialog).getByLabelText('Process due date'), {
    target: { value: '2020-01-01' },
  })
  fireEvent.change(within(projectDialog).getByLabelText('Assignee'), {
    target: { value: 'external' },
  })
  fireEvent.change(
    within(projectDialog).getByLabelText('Assignee nickname'),
    {
      target: { value: 'Somchai' },
    },
  )
  fireEvent.click(
    within(projectDialog).getByRole('button', { name: 'Add process' }),
  )
  const names = within(projectDialog).getAllByLabelText('Process name')
  fireEvent.change(names[1], { target: { value: 'Casting' } })
  const assignees = within(projectDialog).getAllByLabelText('Assignee')
  fireEvent.change(assignees[1], { target: { value: 'owner' } })
  fireEvent.click(within(projectDialog).getByRole('button', { name: 'Save' }))
  expect(screen.getByText('Design')).toBeTruthy()
  expect(screen.getByText(/Overdue by/)).toBeTruthy()
  const designCard = screen.getByText('Design').closest('article')!
  fireEvent.click(
    within(designCard).getByRole('button', { name: 'Post update' }),
  )
  let dialog = screen.getByRole('dialog')
  fireEvent.change(
    within(dialog).getByLabelText('What are you working on or waiting for?'),
    {
      target: { value: 'Waiting for materials' },
    },
  )
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
  fireEvent.click(within(designCard).getByRole('button', { name: 'Postpone' }))
  dialog = screen.getByRole('dialog')
  fireEvent.change(within(dialog).getByLabelText('New due date'), {
    target: { value: '2021-01-01' },
  })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
  expect(within(designCard).getByText(/Original due: 2020-01-01/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Add position' }))
  fireEvent.change(screen.getByLabelText('Position name'), {
    target: { value: 'Coordinator' },
  })
  fireEvent.click(screen.getByRole('checkbox', { name: 'Create tasks' }))
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Save' }),
  )
  expect(screen.getByText('Coordinator')).toBeTruthy()
  const saved = JSON.parse(
    localStorage.getItem('workhard-local-workspace-v1') ?? '{}',
  )
  expect(saved.rooms[0].scene.desks).toHaveLength(2)
  expect(saved.rooms[0].scene.decor[0].kind).toBe('flowers')
  expect(saved.goldCoins).toBe(9540)
  expect(saved.rooms[0].scene.projects[0].processes).toHaveLength(2)
  expect(saved.rooms[0].scene.projects[0].processes[0].assigneeName).toBe(
    'Somchai',
  )
  expect(saved.rooms[0].scene.projects[0].processes[0].updates[0].text).toBe(
    'Waiting for materials',
  )
  expect(
    saved.rooms[0].scene.projects[0].processes[0].deadlineChanges[0].next,
  ).toBe('2021-01-01')
  expect(saved.rooms[0].scene.roles).toHaveLength(2)
  fireEvent.click(screen.getByRole('button', { name: 'Done managing' }))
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
  expect(screen.queryByRole('button', { name: 'Project complete' })).toBeNull()
  const projectCard = screen
    .getByRole('heading', { name: 'New Product' })
    .closest('article')!
  const completed = within(projectCard).getAllByRole('checkbox', {
    name: 'Completed',
  })
  completed.forEach((checkbox) => fireEvent.click(checkbox))
  fireEvent.click(screen.getByRole('button', { name: 'Project complete' }))
  const celebration = screen.getByRole('dialog', { name: 'Project complete' })
  expect(within(celebration).getByText('Somchai')).toBeTruthy()
  expect(within(celebration).getByText('Casting')).toBeTruthy()
  fireEvent.click(
    within(celebration).getByRole('button', { name: 'Close project' }),
  )
  fireEvent.click(screen.getByRole('button', { name: 'History Project' }))
  expect(
    screen.getByRole('heading', { name: 'History Project (1)' }),
  ).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Project complete' })).toBeNull()
  const archived = JSON.parse(
    localStorage.getItem('workhard-local-workspace-v1') ?? '{}',
  )
  expect(archived.rooms[0].scene.projects[0].archivedAt).toBeTruthy()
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
  fireEvent.click(screen.getByRole('link', { name: 'Open room Team' }))
  fireEvent.click(screen.getByRole('button', { name: 'Manage room' }))
  fireEvent.click(screen.getByRole('button', { name: 'Manage room members' }))
  for (const friend of friends)
    fireEvent.click(screen.getByRole('checkbox', { name: friend.nickname }))
  fireEvent.click(screen.getAllByRole('button', { name: 'Save' }).at(-1)!)
  expect(screen.getByRole('alert').textContent).toContain(
    'Room capacity reached',
  )
  fireEvent.click(screen.getByRole('checkbox', { name: friends[0].nickname }))
  fireEvent.click(screen.getAllByRole('button', { name: 'Save' }).at(-1)!)
  fireEvent.click(screen.getByRole('link', { name: 'Work rooms' }))
  expect(screen.getByText('7 / 7')).toBeTruthy()
})
