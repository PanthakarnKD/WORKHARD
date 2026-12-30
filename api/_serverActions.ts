import { randomUUID } from 'node:crypto'
import { getGoogleAccessToken } from './_firebaseAdmin.js'

type FsVal =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { arrayValue: { values?: FsVal[] } }
  | { mapValue: { fields?: Record<string, FsVal> } }

type FsDoc = {
  name?: string
  fields?: Record<string, FsVal>
}

function readStr(fields: Record<string, FsVal> | undefined, key: string): string {
  const v = fields?.[key]
  return v && 'stringValue' in v ? v.stringValue : ''
}

function readBool(fields: Record<string, FsVal> | undefined, key: string): boolean {
  const v = fields?.[key]
  return Boolean(v && 'booleanValue' in v && v.booleanValue === true)
}

function readNum(fields: Record<string, FsVal> | undefined, key: string): number {
  const v = fields?.[key]
  if (!v) return 0
  if ('integerValue' in v) {
    const n = Number(v.integerValue)
    return Number.isFinite(n) ? Math.floor(n) : 0
  }
  if ('doubleValue' in v) {
    return Number.isFinite(v.doubleValue) ? Math.floor(v.doubleValue) : 0
  }
  return 0
}

function bangkokDateKey(offsetDays = 0): string {
  const shifted = new Date(Date.now() + 7 * 3600 * 1000 + offsetDays * 86_400_000)
  const y = shifted.getUTCFullYear()
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0')
  const d = String(shifted.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

async function getDbContext() {
  const { token, projectId } = await getGoogleAccessToken()
  return {
    token,
    projectId,
    dbBase: `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`,
    docRoot: `projects/${projectId}/databases/(default)/documents`,
    authHeaders: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  }
}

/**
 * Checks whether a user is marked `blocked: true` in `workhard_users/{uid}` and returns their current Gold.
 */
export async function getUserAccountStateOnServer(uid: string): Promise<{
  blocked: boolean
  goldCoins: number
  exists: boolean
}> {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid)) {
    return { blocked: true, goldCoins: 0, exists: false }
  }
  try {
    const { token, dbBase } = await getDbContext()
    const resp = await fetch(`${dbBase}/workhard_users/${encodeURIComponent(uid)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (resp.status === 404) {
      return { blocked: false, goldCoins: 0, exists: false }
    }
    if (!resp.ok) {
      return { blocked: false, goldCoins: 0, exists: false }
    }
    const doc = (await resp.json()) as FsDoc
    return {
      blocked: readBool(doc.fields, 'blocked'),
      goldCoins: Math.max(0, readNum(doc.fields, 'goldCoins')),
      exists: true,
    }
  } catch {
    return { blocked: false, goldCoins: 0, exists: false }
  }
}

/**
 * Server-authoritative daily login Gold claim using Asia/Bangkok (UTC+7) calendar days.
 * Eliminates the 20h rolling-lock conflict while guaranteeing at most 1 claim per Bangkok day.
 */
export async function claimDailyLoginOnServer(input: {
  uid: string
  email: string
}): Promise<
  | {
      ok: true
      claimed: boolean
      bonus: number
      streak: number
      goldCoins: number
      claimDate: string
    }
  | { ok: false; code: 'USER_BLOCKED' }
> {
  const { token, dbBase, docRoot, authHeaders } = await getDbContext()
  const userPath = `workhard_users/${encodeURIComponent(input.uid)}`
  const wsPath = `workhard_workspaces/${encodeURIComponent(input.uid)}`
  const today = bangkokDateKey(0)
  const yesterday = bangkokDateKey(-1)
  const normEmail = input.email.trim().toLowerCase()

  const MAX_ATTEMPTS = 4
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const beginResp = await fetch(`${dbBase}:beginTransaction`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ options: { readWrite: {} } }),
    })
    if (!beginResp.ok) throw new Error(`beginTransaction failed (${beginResp.status})`)
    const { transaction } = (await beginResp.json()) as { transaction: string }

    const getDocInTx = async (relPath: string): Promise<FsDoc | null> => {
      const resp = await fetch(
        `${dbBase}/${relPath}?transaction=${encodeURIComponent(transaction)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      )
      if (resp.status === 404) return null
      if (!resp.ok) throw new Error(`getDoc failed (${resp.status})`)
      return (await resp.json()) as FsDoc
    }

    const rollback = async () => {
      await fetch(`${dbBase}:rollback`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ transaction }),
      }).catch(() => {})
    }

    try {
      const [userDoc, wsDoc] = await Promise.all([
        getDocInTx(userPath),
        getDocInTx(wsPath),
      ])

      if (readBool(userDoc?.fields, 'blocked')) {
        await rollback()
        return { ok: false, code: 'USER_BLOCKED' }
      }

      const prevDate = readStr(userDoc?.fields, 'lastDailyClaimDate')
      const prevStreak = Math.max(0, readNum(userDoc?.fields, 'loginStreak'))
      const currentGold = Math.max(0, readNum(userDoc?.fields, 'goldCoins'))

      if (prevDate === today) {
        await rollback()
        return {
          ok: true,
          claimed: false,
          bonus: 0,
          streak: Math.max(1, prevStreak),
          goldCoins: currentGold,
          claimDate: today,
        }
      }

      const nextStreak = prevDate === yesterday ? prevStreak + 1 : 1
      const bonus = nextStreak % 7 === 0 ? 30 : 5
      const nextGold = Math.min(1_000_000, currentGold + bonus)

      const userFields: Record<string, FsVal> = {
        uid: { stringValue: input.uid },
        email: { stringValue: normEmail },
        goldCoins: { integerValue: String(nextGold) },
        loginStreak: { integerValue: String(nextStreak) },
        lastDailyClaimDate: { stringValue: today },
      }
      if (!userDoc) {
        userFields.nickname = { stringValue: normEmail.split('@')[0] || 'User' }
        userFields.plan = { stringValue: 'member' }
        userFields.blocked = { booleanValue: false }
        userFields.goldExpiresAt = { nullValue: null }
        userFields.lastSeen = { integerValue: String(Date.now()) }
      }

      const writes: unknown[] = [
        {
          update: {
            name: `${docRoot}/workhard_users/${input.uid}`,
            fields: userFields,
          },
          ...(userDoc
            ? {
                updateMask: {
                  fieldPaths: [
                    'goldCoins',
                    'loginStreak',
                    'lastDailyClaimDate',
                  ],
                },
              }
            : {}),
          updateTransforms: [
            { fieldPath: 'lastDailyClaimAt', setToServerValue: 'REQUEST_TIME' },
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ]

      if (wsDoc) {
        writes.push({
          update: {
            name: `${docRoot}/workhard_workspaces/${input.uid}`,
            fields: {
              goldCoins: { integerValue: String(nextGold) },
              loginStreak: { integerValue: String(nextStreak) },
              lastDailyClaimDate: { stringValue: today },
            },
          },
          updateMask: {
            fieldPaths: ['goldCoins', 'loginStreak', 'lastDailyClaimDate'],
          },
          updateTransforms: [
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        })
      }

      const commitResp = await fetch(`${dbBase}:commit`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ transaction, writes }),
      })

      if (commitResp.ok) {
        return {
          ok: true,
          claimed: true,
          bonus,
          streak: nextStreak,
          goldCoins: nextGold,
          claimDate: today,
        }
      }

      const errText = await commitResp.text().catch(() => '')
      if (errText.includes('ABORTED') && attempt < MAX_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, 80 * attempt))
        continue
      }
      throw new Error(`Daily claim commit failed (${commitResp.status})`)
    } catch (err) {
      await rollback()
      throw err
    }
  }

  throw new Error('Daily claim retries exhausted')
}

