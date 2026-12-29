import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore'
import { getWorkhardFirestore } from './firestore'
import { assertSafeId } from '../validation'
import {
  roomSceneSchema,
  type RoomProject,
  type RoomScene,
} from '../../roomScene'

export type OfficeRole = 'owner' | 'manager' | 'member'

export type SharedRoomMember = {
  uid: string
  email: string
  nickname: string
}

export type SharedRoomDoc = {
  id: string
  ownerUid: string
  ownerEmail: string
  ownerNickname: string
  name: string
  description: string
  tier: 'office' | 'premium'
  deletedAt: number | null
  memberUids: string[]
  members: Record<string, SharedRoomMember>
  memberRoles: Record<string, OfficeRole>
  scene: RoomScene
}

function parseSharedRoom(
  id: string,
  raw: Record<string, unknown>,
): SharedRoomDoc | null {
  if (typeof raw.ownerUid !== 'string' || typeof raw.name !== 'string') {
    return null
  }
  const sceneParsed = roomSceneSchema.safeParse(raw.scene)
  if (!sceneParsed.success) return null
  const memberUids = Array.isArray(raw.memberUids)
    ? raw.memberUids.filter((v): v is string => typeof v === 'string')
    : [raw.ownerUid]
  const members: Record<string, SharedRoomMember> = {}
  if (raw.members && typeof raw.members === 'object') {
    for (const [k, v] of Object.entries(raw.members as Record<string, unknown>)) {
      if (v && typeof v === 'object') {
        const entry = v as Record<string, unknown>
        members[k] = {
          uid: typeof entry.uid === 'string' ? entry.uid : k,
          email: typeof entry.email === 'string' ? entry.email : '',
          nickname: typeof entry.nickname === 'string' ? entry.nickname : '',
        }
      }
    }
  }
  const memberRoles: Record<string, OfficeRole> = {
    [raw.ownerUid]: 'owner',
  }
  if (raw.memberRoles && typeof raw.memberRoles === 'object') {
    for (const [k, v] of Object.entries(
      raw.memberRoles as Record<string, unknown>,
    )) {
      if (v === 'owner' || v === 'manager' || v === 'member') {
        memberRoles[k] = v
      }
    }
  }
  return {
    id,
    ownerUid: raw.ownerUid,
    ownerEmail: typeof raw.ownerEmail === 'string' ? raw.ownerEmail : '',
    ownerNickname:
      typeof raw.ownerNickname === 'string' ? raw.ownerNickname : '',
    name: raw.name,
    description: typeof raw.description === 'string' ? raw.description : '',
    tier: raw.tier === 'premium' ? 'premium' : 'office',
    deletedAt:
      typeof raw.deletedAt === 'number' && Number.isFinite(raw.deletedAt)
        ? raw.deletedAt
        : null,
    memberUids,
    members,
    memberRoles,
    scene: sceneParsed.data,
  }
}

