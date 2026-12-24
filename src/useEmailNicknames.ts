import { useQueries } from '@tanstack/react-query'
import { useAuth } from './authContext'
import { useLocalWorkspace } from './localWorkspace'
import {
  defaultOutfit,
  type CharacterGender,
  type Outfit,
  type WorkStatus,
} from './characterStyle'
import { localDate } from './roomProcessDates'
import { isUserOnline } from './lib/firebase/admin'

function norm(email: string) {
  return email.trim().toLowerCase()
}

function leaveReasonToStatus(reason: string | undefined): WorkStatus | null {
  if (!reason) return null
  const r = reason.trim().toLowerCase()
  if (r.includes('พักร้อน') || r.includes('vacation')) return 'vacation'
  if (r.includes('ป่วย') || r.includes('sick')) return 'sickLeave'
  if (r.includes('ลากิจ') || r.includes('personal')) return 'personalLeave'
  return null
}

export type ResolvedProfile = {
  nickname: string
  position: string
  todayStatus: WorkStatus | null
  gender: CharacterGender
  outfit: Outfit
  plan: 'member' | 'gold'
  leaveDays: Record<string, string>
  online: boolean
}

/**
 * Fetches live user directory profiles (nickname, today's status, gender, outfit, plan)
 * keyed by email from Firestore (`workhard_user_emails/{email}`).
 */
export function useEmailProfiles(emails: string[]) {
  const { user, configured } = useAuth()
  const { data } = useLocalWorkspace()
  const today = localDate()
  const myEmail = user?.email ? norm(user.email) : ''
  const friendEmails = data.friends.flatMap((f) => (f.email ? [f.email] : []))
  const unique = [
    ...new Set(
      [...emails, ...friendEmails]
        .map(norm)
        .filter(
          (e) => e && e !== myEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e),
        ),
    ),
  ]
  const results = useQueries({
    queries: unique.map((email) => ({
      queryKey: ['user-email-profile', email],
      enabled: Boolean(user) && configured,
      staleTime: 10 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: false,
      queryFn: async () => {
        const { lookupUserByEmail } =
          await import('./lib/firebase/userDirectory')
        return lookupUserByEmail(email)
      },
    })),
  })
  const map = new Map<string, ResolvedProfile>()
  const myLiveName =
    data.nickname || user?.displayName || myEmail.split('@')[0] || ''
  if (myEmail && myLiveName) {
    const myLeaveStatus = leaveReasonToStatus(data.leaveDays[today])
    map.set(myEmail, {
      nickname: myLiveName,
      position: data.position,
      todayStatus:
        myLeaveStatus ??
        (data.status?.date === today ? data.status.value : null),
      gender: data.gender,
      outfit: data.outfit,
      plan: data.plan,
      leaveDays: data.leaveDays,
      online: true,
    })
  }
  unique.forEach((email, index) => {
    const profile = results[index]?.data
    if (profile) {
      const remoteLeave = profile.leaveDays ?? {}
      const leaveStatus = leaveReasonToStatus(remoteLeave[today])
      map.set(email, {
        nickname: profile.nickname,
        position: profile.position ?? '',
        todayStatus:
          leaveStatus ??
          (profile.status?.date === today ? profile.status.value : null),
        gender: profile.gender ?? 'male',
        outfit: profile.outfit ?? defaultOutfit,
        plan: profile.plan ?? 'member',
        leaveDays: remoteLeave,
        online: isUserOnline(profile.lastSeen ?? 0),
      })
    }
  })

  const getProfile = (
    email: string | undefined,
    fallbackName: string,
    assigneeId?: string,
  ): ResolvedProfile => {
    const normalized = email ? norm(email) : ''
    if (normalized) {
      const live = map.get(normalized)
      if (live) return live
    }
    if (assigneeId === 'owner') {
      const myLeaveStatus = leaveReasonToStatus(data.leaveDays[today])
      return {
        nickname: myLiveName || fallbackName,
        position: data.position,
        todayStatus:
          myLeaveStatus ??
          (data.status?.date === today ? data.status.value : null),
        gender: data.gender,
        outfit: data.outfit,
        plan: data.plan,
        leaveDays: data.leaveDays,
        online: true,
      }
    }
    if (assigneeId) {
      const friend = data.friends.find((f) => f.id === assigneeId)
      if (friend) {
        if (friend.email) {
          const live = map.get(norm(friend.email))
          if (live) return live
        }
        return {
          nickname: friend.nickname || fallbackName,
          position: '',
          todayStatus:
            friend.status?.date === today ? friend.status.value : null,
          gender: 'male',
          outfit: defaultOutfit,
          plan: friend.plan,
          leaveDays: {},
          online: false,
        }
      }
    }
    return {
      nickname: fallbackName,
      position: '',
      todayStatus: null,
      gender: 'male',
      outfit: defaultOutfit,
      plan: 'member',
      leaveDays: {},
      online: false,
    }
  }

  return {
    getProfile,
    resolveNickname: (
      email: string | undefined,
      fallbackName: string,
      assigneeId?: string,
    ) => getProfile(email, fallbackName, assigneeId).nickname,
  }
}

export function useEmailNicknames(emails: string[]) {
  return useEmailProfiles(emails).resolveNickname
}