/**
 * Verifies a pending room invite document belongs to `callerUid`, prevents duplicate email sends,
 * and returns authoritative Firestore-sourced invite metadata so `/api/send-invite-email`
 * can NEVER be abused as an arbitrary phishing relay.
 */
export async function verifyAndClaimInviteEmailOnServer(input: {
  callerUid: string
  inviteId: string
}): Promise<
  | {
      ok: true
      toEmail: string
      roomId: string
      roomName: string
      fromName: string
    }
  | { ok: false; code: 'NOT_FOUND' | 'FORBIDDEN' | 'ALREADY_SENT' | 'NOT_PENDING' }
> {
  const cleanId = input.inviteId.trim()
  if (!cleanId || cleanId.length > 220 || cleanId.includes('/')) {
    return { ok: false, code: 'NOT_FOUND' }
  }
  const { token, dbBase, docRoot, authHeaders } = await getDbContext()
  const invPath = `workhard_room_invites/${encodeURIComponent(cleanId)}`

  const beginResp = await fetch(`${dbBase}:beginTransaction`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ options: { readWrite: {} } }),
  })
  if (!beginResp.ok) throw new Error(`beginTransaction failed (${beginResp.status})`)
  const { transaction } = (await beginResp.json()) as { transaction: string }

  const rollback = async () => {
    await fetch(`${dbBase}:rollback`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ transaction }),
    }).catch(() => {})
  }

  try {
    const resp = await fetch(
      `${dbBase}/${invPath}?transaction=${encodeURIComponent(transaction)}`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
    if (resp.status === 404) {
      await rollback()
      return { ok: false, code: 'NOT_FOUND' }
    }
    if (!resp.ok) throw new Error(`invite read failed (${resp.status})`)

    const doc = (await resp.json()) as FsDoc
    const fromUid = readStr(doc.fields, 'fromUid')
    const status = readStr(doc.fields, 'status')
    const toEmail = readStr(doc.fields, 'toEmail').trim().toLowerCase()
    const roomId = readStr(doc.fields, 'roomId')
    const roomName = readStr(doc.fields, 'roomName').trim().slice(0, 80)
    const fromName =
      readStr(doc.fields, 'fromNickname').trim().slice(0, 50) ||
      readStr(doc.fields, 'fromEmail').trim().slice(0, 50) ||
      'WORKHARD Member'
    const emailSentAt = readNum(doc.fields, 'emailSentAtMs')

    if (fromUid !== input.callerUid) {
      await rollback()
      return { ok: false, code: 'FORBIDDEN' }
    }
    if (status !== 'pending') {
      await rollback()
      return { ok: false, code: 'NOT_PENDING' }
    }
    // Allow resend at most once per 10 minutes for the exact same invite
    if (emailSentAt > 0 && Date.now() - emailSentAt < 10 * 60 * 1000) {
      await rollback()
      return { ok: false, code: 'ALREADY_SENT' }
    }
    if (!toEmail || !roomId || !roomName) {
      await rollback()
      return { ok: false, code: 'NOT_FOUND' }
    }

    const commitResp = await fetch(`${dbBase}:commit`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        transaction,
        writes: [
          {
            update: {
              name: `${docRoot}/workhard_room_invites/${cleanId}`,
              fields: {
                emailSentAtMs: { integerValue: String(Date.now()) },
              },
            },
            updateMask: { fieldPaths: ['emailSentAtMs'] },
          },
        ],
      }),
    })
    if (!commitResp.ok) {
      throw new Error(`invite claim commit failed (${commitResp.status})`)
    }

    return { ok: true, toEmail, roomId, roomName, fromName }
  } catch (err) {
    await rollback()
    throw err
  }
}

