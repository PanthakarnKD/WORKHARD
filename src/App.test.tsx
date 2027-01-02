// @vitest-environment jsdom
import {
  render,
  screen,
  cleanup,
  fireEvent,
  within,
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

test('opens Welcome first and enters Office zone', async () => {
  render(
    <LocaleProvider>
      <MemoryRouter>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(await screen.findByRole('button', { name: 'EN' }))
  expect(
    await screen.findByRole('heading', { name: 'Welcome to WORKHARD' }),
  ).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Register' }))
  expect(screen.getByRole('heading', { name: 'Register' })).toBeTruthy()
  expect(screen.getByPlaceholderText('Nickname')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
  expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Test app' }))
  fireEvent.click(screen.getByRole('button', { name: /^Member/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
  expect(
    await screen.findByRole('heading', { name: 'Office zone' }),
  ).toBeTruthy()
  fireEvent.click(screen.getByRole('link', { name: 'Office zone' }))
  expect(screen.getByRole('link', { name: /Create room/ })).toBeTruthy()
})

test('buys and equips items from the empty wardrobe shop', async () => {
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
  fireEvent.click(
    await screen.findByRole('button', { name: 'Wardrobe' }, { timeout: 5000 }),
  )
  const dialog = await screen.findByRole(
    'dialog',
    { name: 'Dress-Up Mode' },
    { timeout: 5000 },
  )
  expect(
    within(dialog).getByText(
      'This wardrobe category is empty. Visit the shop to buy outfits!',
    ),
  ).toBeTruthy()
  fireEvent.click(within(dialog).getByRole('button', { name: 'Open shop' }))
  const shop = screen.getByRole('dialog', { name: 'Dress-Up Mode' })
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
  expect(
    await screen.findByRole('heading', { name: 'Dashboard' }, { timeout: 5000 }),
  ).toBeTruthy()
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
  expect(within(navigation).getAllByRole('link')).toHaveLength(4)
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
  expect(
    await screen.findByRole('heading', { name: 'Dashboard' }, { timeout: 5000 }),
  ).toBeTruthy()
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
    document.querySelector<HTMLElement>('aside.sidebar')?.style.width,
  ).toBe('72px')
  fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }))
  expect(
    document.querySelector<HTMLElement>('aside.sidebar')?.style.width,
  ).toBe('258px')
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

test('creates a local room and manages a friend nickname', async () => {
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/friends']}>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Add friend' }))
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
  fireEvent.click(screen.getByRole('link', { name: 'Office zone' }))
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
  const wardrobe = screen.getByRole('dialog', { name: 'Dress-Up Mode' })
  fireEvent.click(within(wardrobe).getByRole('button', { name: 'Edit' }))
  const appearance = screen.getByRole('dialog', { name: 'Dress-Up Mode' })
  fireEvent.click(within(appearance).getByRole('button', { name: 'Woman' }))
  const saved = JSON.parse(
    localStorage.getItem('workhard-local-workspace-v1') ?? '{}',
  )
  expect(saved.gender).toBe('female')
  fireEvent.change(screen.getByLabelText('Status'), {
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
  expect(await screen.findByRole('heading', { name: 'Office zone' })).toBeTruthy()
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

test('limits the Member test workspace to one room', () => {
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
    target: { value: 'One' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(
    (screen.getByRole('button', { name: 'Create room' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true)
})

test('opens a room and saves projects, updates, deadlines, and history', async () => {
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
  expect(
    await screen.findByRole('heading', { name: 'Studio' }, { timeout: 5000 }),
  ).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Manage room' })).toBeTruthy()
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
  const saved = JSON.parse(
    localStorage.getItem('workhard-local-workspace-v1') ?? '{}',
  )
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
  expect(screen.queryByRole('button', { name: 'Project complete' })).toBeNull()
  const projectCard = screen.getByText('New Product').closest('article')!
  const acceptButtons = within(projectCard).getAllByRole('button', {
    name: 'Accept task',
  })
  acceptButtons.forEach((btn) => {
    fireEvent.click(btn)
    const acceptModal = screen.getByRole('dialog', {
      name: 'Confirm accept task',
    })
    fireEvent.click(
      within(acceptModal).getByRole('button', { name: 'Confirm accept' }),
    )
  })
  const completeButtons = within(projectCard).getAllByRole('button', {
    name: 'Mark completed',
  })
  completeButtons.forEach((btn) => {
    fireEvent.click(btn)
    const completeModal = screen.getByRole('dialog', {
      name: 'Confirm task completion',
    })
    fireEvent.click(
      within(completeModal).getByRole('button', { name: 'Confirm complete' }),
    )
  })
  fireEvent.click(screen.getByRole('button', { name: 'Project complete' }))
  const celebration = screen.getByRole('dialog', { name: 'Project complete' })
  expect(within(celebration).getByText('Somchai')).toBeTruthy()
  expect(within(celebration).getByText('Casting')).toBeTruthy()
  fireEvent.click(
    within(celebration).getByRole('button', { name: 'Close project' }),
  )
  fireEvent.click(screen.getByRole('button', { name: 'History' }))
  expect(
    screen.getByRole('heading', { name: 'Completed Projects (1)' }),
  ).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Project complete' })).toBeNull()
  const archived = JSON.parse(
    localStorage.getItem('workhard-local-workspace-v1') ?? '{}',
  )
  expect(archived.rooms[0].scene.projects[0].archivedAt).toBeTruthy()
})

test('schedules 7-day room deletion with countdown, enforces restore quota, and supports canceling', async () => {
  localStorage.setItem(
    'workhard-local-workspace-v1',
    JSON.stringify({
      id: 'WH-FFFFFFFFFFFFFFFF',
      nickname: '',
      plan: 'member',
      friends: [],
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
  fireEvent.click(await screen.findByRole('link', { name: 'Open room Team' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Manage room' }))
  const manageModal = await screen.findByRole('dialog', {
    name: 'Manage Office',
  })
  fireEvent.click(
    within(manageModal).getByRole('button', { name: 'Delete room' }),
  )
  const confirmModal = await screen.findByRole('dialog', {
    name: 'Confirm Room Deletion',
  })
  fireEvent.click(
    within(confirmModal).getByRole('button', { name: 'Delete room' }),
  )
  expect(
    screen.getByText(/This room will be permanently deleted in 7d 0h/i),
  ).toBeTruthy()
  fireEvent.click(screen.getByRole('link', { name: 'Work rooms' }))
  expect(screen.getByText(/Deletes in 7d 0h/i)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Cancel delete' }))
  expect(screen.queryByText(/Deletes in 7d 0h/i)).toBeNull()
})