export async function publishSharedRoom(input: {
  id: string
  name: string
  description: string
  tier: 'office' | 'premium'
  ownerUid: string
  ownerEmail: string
  ownerNickname: string
  extraMembers?: SharedRoomMember[]
  scene: RoomScene
}) {
  const roomId = assertSafeId(input.id)
  const ownerUid = assertSafeId(input.ownerUid)
  const members: Record<string, SharedRoomMember> = {
    [ownerUid]: {
      uid: ownerUid,
      email: input.ownerEmail.trim().toLowerCase(),
      nickname: input.ownerNickname.trim().slice(0, 40) || input.ownerEmail,
    },
  }
  const memberRoles: Record<string, OfficeRole> = {
    [ownerUid]: 'owner',
  }
  const uidSet = new Set<string>([ownerUid])
  for (const m of input.extraMembers ?? []) {
    if (!m.uid) continue
    uidSet.add(m.uid)
    members[m.uid] = {
      uid: m.uid,
      email: m.email.trim().toLowerCase(),
      nickname: m.nickname.trim().slice(0, 40) || m.email,
    }
    if (m.uid !== ownerUid) memberRoles[m.uid] = 'member'
  }
  const db = getWorkhardFirestore()
  const roomRef = doc(db, 'workhard_rooms', roomId)
  // Never overwrite an already-published shared room's memberRoles or teammates' subcollection projects!
  const existingSnap = await getDoc(roomRef)
  if (existingSnap.exists()) {
    return
  }

  // Store lightweight scene without unbounded project history inside main room doc,
  // while migrating projects into the scalable subcollection below.
  const leanScene: RoomScene = {
    ...input.scene,
    projects: [],
  }
  await setDoc(roomRef, {
    id: roomId,
    ownerUid,
    ownerEmail: input.ownerEmail.trim().toLowerCase(),
    ownerNickname: input.ownerNickname.trim().slice(0, 40) || input.ownerEmail,
    name: input.name.trim().slice(0, 100),
    description: input.description.trim().slice(0, 240),
    tier: input.tier === 'premium' ? 'premium' : 'office',
    memberUids: [...uidSet],
    members,
    memberRoles,
    deletedAt: null,
    scene: leanScene,
    updatedAt: serverTimestamp(),
  })
  // Migrate any inline projects into scalable subcollection docs
  if (input.scene.projects.length > 0) {
    await Promise.all(
      input.scene.projects.map((project) => saveRoomProject(roomId, project)),
    )
  }
}

export async function joinSharedRoom(
  roomId: string,
  member: SharedRoomMember,
) {
  const safeRoomId = assertSafeId(roomId)
  const safeUid = assertSafeId(member.uid)
  // Do NOT touch `memberRoles` here (missing role defaults to 'member' in parseSharedRoom)
  // so Firestore rules strictly allow invited users to add ONLY themselves to `memberUids` & `members`.
  await updateDoc(doc(getWorkhardFirestore(), 'workhard_rooms', safeRoomId), {
    memberUids: arrayUnion(safeUid),
    [`members.${safeUid}`]: {
      uid: safeUid,
      email: member.email.trim().toLowerCase(),
      nickname: member.nickname.trim().slice(0, 40) || member.email,
    },
    updatedAt: serverTimestamp(),
  })
}

