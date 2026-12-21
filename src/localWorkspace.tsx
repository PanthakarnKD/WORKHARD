import { createContext, useContext, useState, type ReactNode } from 'react'
import { z } from 'zod'

const friendSchema = z.object({ id: z.string(), nickname: z.string() })
const roomSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  createdAt: z.string(),
})
const workspaceSchema = z.object({
  id: z.string(),
  nickname: z.string(),
  friends: z.array(friendSchema),
  rooms: z.array(roomSchema),
})
type Workspace = z.infer<typeof workspaceSchema>
const STORAGE_KEY = 'workhard-local-workspace-v1'

function uniqueId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
}

function loadWorkspace(): { data: Workspace; persistent: boolean } {
  const fresh: Workspace = {
    id: `WH-${uniqueId()}`,
    nickname: '',
    friends: [],
    rooms: [],
  }
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed = workspaceSchema.safeParse(JSON.parse(stored))
      if (parsed.success) return { data: parsed.data, persistent: true }
      return { data: fresh, persistent: false }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh))
    return { data: fresh, persistent: true }
  } catch {
    return { data: fresh, persistent: false }
  }
}

type WorkspaceContextValue = {
  data: Workspace
  persistent: boolean
  setNickname: (nickname: string) => void
  addFriend: (id: string, nickname: string) => boolean
  renameFriend: (id: string, nickname: string) => void
  removeFriend: (id: string) => void
  createRoom: (name: string, description: string) => void
}
const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export function LocalWorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(loadWorkspace)
  const save = (data: Workspace) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
      setState({ data, persistent: true })
    } catch {
      setState({ data, persistent: false })
    }
  }
  const { data } = state
  const value: WorkspaceContextValue = {
    data,
    persistent: state.persistent,
    setNickname: (nickname) => save({ ...data, nickname }),
    addFriend: (id, nickname) => {
      const normalized = id.trim().toUpperCase()
      if (
        normalized === data.id ||
        data.friends.some((friend) => friend.id === normalized)
      )
        return false
      save({
        ...data,
        friends: [...data.friends, { id: normalized, nickname }],
      })
      return true
    },
    renameFriend: (id, nickname) =>
      save({
        ...data,
        friends: data.friends.map((friend) =>
          friend.id === id ? { ...friend, nickname } : friend,
        ),
      }),
    removeFriend: (id) =>
      save({
        ...data,
        friends: data.friends.filter((friend) => friend.id !== id),
      }),
    createRoom: (name, description) =>
      save({
        ...data,
        rooms: [
          ...data.rooms,
          {
            id: `ROOM-${uniqueId()}`,
            name,
            description,
            createdAt: new Date().toISOString(),
          },
        ],
      }),
  }
  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  )
}

export function useLocalWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context) throw new Error('LocalWorkspaceProvider is required')
  return context
}
