import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { z } from 'zod'
import { furnitureCatalog } from './furnitureCatalog'
import {
  defaultOutfit,
  outfitSchema,
  genderSchema,
  workStatusSchema,
  type Outfit,
  type CharacterGender,
  type WorkStatus,
} from './characterStyle'
import {
  initialRoomScene,
  reconcileScene,
  roomSceneSchema,
  type RoomScene,
} from './roomScene'

const planSchema = z.enum(['member', 'gold'])
export const animalSchema = z.enum([
  'cat',
  'bunny',
  'bear',
  'fox',
  'panda',
  'dog',
])
export type Animal = z.infer<typeof animalSchema>
const avatarSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('animal'), animal: animalSchema }),
  z.object({ type: z.literal('photo'), url: z.string().url() }),
])
export type Avatar = z.infer<typeof avatarSchema>
export type DemoPlan = z.infer<typeof planSchema>
export const demoLimits = {
  member: { rooms: 3, people: 7 },
  gold: { rooms: 10, people: 30 },
} as const
const friendSchema = z.object({
  id: z.string(),
  nickname: z.string(),
  plan: planSchema.default('member'),
  status: z.object({ value: workStatusSchema, date: z.string() }).optional(),
})
const roomSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  createdAt: z.string(),
  memberIds: z.array(z.string()).default([]),
  scene: roomSceneSchema.default(initialRoomScene),
})
const workspaceSchema = z.object({
  id: z.string(),
  nickname: z.string(),
  friends: z.array(friendSchema),
  rooms: z.array(roomSchema),
  plan: planSchema.default('member'),
  avatar: avatarSchema.default({ type: 'animal', animal: 'cat' }),
  goldCoins: z.number().int().min(0).default(10000),
  outfit: outfitSchema.default(defaultOutfit),
  gender: genderSchema.default('male'),
  status: z
    .object({ value: workStatusSchema, date: z.string() })
    .nullable()
    .default(null),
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
    plan: 'member',
    avatar: { type: 'animal', animal: 'cat' },
    goldCoins: 10000,
    outfit: defaultOutfit,
    gender: 'male',
    status: null,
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
  setProfile: (
    nickname: string,
    avatar: Avatar,
    gender?: CharacterGender,
  ) => void
  setOutfit: (outfit: Outfit) => void
  setGender: (gender: CharacterGender) => void
  setWorkStatus: (status: WorkStatus) => void
  setPlan: (plan: DemoPlan, gender?: CharacterGender) => void
  addFriend: (id: string, nickname: string, plan?: DemoPlan) => boolean
  renameFriend: (id: string, nickname: string, plan?: DemoPlan) => void
  removeFriend: (id: string) => void
  createRoom: (name: string, description: string) => boolean
  updateRoomMembers: (roomId: string, ids: string[]) => boolean
  updateRoomScene: (roomId: string, scene: RoomScene) => void
  updateRoomInfo: (roomId: string, name: string, description: string) => void
  purchaseFurniture: (roomId: string, itemId: string) => boolean
  collectGift: (coins: 25 | 50 | 100) => void
}
const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export function LocalWorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(loadWorkspace)
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          const parsed = workspaceSchema.safeParse(JSON.parse(event.newValue))
          if (parsed.success) setState({ data: parsed.data, persistent: true })
        } catch {
          // Ignore incomplete data written by another tab.
        }
      }
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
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
    collectGift: (coins) =>
      save({ ...data, goldCoins: data.goldCoins + coins }),
    setGender: (gender) =>
      save({ ...data, gender: genderSchema.parse(gender) }),
    setWorkStatus: (value) => {
      const now = new Date()
      const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      save({ ...data, status: { value: workStatusSchema.parse(value), date } })
    },
    setOutfit: (outfit) =>
      save({ ...data, outfit: outfitSchema.parse(outfit) }),
    purchaseFurniture: (roomId, itemId) => {
      const item = furnitureCatalog.find((entry) => entry.id === itemId)
      const room = data.rooms.find((entry) => entry.id === roomId)
      if (!item || !room || data.goldCoins < item.price) return false
      const scene = room.scene
      const id = uniqueId()
      const next: RoomScene =
        item.category === 'desk'
          ? {
              ...scene,
              desks: [
                ...scene.desks,
                {
                  id,
                  style: item.style,
                  occupant:
                    room.memberIds.find(
                      (member) =>
                        !scene.desks.some((desk) => desk.occupant === member),
                    ) ?? '',
                  x: 12 + (scene.desks.length % 6) * 15,
                  y: 15 + (Math.floor(scene.desks.length / 6) % 5) * 16,
                },
              ],
            }
          : {
              ...scene,
              decor: [
                ...scene.decor,
                {
                  id,
                  kind: item.kind,
                  x: 25 + (scene.decor.length % 4) * 15,
                  y: 75,
                },
              ],
            }
      save({
        ...data,
        goldCoins: data.goldCoins - item.price,
        rooms: data.rooms.map((entry) =>
          entry.id === roomId ? { ...entry, scene: next } : entry,
        ),
      })
      return true
    },
    persistent: state.persistent,
    setPlan: (plan, gender = data.gender) => save({ ...data, plan, gender }),
    setProfile: (nickname, avatar, gender = data.gender) =>
      save({ ...data, nickname, avatar, gender }),
    addFriend: (id, nickname, plan = 'member') => {
      const normalized = id.trim().toUpperCase()
      if (
        normalized === data.id ||
        data.friends.some((friend) => friend.id === normalized)
      )
        return false
      save({
        ...data,
        friends: [...data.friends, { id: normalized, nickname, plan }],
      })
      return true
    },
    renameFriend: (id, nickname, plan) =>
      save({
        ...data,
        friends: data.friends.map((friend) =>
          friend.id === id
            ? { ...friend, nickname, plan: plan ?? friend.plan }
            : friend,
        ),
      }),
    removeFriend: (id) =>
      save({
        ...data,
        friends: data.friends.filter((friend) => friend.id !== id),
        rooms: data.rooms.map((room) => ({
          ...room,
          memberIds: room.memberIds.filter((member) => member !== id),
          scene: reconcileScene(
            room.scene,
            room.memberIds.filter((member) => member !== id),
          ),
        })),
      }),
    createRoom: (name, description) => {
      if (data.rooms.length >= demoLimits[data.plan].rooms) return false
      save({
        ...data,
        rooms: [
          ...data.rooms,
          {
            id: `ROOM-${uniqueId()}`,
            name,
            description,
            createdAt: new Date().toISOString(),
            memberIds: [],
            scene: initialRoomScene(),
          },
        ],
      })
      return true
    },
    updateRoomMembers: (roomId, ids) => {
      const members = [...new Set(ids)].filter((id) =>
        data.friends.some((friend) => friend.id === id),
      )
      if (members.length > demoLimits[data.plan].people) return false
      save({
        ...data,
        rooms: data.rooms.map((room) =>
          room.id === roomId
            ? {
                ...room,
                memberIds: members,
                scene: reconcileScene(room.scene, members),
              }
            : room,
        ),
      })
      return true
    },
    updateRoomInfo: (roomId, name, description) => {
      if (!name.trim()) return
      save({
        ...data,
        rooms: data.rooms.map((room) =>
          room.id === roomId
            ? { ...room, name: name.trim(), description: description.trim() }
            : room,
        ),
      })
    },
    updateRoomScene: (roomId, scene) =>
      save({
        ...data,
        rooms: data.rooms.map((room) =>
          room.id === roomId
            ? {
                ...room,
                scene: reconcileScene(
                  roomSceneSchema.parse(scene),
                  room.memberIds,
                ),
              }
            : room,
        ),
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
