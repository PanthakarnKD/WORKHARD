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
import type { RoomInvite } from './lib/firebase/roomInvites'
import type { SharedRoomDoc } from './lib/firebase/sharedRooms'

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
export const roomTierSchema = z.enum(['office', 'premium'])
export type RoomTier = z.infer<typeof roomTierSchema>
export const demoLimits = {
  member: {
    rooms: 3,
    officeRooms: 3,
    premiumRooms: 0,
    people: 7,
    projects: 7,
    processes: 7,
  },
  gold: {
    rooms: 10,
    officeRooms: 7,
    premiumRooms: 3,
    people: 35,
    projects: 30,
    processes: 30,
  },
} as const
export function isRoomPremiumActive(
  tier?: RoomTier,
  ownerPlan: DemoPlan = 'gold',
) {
  return tier === 'premium' && ownerPlan === 'gold'
}
export function isRoomPremiumExpired(
  tier?: RoomTier,
  ownerPlan: DemoPlan = 'gold',
) {
  return tier === 'premium' && ownerPlan !== 'gold'
}
export function getRoomPeopleLimit(
  tier?: RoomTier,
  ownerPlan: DemoPlan = 'gold',
) {
  return isRoomPremiumActive(tier, ownerPlan) ? 35 : 7
}
export function getRoomProjectLimit(
  tier?: RoomTier,
  ownerPlan: DemoPlan = 'gold',
) {
  return isRoomPremiumActive(tier, ownerPlan) ? 30 : 7
}
export function getRoomProcessLimit(
  tier?: RoomTier,
  ownerPlan: DemoPlan = 'gold',
) {
  return isRoomPremiumActive(tier, ownerPlan) ? 30 : 7
}
const INACTIVE_WARN_DAYS = 30
const INACTIVE_DELETE_DAYS = 35
export function getRoomInactivityWarning(room: {
  memberIds: string[]
  createdAt: string
  lastActivityAt?: string
}): { daysInactive: number; daysLeft: number } | null {
  if (room.memberIds.length > 0) return null
  const refTime = Date.parse(room.lastActivityAt || room.createdAt)
  if (!Number.isFinite(refTime)) return null
  const daysInactive = Math.floor((Date.now() - refTime) / 86_400_000)
  if (daysInactive < INACTIVE_WARN_DAYS) return null
  return {
    daysInactive,
    daysLeft: Math.max(0, INACTIVE_DELETE_DAYS - daysInactive),
  }
}

export const ROOM_DELETE_MS = 7 * 24 * 60 * 60 * 1000