export async function listRoomProjectsOnce(
  roomId: string,
): Promise<RoomProject[]> {
  const safeRoomId = assertSafeId(roomId)
  const snap = await getDocs(
    collection(getWorkhardFirestore(), 'workhard_rooms', safeRoomId, 'projects'),
  )
  return snap.docs
    .map((d) => {
      const parsed = roomSceneSchema.shape.projects.safeParse([d.data()])
      return parsed.success ? (parsed.data[0] ?? null) : null
    })
    .filter((p): p is RoomProject => p !== null)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export async function updateRoomMemberRole(
  roomId: string,
  memberUid: string,
  role: 'manager' | 'member',
) {
  const safeRoomId = assertSafeId(roomId)
  const safeUid = assertSafeId(memberUid)
  await updateDoc(doc(getWorkhardFirestore(), 'workhard_rooms', safeRoomId), {
    [`memberRoles.${safeUid}`]: role,
    updatedAt: serverTimestamp(),
  })
}

export async function removeRoomMemberRemote(
  roomId: string,
  memberUid: string,
) {
  const safeRoomId = assertSafeId(roomId)
  const safeUid = assertSafeId(memberUid)
  await updateDoc(doc(getWorkhardFirestore(), 'workhard_rooms', safeRoomId), {
    memberUids: arrayRemove(safeUid),
    [`members.${safeUid}`]: deleteField(),
    [`memberRoles.${safeUid}`]: deleteField(),
    updatedAt: serverTimestamp(),
  })
}

export async function updateSharedRoomScene(roomId: string, scene: RoomScene) {
  const safeRoomId = assertSafeId(roomId)
  // Keep main room doc lean (projects live in subcollection workhard_rooms/{roomId}/projects)
  const leanScene: RoomScene = { ...scene, projects: [] }
  await updateDoc(doc(getWorkhardFirestore(), 'workhard_rooms', safeRoomId), {
    scene: leanScene,
    updatedAt: serverTimestamp(),
  })
}

export async function updateSharedRoomInfo(
  roomId: string,
  name: string,
  description: string,
) {
  const safeRoomId = assertSafeId(roomId)
  await updateDoc(doc(getWorkhardFirestore(), 'workhard_rooms', safeRoomId), {
    name: name.trim().slice(0, 100),
    description: description.trim().slice(0, 240),
    updatedAt: serverTimestamp(),
  })
}

export async function saveRoomProject(roomId: string, project: RoomProject) {
  const safeRoomId = assertSafeId(roomId)
  const safeProjectId = assertSafeId(project.id)
  const payload = JSON.parse(JSON.stringify(project)) as Record<string, unknown>
  await setDoc(
    doc(
      getWorkhardFirestore(),
      'workhard_rooms',
      safeRoomId,
      'projects',
      safeProjectId,
    ),
    {
      ...payload,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
}

export async function deleteRoomProject(roomId: string, projectId: string) {
  const safeRoomId = assertSafeId(roomId)
  const safeProjectId = assertSafeId(projectId)
  await deleteDoc(
    doc(
      getWorkhardFirestore(),
      'workhard_rooms',
      safeRoomId,
      'projects',
      safeProjectId,
    ),
  )
}

export function subscribeRoomProjects(
  roomId: string,
  onChange: (projects: RoomProject[]) => void,
): Unsubscribe {
  const safeRoomId = assertSafeId(roomId)
  return onSnapshot(
    collection(getWorkhardFirestore(), 'workhard_rooms', safeRoomId, 'projects'),
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const parsed = roomSceneSchema.shape.projects.safeParse([d.data()])
          return parsed.success ? (parsed.data[0] ?? null) : null
        })
        .filter((p): p is RoomProject => p !== null)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      onChange(list)
    },
    () => {},
  )
}

export function subscribeSharedRoom(
  roomId: string,
  onChange: (room: SharedRoomDoc | null) => void,
): Unsubscribe {
  const safeRoomId = assertSafeId(roomId)
  return onSnapshot(
    doc(getWorkhardFirestore(), 'workhard_rooms', safeRoomId),
    (snap) => {
      if (!snap.exists()) {
        onChange(null)
        return
      }
      onChange(parseSharedRoom(snap.id, snap.data()))
    },
    () => onChange(null),
  )
}

export function subscribeMySharedRooms(
  uid: string,
  onChange: (rooms: SharedRoomDoc[]) => void,
): Unsubscribe {
  const safeUid = assertSafeId(uid)
  const q = query(
    collection(getWorkhardFirestore(), 'workhard_rooms'),
    where('memberUids', 'array-contains', safeUid),
  )
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.flatMap((d) => {
        const parsed = parseSharedRoom(d.id, d.data())
        return parsed ? [parsed] : []
      })
      onChange(list)
    },
    () => {},
  )
}

export async function upgradeSharedRoomTier(roomId: string) {
  const safeRoomId = assertSafeId(roomId)
  await updateDoc(doc(getWorkhardFirestore(), 'workhard_rooms', safeRoomId), {
    tier: 'premium',
    updatedAt: serverTimestamp(),
  })
}

export async function updateSharedRoomDeletedAt(
  roomId: string,
  deletedAt: number | null,
) {
  const safeRoomId = assertSafeId(roomId)
  await updateDoc(doc(getWorkhardFirestore(), 'workhard_rooms', safeRoomId), {
    deletedAt,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteSharedRoomRemote(roomId: string) {
  const safeRoomId = assertSafeId(roomId)
  await deleteDoc(doc(getWorkhardFirestore(), 'workhard_rooms', safeRoomId))
}
