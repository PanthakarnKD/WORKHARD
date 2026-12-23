import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { httpsUrlSchema } from './lib/validation'
import { localDate } from './roomProcessDates'
import { useAuth } from './authContext'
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
  z.object({ type: z.literal('photo'), url: httpsUrlSchema }),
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
const GUEST_STORAGE_KEY = 'workhard-local-workspace-v1'

function storageKeyFor(uid: string | null) {
  return uid ? `workhard-workspace-v1:${uid}` : GUEST_STORAGE_KEY
}

function uniqueId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
}

function loadWorkspace(
  storageKey = GUEST_STORAGE_KEY,
  defaultNickname = '',
): { data: Workspace; persistent: boolean } {
  const fresh: Workspace = {
    id: `WH-${uniqueId()}`,
    nickname: defaultNickname.slice(0, 40),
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
    const stored = localStorage.getItem(storageKey)
    if (stored) {
      const parsed = workspaceSchema.safeParse(JSON.parse(stored))
      if (parsed.success) return { data: parsed.data, persistent: true }
      return { data: fresh, persistent: false }
    }
    localStorage.setItem(storageKey, JSON.stringify(fresh))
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
  const { user, configured } = useAuth()
  const uid = user?.uid ?? null
  const storageKey = storageKeyFor(uid)
  const displayName = user?.displayName ?? user?.email?.split('@')[0] ?? ''
  return (
    <LocalWorkspaceSession
      key={storageKey}
      uid={uid}
      configured={configured}
      storageKey={storageKey}
      displayName={displayName}
    >
      {children}
    </LocalWorkspaceSession>
  )
}

function LocalWorkspaceSession({
  uid,
  configured,
  storageKey,
  displayName,
  children,
}: {
  uid: string | null
  configured: boolean
  storageKey: string
  displayName: string
  children: ReactNode
}) {
  const [state, setState] = useState(() =>
    loadWorkspace(storageKey, displayName),
  )
  const stateRef = useRef(state)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    stateRef.current = state
  }, [state])
  useEffect(() => {
    if (!uid || !configured) return
    let active = true
    let unsubscribe: (() => void) | undefined
    import('./lib/firebase/workspaceSync')
      .then(({ subscribeWorkspace, saveWorkspaceRemote }) => {
        if (!active) return
        unsubscribe = subscribeWorkspace(
          uid,
          (remote) => {
            if (!active) return
            const parsed = workspaceSchema.safeParse(remote)
            if (!parsed.success) return
            const serialized = JSON.stringify(parsed.data)
            if (serialized === JSON.stringify(stateRef.current.data)) return
            try {
              localStorage.setItem(storageKey, serialized)
            } catch {
              // Storage cache is optional when cloud sync is active.
            }
            const nextState = { data: parsed.data, persistent: true }
            stateRef.current = nextState
            setState(nextState)
          },
          () => {
            if (!active) return
            // First time this account connects: seed Firestore with local data.
            void saveWorkspaceRemote(uid, stateRef.current.data).catch(() => {})
          },
          () => {
            // Keep working from local cache if offline or rules deny.
          },
        )
      })
      .catch(() => {})
    return () => {
      active = false
      unsubscribe?.()
      if (saveTimer.current) {
        clearTimeout(saveTimer.current)
        saveTimer.current = null
      }
    }
  }, [uid, configured, storageKey])
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === storageKey && event.newValue) {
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
  }, [storageKey])
  const save = (data: Workspace) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data))
      const nextState = { data, persistent: true }
      stateRef.current = nextState
      setState(nextState)
    } catch {
      const nextState = { data, persistent: false }
      stateRef.current = nextState
      setState(nextState)
    }
    if (uid && configured) {
      if (saveTimer.current) clearTimeout(saveTimer.current)
      const targetUid = uid
      saveTimer.current = setTimeout(() => {
        saveTimer.current = null
        import('./lib/firebase/workspaceSync')
          .then(({ saveWorkspaceRemote }) =>
            saveWorkspaceRemote(targetUid, data),
          )
          .catch(() => {})
      }, 350)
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
      save({
        ...data,
        status: { value: workStatusSchema.parse(value), date: localDate() },
      })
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
      const cleanName = name.trim().slice(0, 100)
      if (!cleanName) return
      save({
        ...data,
        rooms: data.rooms.map((room) =>
          room.id === roomId
            ? {
                ...room,
                name: cleanName,
                description: description.trim().slice(0, 240),
              }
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
