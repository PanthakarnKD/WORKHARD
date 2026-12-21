// @vitest-environment jsdom
import {
  render,
  screen,
  cleanup,
  fireEvent,
  within,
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

test('renders the workspace navigation and dashboard', async () => {
  render(
    <LocaleProvider>
      <MemoryRouter>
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

test('switches to Thai and remembers the selection', async () => {
  render(
    <LocaleProvider>
      <MemoryRouter>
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
      <MemoryRouter>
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
      <MemoryRouter>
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
      <MemoryRouter>
        <TestApp />
      </MemoryRouter>
    </LocaleProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'EN' }))
  fireEvent.click(screen.getByRole('link', { name: 'Work rooms' }))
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
      <MemoryRouter>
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