export function getRoomDeleteCountdown(
  room: { deletedAt?: number | null },
  now = Date.now(),
): { days: number; hours: number; remainingMs: number } | null {
  if (!room.deletedAt || !Number.isFinite(room.deletedAt)) return null
  const remainingMs = Math.max(0, room.deletedAt + ROOM_DELETE_MS - now)
  const totalHours = Math.ceil(remainingMs / 3_600_000)
  const days = Math.floor(totalHours / 24)
  const hours = totalHours % 24
  return { days, hours, remainingMs }
}
const friendSchema = z.object({
  id: z.string(),
  nickname: z.string(),
  email: z.string().email().optional(),
  plan: planSchema.default('member'),
  status: z.object({ value: workStatusSchema, date: z.string() }).optional(),
})
const roomSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  tier: roomTierSchema.optional(),
  ownerUid: z.string().optional(),
  createdAt: z.string(),
  lastActivityAt: z.string().optional(),
  deletedAt: z.number().nullable().optional(),
  memberIds: z.array(z.string()).default([]),
  scene: roomSceneSchema.default(initialRoomScene),
})
const calendarNoteSchema = z.object({
  id: z.string(),
  text: z.string(),
  createdAt: z.string(),
})
export type CalendarNote = z.infer<typeof calendarNoteSchema>
const workspaceSchema = z.object({
  id: z.string(),
  nickname: z.string(),
  friends: z.array(friendSchema),
  rooms: z.array(roomSchema),
  plan: planSchema.default('member'),
  avatar: avatarSchema.default({ type: 'animal', animal: 'cat' }),
  goldCoins: z.number().int().min(0).default(0),
  outfit: outfitSchema.default(defaultOutfit),
  gender: genderSchema.default('male'),
  status: z
    .object({ value: workStatusSchema, date: z.string() })
    .nullable()
    .default(null),
  calendarNotes: z.record(z.string(), z.array(calendarNoteSchema)).default({}),
  leaveDays: z.record(z.string(), z.string()).default({}),
  nicknameChangedAt: z.number().nullable().default(null),
  position: z.string().default(''),
  positionChangedAt: z.number().nullable().default(null),
  profileSetupDone: z.boolean().default(false),
  ownedItems: z.array(z.string()).default([]),
  avatarBg: z.string().default('sky'),
  goldExpiresAt: z.number().nullable().default(null),
  loginStreak: z.number().int().min(0).default(0),
  lastDailyClaimDate: z.string().default(''),
  santaGoldDate: z.string().default(''),
  santaGoldToday: z.number().int().min(0).default(0),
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

export const STARTER_OWNED_ITEMS: string[] = [
  'top:0',
  'top:1',
  'top:10',
  'top:16',
  'bottom:0',
  'bottom:1',
  'bottom:10',
  'bottom:16',
  'shoes:0',
  'shoes:6',
  'shoes:12',
]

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
    goldCoins: 0,
    outfit: defaultOutfit,
    gender: 'male',
    status: null,
    calendarNotes: {},
    leaveDays: {},
    nicknameChangedAt: null,
    position: '',
    positionChangedAt: null,
    profileSetupDone: false,
    ownedItems: [...STARTER_OWNED_ITEMS],
    avatarBg: 'sky',
    goldExpiresAt: null,
    loginStreak: 0,
    lastDailyClaimDate: '',
    santaGoldDate: '',
    santaGoldToday: 0,
  }
  try {
    const stored = localStorage.getItem(storageKey)
    if (stored) {
      const parsed = workspaceSchema.safeParse(JSON.parse(stored))
      if (parsed.success) {
        const now = Date.now()
        const cleanedRooms = parsed.data.rooms.filter(
          (room) => !room.deletedAt || now - room.deletedAt < ROOM_DELETE_MS,
        )
        return {
          data:
            cleanedRooms.length === parsed.data.rooms.length
              ? parsed.data
              : { ...parsed.data, rooms: cleanedRooms },
          persistent: true,
        }
      }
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
  cloudLoaded: boolean
  blocked: boolean
  sharedRoomsById: Record<string, SharedRoomDoc>
  incomingRoomInvites: RoomInvite[]
  setProfile: (
    nickname: string,
    avatar: Avatar,
    gender?: CharacterGender,
  ) => void
  completeProfileSetup: (input: {
    nickname: string
    position: string
    gender: CharacterGender
  }) => void
  setOutfit: (outfit: Outfit) => void
  setGender: (gender: CharacterGender) => void
  setWorkStatus: (status: WorkStatus) => void
  setPlan: (plan: DemoPlan, gender?: CharacterGender) => void
  addFriend: (
    id: string,
    nickname: string,
    plan?: DemoPlan,
    email?: string,
  ) => boolean
  addFriendsBulk: (
    list: Array<{
      id: string
      nickname: string
      plan?: DemoPlan
      email?: string
    }>,
  ) => number
  renameFriend: (id: string, nickname: string, plan?: DemoPlan) => void
  removeFriend: (id: string) => void
  createRoom: (name: string, description: string, tier?: RoomTier) => boolean
  upgradeRoomToPremium: (roomId: string) =>
    | { ok: true }
    | {
        ok: false
        reason:
          | 'not_gold'
          | 'limit_reached'
          | 'already_premium'
          | 'not_found'
          | 'not_owner'
      }
  joinInvitedRoom: (invite: {
    roomId: string
    roomName: string
    roomDescription: string
    roomTier: RoomTier
    ownerUid?: string
  }) => void
  updateRoomMembers: (roomId: string, ids: string[]) => boolean
  updateRoomScene: (roomId: string, scene: RoomScene) => void
  updateRoomInfo: (roomId: string, name: string, description: string) => void
  touchRoomActivity: (roomId: string) => void
  scheduleRoomDelete: (roomId: string) => void
  cancelRoomDelete: (roomId: string) => void
  purchaseFurniture: (roomId: string, itemId: string) => boolean
  collectGift: (coins: 1 | 2) => { awarded: number; capped: boolean }
  addCalendarNote: (date: string, text: string) => void
  removeCalendarNote: (date: string, noteId: string) => void
  setLeaveDay: (date: string, reason: string) => void
  removeLeaveDay: (date: string) => void
  buyWardrobeItem: (itemKey: string, price: number) => boolean
  setAvatarBg: (bgId: string) => void
  setPosition: (position: string) => void
  claimDailyReward: () => { coins: 10 | 50; streak: number } | null
}
const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export function LocalWorkspaceProvider({ children }: { children: ReactNode }) {
  const { user, configured } = useAuth()
  const uid = user?.uid ?? null
  const email = user?.email ?? null
  const storageKey = storageKeyFor(uid)
  const displayName = user?.displayName ?? user?.email?.split('@')[0] ?? ''
  return (
    <LocalWorkspaceSession
      key={storageKey}
      uid={uid}
      email={email}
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
  email,
  configured,
  storageKey,
  displayName,
  children,
}: {
  uid: string | null
  email: string | null
  configured: boolean
  storageKey: string
  displayName: string
  children: ReactNode
}) {
  const [state, setState] = useState(() =>
    loadWorkspace(storageKey, displayName),
  )
  const [cloudLoaded, setCloudLoaded] = useState(() => !(uid && configured))
  const [blocked, setBlocked] = useState(false)
  const [sharedRoomsById, setSharedRoomsById] = useState<
    Record<string, SharedRoomDoc>
  >({})
  const [incomingRoomInvites, setIncomingRoomInvites] = useState<RoomInvite[]>(
    [],
  )
  const serverAuthRef = useRef<{
    plan: DemoPlan
    goldExpiresAt: number | null
    goldCoins: number
    loginStreak: number
    lastDailyClaimDate: string
  } | null>(null)
  const hydratedProjectRoomsRef = useRef<Set<string>>(new Set())
  const stateRef = useRef(state)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingWorkspaceFlush = useRef<(() => void) | null>(null)
  const sharedSceneTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  )
  const pendingSceneFlushes = useRef<Map<string, () => void>>(new Map())
  const lastSavedWorkspaceHash = useRef<string>('')
  const lastPublishedProfileHash = useRef<string>('')
  const lastBeatAt = useRef<number>(0)
  useEffect(() => {
    stateRef.current = state
  }, [state])
  // Flush any pending debounced saves immediately if user closes/hides tab
  useEffect(() => {
    const flushAll = () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current)
        saveTimer.current = null
      }
      if (pendingWorkspaceFlush.current) {
        const fn = pendingWorkspaceFlush.current
        pendingWorkspaceFlush.current = null
        fn()
      }
      if (sharedSceneTimers.current.size > 0) {
        for (const timer of sharedSceneTimers.current.values()) {
          clearTimeout(timer)
        }
        sharedSceneTimers.current.clear()
      }
      if (pendingSceneFlushes.current.size > 0) {
        const flushes = Array.from(pendingSceneFlushes.current.values())
        pendingSceneFlushes.current.clear()
        for (const fn of flushes) fn()
      }
    }
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') flushAll()
    }
    window.addEventListener('pagehide', flushAll)
    document.addEventListener('visibilitychange', onVisChange)
    return () => {
      window.removeEventListener('pagehide', flushAll)
      document.removeEventListener('visibilitychange', onVisChange)
      flushAll()
    }
  }, [])
  useEffect(() => {
    if (!uid || !email || !configured) return
    let active = true
    let unsubUser: (() => void) | null = null
    // Cost-optimized 10-minute heartbeat (only while tab is visible) cuts writes by ~50–65%
    const HEARTBEAT_MS = 10 * 60 * 1000
    const MIN_VISIBLE_GAP_MS = 9 * 60 * 1000

    const beat = (force = false) => {
      if (!active || document.visibilityState === 'hidden') return
      const now = Date.now()
      if (!force && now - lastBeatAt.current < MIN_VISIBLE_GAP_MS) return
      lastBeatAt.current = now
      import('./lib/firebase/admin')
        .then(({ upsertOwnUserRecord }) =>
          upsertOwnUserRecord({
            uid,
            email,
            nickname: stateRef.current.data.nickname || displayName,
          }),
        )
        .catch(() => {})
      import('./lib/firebase/userDirectory')
        .then(({ publishUserProfile }) =>
          publishUserProfile({
            uid,
            email,
            nickname: stateRef.current.data.nickname || displayName,
            lastSeen: now,
          }),
        )
        .catch(() => {})
    }

    // Single real-time subscription for plan/goldExpiresAt/goldCoins/dailyClaim (1 read per session).
    import('./lib/firebase/admin')
      .then(({ subscribeOwnUserRecord, effectivePlan }) => {
        if (!active) return
        unsubUser = subscribeOwnUserRecord(uid, (record) => {
          if (!active || !record) return
          setBlocked(record.blocked === true)
          const serverPlan = effectivePlan(record)
          const cur = stateRef.current.data
          const serverDate = record.lastDailyClaimDate || ''
          const shouldSyncClaim =
            Boolean(serverDate) && serverDate >= cur.lastDailyClaimDate
          const nextGold =
            typeof record.goldCoins === 'number' &&
            Number.isFinite(record.goldCoins)
              ? Math.max(0, Math.floor(record.goldCoins))
              : cur.goldCoins
          const nextStreak = shouldSyncClaim
            ? record.loginStreak
            : cur.loginStreak
          const nextClaimDate = shouldSyncClaim
            ? serverDate
            : cur.lastDailyClaimDate
          serverAuthRef.current = {
            plan: serverPlan,
            goldExpiresAt: record.goldExpiresAt,
            goldCoins: nextGold,
            loginStreak: nextStreak,
            lastDailyClaimDate: nextClaimDate,
          }
          let nextOutfit = cur.outfit
          if (serverPlan === 'member') {
            const cleaned = { ...cur.outfit }
            if (cleaned.hat === 2) cleaned.hat = -1
            if (cleaned.bottom === 7) cleaned.bottom = 0
            if (cleaned.shoes === 3) cleaned.shoes = -1
            if (cleaned.glasses === 3) cleaned.glasses = -1
            if (cleaned.held === 3) cleaned.held = -1
            if (
              cleaned.hat !== cur.outfit.hat ||
              cleaned.bottom !== cur.outfit.bottom ||
              cleaned.shoes !== cur.outfit.shoes ||
              cleaned.glasses !== cur.outfit.glasses ||
              cleaned.held !== cur.outfit.held
            ) {
              nextOutfit = cleaned
            }
          }
          const planChanged = cur.plan !== serverPlan
          if (
            planChanged ||
            cur.goldExpiresAt !== record.goldExpiresAt ||
            cur.goldCoins !== nextGold ||
            cur.loginStreak !== nextStreak ||
            cur.lastDailyClaimDate !== nextClaimDate ||
            nextOutfit !== cur.outfit
          ) {
            const next = {
              data: {
                ...cur,
                plan: serverPlan,
                goldExpiresAt: record.goldExpiresAt,
                goldCoins: nextGold,
                loginStreak: nextStreak,
                lastDailyClaimDate: nextClaimDate,
                outfit: nextOutfit,
              },
              persistent: stateRef.current.persistent,
            }
            try {
              localStorage.setItem(storageKey, JSON.stringify(next.data))
            } catch {
              // ignore storage errors
            }
            stateRef.current = next
            setState(next)
            if (planChanged || nextOutfit !== cur.outfit) {
              import('./lib/firebase/userDirectory')
                .then(({ publishUserProfile }) =>
                  publishUserProfile({
                    uid,
                    email,
                    nickname: next.data.nickname || displayName,
                    plan: serverPlan,
                    outfit: nextOutfit,
                  }),
                )
                .catch(() => {})
            }
          }
        })
      })
      .catch(() => {})

    beat(true)
    const timer = window.setInterval(() => beat(false), HEARTBEAT_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') beat(false)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      active = false
      unsubUser?.()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [uid, email, configured, displayName, storageKey])
  useEffect(() => {
    if (!uid || !email || !configured) return
    const d = stateRef.current.data
    const profilePayload = {
      uid,
      email,
      nickname: d.nickname || displayName,
      position: d.position,
      status: d.status,
      gender: d.gender,
      outfit: d.outfit,
      plan: d.plan,
      leaveDays: d.leaveDays,
    }
    const hash = JSON.stringify(profilePayload)
    if (hash === lastPublishedProfileHash.current) return
    lastPublishedProfileHash.current = hash
    import('./lib/firebase/userDirectory')
      .then(({ publishUserProfile }) => publishUserProfile(profilePayload))
      .catch(() => {})
  }, [uid, email, configured, displayName])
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
            setCloudLoaded(true)
            const isLegacyEstablished =
              !parsed.data.profileSetupDone &&
              (Boolean(parsed.data.nicknameChangedAt) ||
                parsed.data.rooms.length > 0 ||
                parsed.data.friends.length > 0)
            const authOverlay = serverAuthRef.current
            const normalized: Workspace = {
              ...parsed.data,
              ...(isLegacyEstablished ? { profileSetupDone: true } : {}),
              // Never allow stale workspace doc to clobber authoritative Gold/Plan from workhard_users
              ...(authOverlay
                ? {
                    plan: authOverlay.plan,
                    goldExpiresAt: authOverlay.goldExpiresAt,
                    goldCoins: authOverlay.goldCoins,
                    loginStreak: authOverlay.loginStreak,
                    lastDailyClaimDate: authOverlay.lastDailyClaimDate,
                  }
                : {}),
              ownedItems: Array.from(
                new Set([...parsed.data.ownedItems, ...STARTER_OWNED_ITEMS]),
              ),
            }
            const serialized = JSON.stringify(normalized)
            if (serialized === JSON.stringify(stateRef.current.data)) return
            try {
              localStorage.setItem(storageKey, serialized)
            } catch {
              // Storage cache is optional when cloud sync is active.
            }
            const nextState = { data: normalized, persistent: true }
            stateRef.current = nextState
            setState(nextState)
          },
          () => {
            if (!active) return
            setCloudLoaded(true)
            // First time this account connects: seed Firestore with local data.
            void saveWorkspaceRemote(uid, stateRef.current.data).catch(() => { })
          },
          () => {
            // Keep working from local cache if offline or rules deny; do NOT flip cloudLoaded
            // so FirstLoginSetupModal will never overwrite an existing cloud workspace on transient error.
          },
        )
      })
      .catch(() => { })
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
    if (!uid || !configured) return
    let active = true
    let unsubscribe: (() => void) | null = null
    import('./lib/firebase/roomInvites')
      .then(({ subscribeOutgoingRoomInvites }) => {
        if (!active) return
        unsubscribe = subscribeOutgoingRoomInvites(uid, (invites) => {
          if (!active) return
          const accepted = invites.filter((inv) => inv.status === 'accepted')
          if (!accepted.length) return
          const current = stateRef.current.data
          let changed = false
          let nextFriends = [...current.friends]
          const nextRooms = current.rooms.map((room) => {
            const roomAccepted = accepted.filter((inv) => inv.roomId === room.id)
            if (!roomAccepted.length) return room
            const cap = getRoomPeopleLimit(room.tier, current.plan)
            let memberIds = [...room.memberIds]
            let roomChanged = false
            for (const inv of roomAccepted) {
              const lowerEmail = inv.toEmail.trim().toLowerCase()
              const realMemberUid = inv.acceptedByUid || inv.toUid
              let friend = nextFriends.find(
                (f) =>
                  f.id === realMemberUid ||
                  f.id === inv.toUid ||
                  (f.email && f.email.trim().toLowerCase() === lowerEmail),
              )
              if (!friend) {
                friend = {
                  id: realMemberUid,
                  nickname: inv.toNickname || inv.toEmail,
                  email: lowerEmail,
                  plan: 'member',
                }
                nextFriends = [...nextFriends, friend]
                changed = true
              } else if (friend.id !== realMemberUid && inv.acceptedByUid) {
                friend = { ...friend, id: realMemberUid }
                nextFriends = nextFriends.map((f) =>
                  f.email?.trim().toLowerCase() === lowerEmail ? friend! : f,
                )
                changed = true
              }
              if (!memberIds.includes(friend.id) && memberIds.length + 1 < cap) {
                memberIds = [...memberIds, friend.id]
                roomChanged = true
                changed = true
              }
            }
            if (!roomChanged) return room
            return {
              ...room,
              memberIds,
              scene: reconcileScene(room.scene, memberIds),
            }
          })
          if (changed) {
            const nextData: Workspace = {
              ...current,
              friends: nextFriends,
              rooms: nextRooms,
            }
            try {
              localStorage.setItem(storageKey, JSON.stringify(nextData))
            } catch {
              // ignore storage errors
            }
            const nextState = { data: nextData, persistent: true }
            stateRef.current = nextState
            setState(nextState)
            import('./lib/firebase/workspaceSync')
              .then(({ saveWorkspaceRemote }) =>
                saveWorkspaceRemote(uid, nextData),
              )
              .catch(() => {})
          }
        })
      })
      .catch(() => {})
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [uid, configured, storageKey])
  // Single centralized incoming room invites subscription (shared by NotificationBell & LocalWorkspacePage)
  useEffect(() => {
    if (!uid || !configured) return
    let active = true
    let unsubscribe: (() => void) | null = null
    import('./lib/firebase/roomInvites')
      .then(({ subscribeIncomingRoomInvites }) => {
        if (!active) return
        unsubscribe = subscribeIncomingRoomInvites(
          uid,
          (list) => {
            if (active) setIncomingRoomInvites(list)
          },
          email,
        )
      })
      .catch(() => {})
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [uid, email, configured])
  useEffect(() => {
    if (!uid || !configured) return
    let active = true
    let unsubscribe: (() => void) | null = null
    import('./lib/firebase/sharedRooms')
      .then(({ subscribeMySharedRooms, listRoomProjectsOnce }) => {
        if (!active) return
        unsubscribe = subscribeMySharedRooms(uid, (sharedList) => {
          if (!active) return
          const mapObj: Record<string, SharedRoomDoc> = {}
          for (const s of sharedList) mapObj[s.id] = s
          setSharedRoomsById(mapObj)
          const current = stateRef.current.data
          let changed = false
          let nextFriends = [...current.friends]
          const byId = new Map(sharedList.map((s) => [s.id, s]))

          const syncSharedToLocal = (
            shared: (typeof sharedList)[number],
            existing?: Workspace['rooms'][number],
          ): Workspace['rooms'][number] => {
            const otherUids = shared.memberUids.filter((id) => id !== uid)
            for (const mUid of otherUids) {
              const info = shared.members[mUid]
              if (!info) continue
              const lower = info.email.trim().toLowerCase()
              const exists = nextFriends.some(
                (f) =>
                  f.id === mUid ||
                  (lower && f.email?.trim().toLowerCase() === lower),
              )
              if (!exists) {
                nextFriends = [
                  ...nextFriends,
                  {
                    id: mUid,
                    nickname: info.nickname || info.email || mUid,
                    email: lower || undefined,
                    plan: 'member',
                  },
                ]
                changed = true
              }
            }
            const resolvedMemberIds = otherUids.map((mUid) => {
              const info = shared.members[mUid]
              const lower = info?.email.trim().toLowerCase()
              const matched = nextFriends.find(
                (f) =>
                  f.id === mUid ||
                  (lower && f.email?.trim().toLowerCase() === lower),
              )
              return matched ? matched.id : mUid
            })
            return {
              id: shared.id,
              name: shared.name,
              description: shared.description,
              tier: shared.tier,
              ownerUid: shared.ownerUid,
              createdAt: existing?.createdAt ?? new Date().toISOString(),
              lastActivityAt: existing?.lastActivityAt,
              deletedAt: shared.deletedAt,
              memberIds: resolvedMemberIds,
              scene: {
                ...shared.scene,
                projects:
                  shared.scene.projects.length > 0
                    ? shared.scene.projects
                    : (existing?.scene.projects ?? []),
              },
            }
          }

          const nowMs = Date.now()
          for (const shared of sharedList) {
            if (
              shared.deletedAt &&
              nowMs - shared.deletedAt >= ROOM_DELETE_MS &&
              shared.ownerUid === uid
            ) {
              import('./lib/firebase/sharedRooms')
                .then(({ deleteSharedRoomRemote }) =>
                  deleteSharedRoomRemote(shared.id),
                )
                .catch(() => {})
            }
          }

          const mergedRooms: Workspace['rooms'] = []
          for (const localRoom of current.rooms) {
            const shared = byId.get(localRoom.id)
            if (!shared) {
              // Prune invited rooms if owner deleted them or kicked this user
              if (localRoom.ownerUid && localRoom.ownerUid !== uid) {
                changed = true
                continue
              }
              mergedRooms.push(localRoom)
              continue
            }
            byId.delete(localRoom.id)
            const synced = syncSharedToLocal(shared, localRoom)
            if (JSON.stringify(synced) !== JSON.stringify(localRoom)) {
              changed = true
              mergedRooms.push(synced)
            } else {
              mergedRooms.push(localRoom)
            }
          }

          for (const shared of byId.values()) {
            if (
              shared.deletedAt &&
              nowMs - shared.deletedAt >= ROOM_DELETE_MS
            ) {
              continue
            }
            mergedRooms.push(syncSharedToLocal(shared))
            changed = true
          }

          const activeMergedRooms = mergedRooms.filter(
            (r) => !r.deletedAt || nowMs - r.deletedAt < ROOM_DELETE_MS,
          )
          if (activeMergedRooms.length !== mergedRooms.length) {
            changed = true
          }

          if (changed) {
            const nextData: Workspace = {
              ...current,
              friends: nextFriends,
              rooms: activeMergedRooms,
            }
            try {
              localStorage.setItem(storageKey, JSON.stringify(nextData))
            } catch {
              // ignore storage errors
            }
            const nextState = { data: nextData, persistent: true }
            stateRef.current = nextState
            setState(nextState)
          }

          // Hydrate subcollection projects once per shared room so Dashboard / Assigned Tasks / Work Zone
          // show accurate projects for invited members and owners on new devices without extra live listeners.
          for (const shared of sharedList) {
            if (hydratedProjectRoomsRef.current.has(shared.id)) continue
            hydratedProjectRoomsRef.current.add(shared.id)
            void listRoomProjectsOnce(shared.id)
              .then((projList) => {
                if (!active || projList.length === 0) return
                const latest = stateRef.current.data
                const idx = latest.rooms.findIndex((r) => r.id === shared.id)
                if (idx < 0) return
                const target = latest.rooms[idx]
                if (
                  JSON.stringify(target.scene.projects) ===
                  JSON.stringify(projList)
                ) {
                  return
                }
                const nextRooms = latest.rooms.map((r) =>
                  r.id === shared.id
                    ? { ...r, scene: { ...r.scene, projects: projList } }
                    : r,
                )
                const nextData: Workspace = { ...latest, rooms: nextRooms }
                try {
                  localStorage.setItem(storageKey, JSON.stringify(nextData))
                } catch {
                  // ignore
                }
                const nextState = { data: nextData, persistent: true }
                stateRef.current = nextState
                setState(nextState)
              })
              .catch(() => {})
          }
        })
      })
      .catch(() => {})
    return () => {
      active = false
      unsubscribe?.()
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
      const targetEmail = email
      const fallbackName = displayName
      // Lean 1500ms debounce + diff-check avoids redundant writes on rapid edits,
      // with automatic flush on pagehide/visibilitychange so no edit is lost.
      const runFlush = () => {
        const wsHash = JSON.stringify(data)
        if (wsHash !== lastSavedWorkspaceHash.current) {
          lastSavedWorkspaceHash.current = wsHash
          import('./lib/firebase/workspaceSync')
            .then(({ saveWorkspaceRemote }) =>
              saveWorkspaceRemote(targetUid, data),
            )
            .catch(() => {})
        }
        if (targetEmail) {
          const profilePayload = {
            uid: targetUid,
            email: targetEmail,
            nickname: data.nickname || fallbackName,
            position: data.position,
            status: data.status,
            gender: data.gender,
            outfit: data.outfit,
            plan: data.plan,
            leaveDays: data.leaveDays,
          }
          const profileHash = JSON.stringify(profilePayload)
          // Only write to public email directory when public profile fields actually changed.
          if (profileHash !== lastPublishedProfileHash.current) {
            lastPublishedProfileHash.current = profileHash
            import('./lib/firebase/userDirectory')
              .then(({ publishUserProfile }) =>
                publishUserProfile(profilePayload),
              )
              .catch(() => {})
          }
        }
      }
      pendingWorkspaceFlush.current = runFlush
      saveTimer.current = setTimeout(() => {
        saveTimer.current = null
        pendingWorkspaceFlush.current = null
        runFlush()
      }, 1500)
    }
  }
  const { data } = state
  const value: WorkspaceContextValue = {
    data,
    cloudLoaded,
    blocked,
    sharedRoomsById,
    incomingRoomInvites,
    collectGift: (coins) => {
      // Disable client-side gift minting for signed-in cloud accounts to prevent Gold spoofing
      if (uid && configured) {
        return { awarded: 0, capped: true }
      }
      const today = localDate()
      const earnedToday =
        data.santaGoldDate === today ? data.santaGoldToday : 0
      const remaining = Math.max(0, 20 - earnedToday)
      const awarded = Math.min(coins, remaining)
      if (awarded <= 0) {
        return { awarded: 0, capped: true }
      }
      save({
        ...data,
        goldCoins: data.goldCoins + awarded,
        santaGoldDate: today,
        santaGoldToday: earnedToday + awarded,
      })
      return { awarded, capped: earnedToday + awarded >= 20 }
    },
    setGender: (gender) =>
      save({ ...data, gender: genderSchema.parse(gender) }),
    setWorkStatus: (value) => {
      const status = { value: workStatusSchema.parse(value), date: localDate() }
      save({
        ...data,
        status,
      })
    },
    addCalendarNote: (date, text) => {
      const clean = text.trim().slice(0, 200)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !clean) return
      const current = data.calendarNotes[date] ?? []
      save({
        ...data,
        calendarNotes: {
          ...data.calendarNotes,
          [date]: [
            ...current,
            {
              id: uniqueId(),
              text: clean,
              createdAt: new Date().toISOString(),
            },
          ],
        },
      })
    },
    removeCalendarNote: (date, noteId) => {
      const current = data.calendarNotes[date] ?? []
      const next = current.filter((note) => note.id !== noteId)
      const updated = { ...data.calendarNotes }
      if (next.length) updated[date] = next
      else delete updated[date]
      save({ ...data, calendarNotes: updated })
    },
    setLeaveDay: (date, reason) => {
      const clean = reason.trim().slice(0, 60)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !clean) return
      const mappedStatus: WorkStatus | null =
        clean.includes('พักร้อน') || clean.toLowerCase().includes('vacation')
          ? 'vacation'
          : clean.includes('ป่วย') || clean.toLowerCase().includes('sick')
            ? 'sickLeave'
            : clean.includes('ลากิจ') || clean.toLowerCase().includes('personal')
              ? 'personalLeave'
              : null
      const today = localDate()
      save({
        ...data,
        leaveDays: {
          ...data.leaveDays,
          [date]: clean,
        },
        ...(date === today && mappedStatus
          ? { status: { value: mappedStatus, date: today } }
          : {}),
      })
    },
    removeLeaveDay: (date) => {
      if (!(date in data.leaveDays)) return
      const updated = { ...data.leaveDays }
      delete updated[date]
      const today = localDate()
      const isClearingTodayLeave =
        date === today &&
        data.status?.date === today &&
        (data.status.value === 'vacation' ||
          data.status.value === 'sickLeave' ||
          data.status.value === 'personalLeave')
      save({
        ...data,
        leaveDays: updated,
        ...(isClearingTodayLeave ? { status: null } : {}),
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
      if (uid && configured) {
        import('./lib/firebase/admin')
          .then(({ spendOwnGoldAtomic }) => spendOwnGoldAtomic(uid, item.price))
          .catch(() => {})
      }
      return true
    },
    persistent: state.persistent,
    setPlan: (plan, gender = data.gender) => {
      // Signed-in accounts cannot self-upgrade plan on client; plan is strictly server-authoritative.
      if (uid && configured) {
        save({ ...data, gender })
        return
      }
      save({ ...data, plan, gender })
    },
    buyWardrobeItem: (itemKey, price) => {
      const cleanPrice = Math.floor(price)
      if (
        !itemKey ||
        !Number.isFinite(cleanPrice) ||
        cleanPrice < 0 ||
        data.ownedItems.includes(itemKey) ||
        data.goldCoins < cleanPrice
      ) {
        return false
      }
      const optimistic: Workspace = {
        ...data,
        goldCoins: data.goldCoins - cleanPrice,
        ownedItems: [...data.ownedItems, itemKey],
      }
      if (uid && configured) {
        // Optimistically update local UI, then deduct Gold atomically on server BEFORE persisting ownedItems to cloud.
        try {
          localStorage.setItem(storageKey, JSON.stringify(optimistic))
        } catch {
          // ignore
        }
        const optState = { data: optimistic, persistent: stateRef.current.persistent }
        stateRef.current = optState
        setState(optState)
        import('./lib/firebase/admin')
          .then(({ spendOwnGoldAtomic }) => spendOwnGoldAtomic(uid, cleanPrice))
          .then((res) => {
            if (!res.spent) {
              // Roll back if server rejected (e.g., concurrent 2-tab double-spend attempt)
              const cur = stateRef.current.data
              const rolledBack: Workspace = {
                ...cur,
                goldCoins: res.goldCoins,
                ownedItems: cur.ownedItems.filter((k) => k !== itemKey),
              }
              try {
                localStorage.setItem(storageKey, JSON.stringify(rolledBack))
              } catch {
                // ignore
              }
              const rbState = { data: rolledBack, persistent: stateRef.current.persistent }
              stateRef.current = rbState
              setState(rbState)
              return
            }
            const confirmed: Workspace = {
              ...stateRef.current.data,
              goldCoins: res.goldCoins,
            }
            try {
              localStorage.setItem(storageKey, JSON.stringify(confirmed))
            } catch {
              // ignore
            }
            const nextState = { data: confirmed, persistent: true }
            stateRef.current = nextState
            setState(nextState)
            lastSavedWorkspaceHash.current = JSON.stringify(confirmed)
            import('./lib/firebase/workspaceSync')
              .then(({ saveWorkspaceRemote }) =>
                saveWorkspaceRemote(uid, confirmed),
              )
              .catch(() => {})
            import('./lib/firebase/auditLogs')
              .then(({ logAuditEvent }) =>
                logAuditEvent({
                  actorUid: uid,
                  actorEmail: email || '',
                  actorNickname: confirmed.nickname || displayName,
                  action: 'wardrobe_purchased',
                  detail: `Bought wardrobe item ${itemKey} for ${cleanPrice} Gold`,
                }),
              )
              .catch(() => {})
          })
          .catch(() => {
            // Roll back optimistic item on network/permission failure so unpaid items never persist
            const cur = stateRef.current.data
            const rolledBack: Workspace = {
              ...cur,
              goldCoins: cur.goldCoins + cleanPrice,
              ownedItems: cur.ownedItems.filter((k) => k !== itemKey),
            }
            try {
              localStorage.setItem(storageKey, JSON.stringify(rolledBack))
            } catch {
              // ignore
            }
            const rbState = { data: rolledBack, persistent: stateRef.current.persistent }
            stateRef.current = rbState
            setState(rbState)
          })
      } else {
        save(optimistic)
      }
      return true
    },
    claimDailyReward: () => {
      const today = localDate()
      if (data.lastDailyClaimDate === today) return null
      const yesterdayDate = new Date()
      yesterdayDate.setDate(yesterdayDate.getDate() - 1)
      const yesterday = localDate(yesterdayDate)
      const streak =
        data.lastDailyClaimDate === yesterday ? data.loginStreak + 1 : 1
      const coins: 10 | 50 = streak % 7 === 0 ? 50 : 10
      const optimistic: Workspace = {
        ...data,
        goldCoins: data.goldCoins + coins,
        loginStreak: streak,
        lastDailyClaimDate: today,
      }
      if (uid && configured) {
        // Update local UI optimistically; write to cloud workspace ONLY after atomic server claim succeeds
        try {
          localStorage.setItem(storageKey, JSON.stringify(optimistic))
        } catch {
          // ignore
        }
        const optState = { data: optimistic, persistent: stateRef.current.persistent }
        stateRef.current = optState
        setState(optState)
        import('./lib/firebase/admin')
          .then(({ claimDailyLoginAtomic }) =>
            claimDailyLoginAtomic({
              uid,
              email: email || '',
              nickname: data.nickname || displayName || email || uid,
              today,
              yesterday,
              fallbackGold: data.goldCoins,
              fallbackStreak: data.loginStreak,
            }),
          )
          .then((res) => {
            const reconciled: Workspace = {
              ...stateRef.current.data,
              goldCoins: res.goldCoins,
              loginStreak: res.streak,
              lastDailyClaimDate: res.lastDailyClaimDate,
            }
            try {
              localStorage.setItem(storageKey, JSON.stringify(reconciled))
            } catch {
              // ignore storage errors
            }
            const nextState = { data: reconciled, persistent: true }
            stateRef.current = nextState
            setState(nextState)
            // Flush immediately to Firestore workspace so refresh/other device never loses Gold.
            lastSavedWorkspaceHash.current = JSON.stringify(reconciled)
            import('./lib/firebase/workspaceSync')
              .then(({ saveWorkspaceRemote }) =>
                saveWorkspaceRemote(uid, reconciled),
              )
              .catch(() => {})
          })
          .catch(() => {
            // Roll back optimistic daily claim if Firestore 20h server-time lock or network rejected it
            const cur = stateRef.current.data
            const rolledBack: Workspace = {
              ...cur,
              goldCoins: Math.max(0, cur.goldCoins - coins),
              loginStreak: data.loginStreak,
              lastDailyClaimDate: data.lastDailyClaimDate,
            }
            try {
              localStorage.setItem(storageKey, JSON.stringify(rolledBack))
            } catch {
              // ignore
            }
            const rbState = { data: rolledBack, persistent: stateRef.current.persistent }
            stateRef.current = rbState
            setState(rbState)
          })
      } else {
        save(optimistic)
      }
      return { coins, streak }
    },
    setAvatarBg: (avatarBg) => save({ ...data, avatarBg }),
    setPosition: (position) => {
      const clean = position.trim().slice(0, 60)
      if (clean === data.position) return
      save({
        ...data,
        position: clean,
        positionChangedAt: Date.now(),
      })
    },
    setProfile: (nickname, avatar, gender = data.gender) => {
      const cleanName = nickname.trim().slice(0, 40)
      const nameChanged = cleanName !== data.nickname
      save({
        ...data,
        nickname: cleanName,
        avatar,
        gender,
        nicknameChangedAt: nameChanged
          ? Date.now()
          : data.nicknameChangedAt,
      })
      if (uid && email && configured) {
        import('./lib/firebase/userDirectory')
          .then(({ publishUserProfile }) =>
            publishUserProfile({ uid, email, nickname: cleanName }),
          )
          .catch(() => { })
      }
    },
    addFriend: (id, nickname, plan = 'member', friendEmail) => {
      const normalized = id.trim()
      if (
        !normalized ||
        normalized === data.id ||
        normalized === uid ||
        data.friends.some(
          (friend) =>
            friend.id.toUpperCase() === normalized.toUpperCase() ||
            (friendEmail &&
              friend.email &&
              friend.email.toLowerCase() === friendEmail.trim().toLowerCase()),
        )
      )
        return false
      save({
        ...data,
        friends: [
          ...data.friends,
          {
            id: /^WH-/i.test(normalized) ? normalized.toUpperCase() : normalized,
            nickname,
            plan,
            ...(friendEmail ? { email: friendEmail.trim().toLowerCase() } : {}),
          },
        ],
      })
      return true
    },
    addFriendsBulk: (list) => {
      const existingIds = new Set(data.friends.map((f) => f.id.toUpperCase()))
      const existingEmails = new Set(
        data.friends.flatMap((f) => (f.email ? [f.email.toLowerCase()] : [])),
      )
      const added: typeof data.friends = []
      for (const item of list) {
        const normalized = item.id.trim()
        const email = item.email?.trim().toLowerCase() || ''
        if (!normalized || normalized === data.id || normalized === uid) continue
        if (existingIds.has(normalized.toUpperCase())) continue
        if (email && existingEmails.has(email)) continue
        existingIds.add(normalized.toUpperCase())
        if (email) existingEmails.add(email)
        added.push({
          id: /^WH-/i.test(normalized) ? normalized.toUpperCase() : normalized,
          nickname: item.nickname.trim() || email.split('@')[0] || 'User',
          plan: item.plan ?? 'member',
          ...(email ? { email } : {}),
        })
      }
      if (added.length > 0) {
        save({ ...data, friends: [...data.friends, ...added] })
      }
      return added.length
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
    createRoom: (name, description, tier = 'office') => {
      const limits = demoLimits[data.plan]
      const ownedActive = data.rooms.filter(
        (r) => !r.deletedAt && (!r.ownerUid || !uid || r.ownerUid === uid),
      )
      const usedOffice = ownedActive.filter(
        (r) => (r.tier ?? 'office') === 'office',
      ).length
      const usedPremium = ownedActive.filter(
        (r) => r.tier === 'premium',
      ).length
      if (tier === 'premium') {
        if (usedPremium >= limits.premiumRooms) return false
      } else {
        if (usedOffice >= limits.officeRooms) return false
      }
      if (ownedActive.length >= limits.rooms) return false
      const newRoom = {
        id: `ROOM-${uniqueId()}`,
        name,
        description,
        tier,
        ...(uid ? { ownerUid: uid } : {}),
        createdAt: new Date().toISOString(),
        lastActivityAt: new Date().toISOString(),
        memberIds: [],
        scene: initialRoomScene(),
      }
      save({
        ...data,
        rooms: [...data.rooms, newRoom],
      })
      if (uid && configured) {
        import('./lib/firebase/sharedRooms')
          .then(({ publishSharedRoom }) =>
            publishSharedRoom({
              id: newRoom.id,
              name: newRoom.name,
              description: newRoom.description,
              tier: newRoom.tier,
              ownerUid: uid,
              ownerEmail: email || '',
              ownerNickname: data.nickname || displayName || email || 'Host',
              scene: newRoom.scene,
            }),
          )
          .catch(() => {})
        import('./lib/firebase/auditLogs')
          .then(({ logAuditEvent }) =>
            logAuditEvent({
              actorUid: uid,
              actorEmail: email || '',
              actorNickname: data.nickname || displayName,
              action: 'room_created',
              detail: `Created ${newRoom.tier === 'premium' ? 'Premium Office' : 'Office'}: ${newRoom.name}`,
            }),
          )
          .catch(() => {})
      }
      return true
    },
    joinInvitedRoom: (invite) => {
      if (data.rooms.some((r) => r.id === invite.roomId)) return
      save({
        ...data,
        rooms: [
          ...data.rooms,
          {
            id: invite.roomId,
            name: invite.roomName,
            description: invite.roomDescription,
            tier: invite.roomTier,
            ownerUid: invite.ownerUid,
            createdAt: new Date().toISOString(),
            memberIds: [],
            scene: initialRoomScene(),
          },
        ],
      })
    },
    updateRoomMembers: (roomId, ids) => {
      const targetRoom = data.rooms.find((r) => r.id === roomId)
      const cap = getRoomPeopleLimit(targetRoom?.tier, data.plan)
      const members = [...new Set(ids)].filter((id) =>
        data.friends.some((friend) => friend.id === id),
      )
      if (members.length + 1 > cap) return false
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
    touchRoomActivity: (roomId) => {
      const nowIso = new Date().toISOString()
      save({
        ...data,
        rooms: data.rooms.map((room) =>
          room.id === roomId ? { ...room, lastActivityAt: nowIso } : room,
        ),
      })
    },
    scheduleRoomDelete: (roomId) => {
      const target = data.rooms.find((r) => r.id === roomId)
      if (!target || target.deletedAt) return
      if (target.ownerUid && uid && target.ownerUid !== uid) return
      const now = Date.now()
      save({
        ...data,
        rooms: data.rooms.map((room) =>
          room.id === roomId ? { ...room, deletedAt: now } : room,
        ),
      })
      if (uid && configured) {
        import('./lib/firebase/sharedRooms')
          .then(({ updateSharedRoomDeletedAt }) =>
            updateSharedRoomDeletedAt(roomId, now),
          )
          .catch(() => {})
        import('./lib/firebase/auditLogs')
          .then(({ logAuditEvent }) =>
            logAuditEvent({
              actorUid: uid,
              actorEmail: email || '',
              actorNickname: data.nickname || displayName,
              action: 'room_deleted',
              detail: `Scheduled 7-day deletion for room: ${target.name}`,
            }),
          )
          .catch(() => {})
      }
    },
    cancelRoomDelete: (roomId) => {
      const target = data.rooms.find((r) => r.id === roomId)
      if (!target || !target.deletedAt) return
      if (target.ownerUid && uid && target.ownerUid !== uid) return
      save({
        ...data,
        rooms: data.rooms.map((room) =>
          room.id === roomId ? { ...room, deletedAt: null } : room,
        ),
      })
      if (uid && configured) {
        import('./lib/firebase/sharedRooms')
          .then(({ updateSharedRoomDeletedAt }) =>
            updateSharedRoomDeletedAt(roomId, null),
          )
          .catch(() => {})
      }
    },
    upgradeRoomToPremium: (roomId) => {
      const target = data.rooms.find((r) => r.id === roomId)
      if (!target) return { ok: false, reason: 'not_found' }
      if (target.tier === 'premium') {
        return { ok: false, reason: 'already_premium' }
      }
      if (target.ownerUid && uid && target.ownerUid !== uid) {
        return { ok: false, reason: 'not_owner' }
      }
      if (data.plan !== 'gold') {
        return { ok: false, reason: 'not_gold' }
      }
      const usedPremium = data.rooms.filter(
        (r) =>
          r.tier === 'premium' &&
          !r.deletedAt &&
          (!r.ownerUid || !uid || r.ownerUid === uid),
      ).length
      if (usedPremium >= demoLimits.gold.premiumRooms) {
        return { ok: false, reason: 'limit_reached' }
      }
      save({
        ...data,
        rooms: data.rooms.map((room) =>
          room.id === roomId ? { ...room, tier: 'premium' } : room,
        ),
      })
      if (uid && configured) {
        import('./lib/firebase/sharedRooms')
          .then(({ upgradeSharedRoomTier }) => upgradeSharedRoomTier(roomId))
          .catch(() => {})
      }
      return { ok: true }
    },
    completeProfileSetup: ({ nickname, position, gender }) => {
      const cleanName = nickname.trim().slice(0, 40)
      const cleanPos = position.trim().slice(0, 40)
      const nextHairStyle = gender === 'female' ? 4 : 0
      const nextTop = gender === 'female' ? 16 : 10
      const nextBottom = gender === 'female' ? 16 : 10
      const nextShoes = gender === 'female' ? 12 : 6
      save({
        ...data,
        nickname: cleanName || data.nickname,
        position: cleanPos,
        gender,
        profileSetupDone: true,
        outfit: {
          ...data.outfit,
          hairStyle: nextHairStyle,
          top: nextTop,
          bottom: nextBottom,
          shoes: nextShoes,
        },
        ownedItems: Array.from(
          new Set([...data.ownedItems, ...STARTER_OWNED_ITEMS]),
        ),
      })
    },
    updateRoomInfo: (roomId, name, description) => {
      const cleanName = name.trim().slice(0, 100)
      if (!cleanName) return
      const cleanDesc = description.trim().slice(0, 240)
      save({
        ...data,
        rooms: data.rooms.map((room) =>
          room.id === roomId
            ? {
              ...room,
              name: cleanName,
              description: cleanDesc,
            }
            : room,
        ),
      })
      if (uid && configured) {
        import('./lib/firebase/sharedRooms')
          .then(({ updateSharedRoomInfo }) =>
            updateSharedRoomInfo(roomId, cleanName, cleanDesc),
          )
          .catch(() => {})
      }
    },
    updateRoomScene: (roomId, scene) => {
      const curData = stateRef.current.data
      const target = curData.rooms.find((r) => r.id === roomId)
      const reconciled = reconcileScene(
        roomSceneSchema.parse(scene),
        target?.memberIds ?? [],
      )
      // Detect any project edited from Dashboard / Assigned Tasks / RoomPage so subcollection stays synced!
      const prevProjects = target?.scene.projects ?? []
      const changedProjects = reconciled.projects.filter((proj) => {
        const old = prevProjects.find((p) => p.id === proj.id)
        return !old || JSON.stringify(old) !== JSON.stringify(proj)
      })
      save({
        ...curData,
        rooms: curData.rooms.map((room) =>
          room.id === roomId
            ? {
              ...room,
              scene: reconciled,
            }
            : room,
        ),
      })
      if (uid && configured) {
        if (changedProjects.length > 0) {
          import('./lib/firebase/sharedRooms')
            .then(({ saveRoomProject }) =>
              Promise.all(
                changedProjects.map((proj) => saveRoomProject(roomId, proj)),
              ),
            )
            .catch(() => {})
        }
        const existingTimer = sharedSceneTimers.current.get(roomId)
        if (existingTimer) clearTimeout(existingTimer)
        const flushScene = () => {
          import('./lib/firebase/sharedRooms')
            .then(({ updateSharedRoomScene }) =>
              updateSharedRoomScene(roomId, reconciled),
            )
            .catch(() => {})
        }
        pendingSceneFlushes.current.set(roomId, flushScene)
        sharedSceneTimers.current.set(
          roomId,
          setTimeout(() => {
            sharedSceneTimers.current.delete(roomId)
            pendingSceneFlushes.current.delete(roomId)
            flushScene()
          }, 1500),
        )
      }
    },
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
