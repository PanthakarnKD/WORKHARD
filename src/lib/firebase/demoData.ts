import {
  collection,
  getDocsFromServer,
  limit,
  orderBy,
  query,
} from 'firebase/firestore'
import { z } from 'zod'
import { getWorkhardFirestore } from './firestore'

const memberSchema = z.object({
  nickname: z.string(),
  plan: z.enum(['member', 'gold']),
  expiresAt: z.string(),
  synthetic: z.literal(true),
})

export async function listDemoMembers() {
  const db = getWorkhardFirestore()
  const sets = await getDocsFromServer(
    query(
      collection(db, 'workhard_demo_sets'),
      orderBy('createdAt', 'desc'),
      limit(1),
    ),
  )
  const latest = sets.docs[0]
  if (!latest) return []
  const members = await getDocsFromServer(
    query(collection(latest.ref, 'members'), limit(100)),
  )
  return members.docs.flatMap((member) => {
    const parsed = memberSchema.safeParse(member.data())
    return parsed.success ? [{ id: member.id, ...parsed.data }] : []
  })
}