/**
 * Sets `blocked` in Firestore AND disables/enables the Firebase Auth user via Identity Toolkit Admin API.
 */
export async function setUserBlockedOnServer(input: {
  adminUid: string
  adminEmail: string
  targetUid: string
  blocked: boolean
}): Promise<{ ok: true; authUpdated: boolean }> {
  const { token, projectId, dbBase, authHeaders } = await getDbContext()

  // 1. Update Firestore user record (verified with updatedAt)
  const patchResp = await fetch(
    `${dbBase}/workhard_users/${encodeURIComponent(input.targetUid)}?updateMask.fieldPaths=blocked&updateMask.fieldPaths=updatedAt`,
    {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({
        fields: {
          blocked: { booleanValue: input.blocked },
          updatedAt: { timestampValue: new Date().toISOString() },
        },
      }),
    },
  )
  if (!patchResp.ok) {
    throw new Error(`Failed to update blocked status (${patchResp.status})`)
  }

  // 2. Disable / enable in Firebase Auth so existing refresh tokens are revoked immediately
  let authUpdated: boolean
  try {
    const authResp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/accounts:update`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          localId: input.targetUid,
          disableUser: input.blocked,
        }),
      },
    )
    authUpdated = authResp.ok
  } catch {
    authUpdated = false
  }

  // 3. Record audit log
  await fetch(`${dbBase}/workhard_audit_logs?documentId=${encodeURIComponent(randomUUID())}`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      fields: {
        actorUid: { stringValue: input.adminUid },
        actorEmail: { stringValue: input.adminEmail },
        actorNickname: { stringValue: 'Admin' },
        action: { stringValue: 'user_blocked' },
        detail: {
          stringValue: `${input.blocked ? 'Blocked' : 'Unblocked'} UID ${input.targetUid} (authDisabled=${String(authUpdated)})`,
        },
        createdAtMs: { integerValue: String(Date.now()) },
      },
    }),
  }).catch(() => {})

  return { ok: true, authUpdated }
}

async function runStructuredQuery(
  dbBase: string,
  token: string,
  structuredQuery: Record<string, unknown>,
  parentRelPath = '',
): Promise<FsDoc[]> {
  const url = parentRelPath
    ? `${dbBase}/${parentRelPath}:runQuery`
    : `${dbBase}:runQuery`
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ structuredQuery }),
  })
  if (!resp.ok) return []
  const rows = (await resp.json()) as Array<{ document?: FsDoc }>
  return rows.map((r) => r.document).filter((d): d is FsDoc => Boolean(d?.name))
}

async function listSubcollectionDocs(
  dbBase: string,
  token: string,
  relCollectionPath: string,
): Promise<FsDoc[]> {
  const out: FsDoc[] = []
  let pageToken = ''
  for (let i = 0; i < 10; i++) {
    const qs = pageToken
      ? `?pageSize=100&pageToken=${encodeURIComponent(pageToken)}`
      : '?pageSize=100'
    const resp = await fetch(`${dbBase}/${relCollectionPath}${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!resp.ok) break
    const data = (await resp.json()) as {
      documents?: FsDoc[]
      nextPageToken?: string
    }
    if (data.documents) out.push(...data.documents)
    if (!data.nextPageToken) break
    pageToken = data.nextPageToken
  }
  return out
}

async function deleteDocByFullName(token: string, fullName: string): Promise<void> {
  await fetch(`https://firestore.googleapis.com/v1/${fullName}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {})
}

async function purgeRoomWithSubcollections(
  dbBase: string,
  token: string,
  roomId: string,
  roomFullName: string,
): Promise<number> {
  let deleted = 0
  // 1. Delete all projects subcollection docs
  const projectDocs = await listSubcollectionDocs(
    dbBase,
    token,
    `workhard_rooms/${encodeURIComponent(roomId)}/projects`,
  )
  for (const p of projectDocs) {
    if (p.name) {
      await deleteDocByFullName(token, p.name)
      deleted++
    }
  }
  // 2. Delete all room invites referencing this room
  const inviteDocs = await runStructuredQuery(dbBase, token, {
    from: [{ collectionId: 'workhard_room_invites' }],
    where: {
      fieldFilter: {
        field: { fieldPath: 'roomId' },
        op: 'EQUAL',
        value: { stringValue: roomId },
      },
    },
    limit: 200,
  })
  for (const inv of inviteDocs) {
    if (inv.name) {
      await deleteDocByFullName(token, inv.name)
      deleted++
    }
  }
  // 3. Delete room doc itself
  await deleteDocByFullName(token, roomFullName)
  deleted++
  return deleted
}

/**
 * Full PDPA/GDPR cascade deletion for either self-service user deletion or Admin user deletion.
 * Deletes Firebase Auth account + workhard_users + workhard_workspaces + verified workhard_user_emails
 * + owned rooms (with projects & invites) + removes user from other rooms + friend requests
 * + room invites + personal task tracking (tasks + activity).
 */
export async function deleteAccountCascadeOnServer(input: {
  actorUid: string
  actorEmail: string
  targetUid: string
  targetEmail?: string
  isAdminAction: boolean
}): Promise<{ ok: true; deletedDocs: number; authDeleted: boolean }> {
  const { token, projectId, dbBase, docRoot, authHeaders } = await getDbContext()
  const uid = input.targetUid
  let deletedDocs = 0

  // Resolve target email safely from workhard_users if not provided
  let resolvedEmail = (input.targetEmail || '').trim().toLowerCase()
  const userResp = await fetch(`${dbBase}/workhard_users/${encodeURIComponent(uid)}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (userResp.ok) {
    const userDoc = (await userResp.json()) as FsDoc
    if (!resolvedEmail) {
      resolvedEmail = readStr(userDoc.fields, 'email').trim().toLowerCase()
    }
  }

  // 1. Delete owned rooms (+ projects + invites) and remove membership from other rooms
  const memberRooms = await runStructuredQuery(dbBase, token, {
    from: [{ collectionId: 'workhard_rooms' }],
    where: {
      fieldFilter: {
        field: { fieldPath: 'memberUids' },
        op: 'ARRAY_CONTAINS',
        value: { stringValue: uid },
      },
    },
    limit: 100,
  })
  for (const roomDoc of memberRooms) {
    if (!roomDoc.name) continue
    const roomId = roomDoc.name.split('/').pop() || ''
    const ownerUid = readStr(roomDoc.fields, 'ownerUid')
    if (ownerUid === uid) {
      deletedDocs += await purgeRoomWithSubcollections(dbBase, token, roomId, roomDoc.name)
    } else {
      // Remove deleted user from non-owned room cleanly
      const rawUids = roomDoc.fields?.memberUids
      const currentUids =
        rawUids && 'arrayValue' in rawUids && Array.isArray(rawUids.arrayValue.values)
          ? rawUids.arrayValue.values
              .map((v) => ('stringValue' in v ? v.stringValue : ''))
              .filter((id) => id && id !== uid)
          : []
      const rawMembers = roomDoc.fields?.members
      const nextMembers: Record<string, FsVal> = {}
      if (rawMembers && 'mapValue' in rawMembers && rawMembers.mapValue.fields) {
        for (const [k, v] of Object.entries(rawMembers.mapValue.fields)) {
          if (k !== uid) nextMembers[k] = v
        }
      }
      const rawRoles = roomDoc.fields?.memberRoles
      const nextRoles: Record<string, FsVal> = {}
      if (rawRoles && 'mapValue' in rawRoles && rawRoles.mapValue.fields) {
        for (const [k, v] of Object.entries(rawRoles.mapValue.fields)) {
          if (k !== uid) nextRoles[k] = v
        }
      }
      await fetch(
        `https://firestore.googleapis.com/v1/${roomDoc.name}?updateMask.fieldPaths=memberUids&updateMask.fieldPaths=members&updateMask.fieldPaths=memberRoles`,
        {
          method: 'PATCH',
          headers: authHeaders,
          body: JSON.stringify({
            fields: {
              memberUids: {
                arrayValue: { values: currentUids.map((id) => ({ stringValue: id })) },
              },
              members: { mapValue: { fields: nextMembers } },
              memberRoles: { mapValue: { fields: nextRoles } },
            },
          }),
        },
      ).catch(() => {})
    }
  }

  // 2. Delete friend requests (sent & received)
  for (const field of ['fromUid', 'toUid'] as const) {
    const frDocs = await runStructuredQuery(dbBase, token, {
      from: [{ collectionId: 'workhard_friend_requests' }],
      where: {
        fieldFilter: {
          field: { fieldPath: field },
          op: 'EQUAL',
          value: { stringValue: uid },
        },
      },
      limit: 200,
    })
    for (const d of frDocs) {
      if (d.name) {
        await deleteDocByFullName(token, d.name)
        deletedDocs++
      }
    }
  }

  // 3. Delete room invites (fromUid, toUid, toEmail)
  for (const [field, val] of [
    ['fromUid', uid],
    ['toUid', uid],
    ...(resolvedEmail ? [['toEmail', resolvedEmail]] : []),
  ]) {
    const invDocs = await runStructuredQuery(dbBase, token, {
      from: [{ collectionId: 'workhard_room_invites' }],
      where: {
        fieldFilter: {
          field: { fieldPath: field },
          op: 'EQUAL',
          value: { stringValue: val },
        },
      },
      limit: 200,
    })
    for (const d of invDocs) {
      if (d.name) {
        await deleteDocByFullName(token, d.name)
        deletedDocs++
      }
    }
  }

  // 4. Delete personal task tracking (tasks + activity + root doc)
  const taskDocs = await listSubcollectionDocs(
    dbBase,
    token,
    `workhard_task_tracking/${encodeURIComponent(uid)}/tasks`,
  )
  for (const t of taskDocs) {
    if (!t.name) continue
    const tid = t.name.split('/').pop() || ''
    const actDocs = await listSubcollectionDocs(
      dbBase,
      token,
      `workhard_task_tracking/${encodeURIComponent(uid)}/tasks/${encodeURIComponent(tid)}/activity`,
    )
    for (const a of actDocs) {
      if (a.name) {
        await deleteDocByFullName(token, a.name)
        deletedDocs++
      }
    }
    await deleteDocByFullName(token, t.name)
    deletedDocs++
  }
  await deleteDocByFullName(token, `${docRoot}/workhard_task_tracking/${uid}`)

  // 5. Delete public email directory ONLY if it belongs to targetUid (prevents cross-user deletion!)
  if (resolvedEmail && !resolvedEmail.includes('/')) {
    const dirResp = await fetch(
      `${dbBase}/workhard_user_emails/${encodeURIComponent(resolvedEmail)}`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
    if (dirResp.ok) {
      const dirDoc = (await dirResp.json()) as FsDoc
      if (readStr(dirDoc.fields, 'uid') === uid) {
        await deleteDocByFullName(
          token,
          `${docRoot}/workhard_user_emails/${encodeURIComponent(resolvedEmail)}`,
        )
        deletedDocs++
      }
    }
  }

  // 6. Delete workspace & user docs
  await deleteDocByFullName(token, `${docRoot}/workhard_workspaces/${uid}`)
  await deleteDocByFullName(token, `${docRoot}/workhard_users/${uid}`)
  deletedDocs += 2

  // 7. Delete Firebase Auth account via Identity Toolkit Admin REST API
  let authDeleted: boolean
  try {
    const delAuth = await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/accounts:delete`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ localId: uid }),
      },
    )
    authDeleted = delAuth.ok
  } catch {
    authDeleted = false
  }

  // 8. Record immutable audit log
  await fetch(`${dbBase}/workhard_audit_logs?documentId=${encodeURIComponent(randomUUID())}`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      fields: {
        actorUid: { stringValue: input.actorUid },
        actorEmail: { stringValue: input.actorEmail },
        actorNickname: { stringValue: input.isAdminAction ? 'Admin' : 'User' },
        action: { stringValue: 'user_deleted' },
        detail: {
          stringValue: `${input.isAdminAction ? 'Admin' : 'Self'} cascade-deleted UID ${uid} (${deletedDocs} docs, authDeleted=${String(authDeleted)})`,
        },
        createdAtMs: { integerValue: String(Date.now()) },
      },
    }),
  }).catch(() => {})

  return { ok: true, deletedDocs, authDeleted }
}

/**
 * Scheduled daily Cloudflare Cron job: hard-purges soft-deleted rooms older than 7 days
 * along with their `projects/*` subcollection and `workhard_room_invites`.
 */
export async function purgeExpiredSoftDeletedRoomsOnServer(): Promise<{
  purgedRooms: number
  deletedDocs: number
}> {
  const { token, dbBase } = await getDbContext()
  const cutoffMs = Date.now() - 7 * 86_400_000

  const expiredRooms = await runStructuredQuery(dbBase, token, {
    from: [{ collectionId: 'workhard_rooms' }],
    where: {
      compositeFilter: {
        op: 'AND',
        filters: [
          {
            fieldFilter: {
              field: { fieldPath: 'deletedAt' },
              op: 'GREATER_THAN',
              value: { integerValue: '0' },
            },
          },
          {
            fieldFilter: {
              field: { fieldPath: 'deletedAt' },
              op: 'LESS_THAN_OR_EQUAL',
              value: { integerValue: String(cutoffMs) },
            },
          },
        ],
      },
    },
    limit: 50,
  })

  let purgedRooms = 0
  let deletedDocs = 0
  for (const roomDoc of expiredRooms) {
    if (!roomDoc.name) continue
    const roomId = roomDoc.name.split('/').pop() || ''
    deletedDocs += await purgeRoomWithSubcollections(dbBase, token, roomId, roomDoc.name)
    purgedRooms++
  }

  return { purgedRooms, deletedDocs }
}
