import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  Mail,
  Send,
  UserCheck,
  UserPlus,
  Users,
  AlertCircle,
} from 'lucide-react'
import Modal from './Modal'
import { useLocale } from './locale'
import { getRoomPeopleLimit, useLocalWorkspace } from './localWorkspace'
import { useAuth } from './authContext'
import { useEmailProfiles } from './useEmailNicknames'
import { checkActionRateLimit, sanitizeEmailInput } from './lib/security'
import type { RoomInvite } from './lib/firebase/roomInvites'

type Room = ReturnType<typeof useLocalWorkspace>['data']['rooms'][number]

export default function RoomInviteModal({
  room,
  onClose,
}: {
  room: Room
  onClose: () => void
}) {
  const { locale } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const { data } = useLocalWorkspace()
  const { user, configured } = useAuth()
  const [emailInput, setEmailInput] = useState('')
  const [sending, setSending] = useState(false)
  const [invitingEmail, setInvitingEmail] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)
  const [outgoing, setOutgoing] = useState<RoomInvite[]>([])

  const cap = getRoomPeopleLimit(room.tier)
  const totalPeople = room.memberIds.length + 1
  const isFull = totalPeople >= cap
  const { getProfile } = useEmailProfiles(
    data.friends.flatMap((f) => (f.email ? [f.email] : [])),
  )

  useEffect(() => {
    if (!user?.uid || !configured) return
    let active = true
    let unsub: (() => void) | null = null
    import('./lib/firebase/roomInvites')
      .then(({ subscribeOutgoingRoomInvites }) => {
        if (!active) return
        unsub = subscribeOutgoingRoomInvites(user.uid, (list) => {
          if (active) setOutgoing(list.filter((inv) => inv.roomId === room.id))
        })
      })
      .catch(() => {})
    return () => {
      active = false
      unsub?.()
    }
  }, [user?.uid, configured, room.id])

  const inviteByEmail = async (rawEmail: string, fromFriendList = false) => {
    const clean = sanitizeEmailInput(rawEmail)
    setFeedback(null)
    const gate = checkActionRateLimit('room:invite', 10, 60_000)
    if (!gate.allowed) {
      setFeedback({
        type: 'error',
        text: l(
          `ส่งคำเชิญถี่เกินไป กรุณารอ ${gate.retryAfterSec} วินาที`,
          `Too many invites. Please wait ${gate.retryAfterSec}s.`,
        ),
      })
      return
    }
    if (!clean || !clean.includes('@')) {
      setFeedback({
        type: 'error',
        text: l('กรุณากรอกอีเมลให้ถูกต้อง', 'Please enter a valid email'),
      })
      return
    }
    if (!user?.uid || !configured) {
      setFeedback({
        type: 'error',
        text: l('กรุณาเข้าสู่ระบบก่อนเชิญสมาชิก', 'Please sign in to invite members'),
      })
      return
    }
    if (user.email && clean === user.email.trim().toLowerCase()) {
      setFeedback({
        type: 'error',
        text: l('ไม่สามารถเชิญตัวเองได้', 'You cannot invite yourself'),
      })
      return
    }
    if (isFull) {
      setFeedback({
        type: 'error',
        text: l(
          `ห้องเต็มแล้ว (${cap} คน)`,
          `Office capacity reached (${cap} people)`,
        ),
      })
      return
    }

    if (fromFriendList) setInvitingEmail(clean)
    else setSending(true)

    try {
      const [
        { lookupUserByEmail },
        { sendRoomInvite },
        { publishSharedRoom },
      ] = await Promise.all([
        import('./lib/firebase/userDirectory'),
        import('./lib/firebase/roomInvites'),
        import('./lib/firebase/sharedRooms'),
      ])
      const found = await lookupUserByEmail(clean)
      if (!found) {
        setFeedback({
          type: 'error',
          text: l('ไม่พบอีเมลนี้ในระบบ', 'Email not found'),
        })
        return
      }
      if (room.memberIds.includes(found.uid)) {
        setFeedback({
          type: 'error',
          text: l('ผู้ใช้นี้อยู่ในห้องแล้ว', 'User is already in this Office'),
        })
        return
      }
      const extraMembers = data.friends
        .filter((f) => room.memberIds.includes(f.id))
        .map((f) => ({
          uid: f.id,
          email: f.email || '',
          nickname: f.nickname,
        }))
      await publishSharedRoom({
        id: room.id,
        name: room.name,
        description: room.description,
        tier: room.tier === 'premium' ? 'premium' : 'office',
        ownerUid: user.uid,
        ownerEmail: user.email || '',
        ownerNickname: data.nickname || user.displayName || user.email || 'Host',
        extraMembers,
        scene: room.scene,
      })
      await sendRoomInvite({
        roomId: room.id,
        roomName: room.name,
        roomDescription: room.description,
        roomTier: room.tier === 'premium' ? 'premium' : 'office',
        fromUid: user.uid,
        fromEmail: user.email || '',
        fromNickname: data.nickname || user.displayName || user.email || 'Host',
        toUid: found.uid,
        toEmail: found.email,
        toNickname: found.nickname || found.email,
      })
      if (!fromFriendList) setEmailInput('')
      setFeedback({
        type: 'success',
        text: l('เชิญสำเร็จ', 'Invitation sent!'),
      })
    } catch {
      setFeedback({
        type: 'error',
        text: l('ส่งคำเชิญไม่สำเร็จ กรุณาลองใหม่', 'Could not send invite. Please retry.'),
      })
    } finally {
      setSending(false)
      setInvitingEmail(null)
    }
  }

  return (
    <Modal title={l('เชิญคนเข้า Office', 'Invite to Office')} onClose={onClose}>
      <div className="invite-modal-body">
        <div className="invite-capacity-bar">
          <span>
            <Users size={15} aria-hidden="true" />
            {room.tier === 'premium' ? 'Premium Office' : 'Office'}
          </span>
          <strong>
            {totalPeople} / {cap} {l('คน', 'people')}
          </strong>
        </div>

        {/* Invite by Email */}
        <form
          className="invite-email-form"
          onSubmit={(e) => {
            e.preventDefault()
            void inviteByEmail(emailInput, false)
          }}
        >
          <div className="invite-email-input-wrap">
            <Mail size={16} aria-hidden="true" />
            <input
              type="email"
              value={emailInput}
              onChange={(e) => {
                setEmailInput(e.target.value)
                if (feedback) setFeedback(null)
              }}
              placeholder={l('กรอก Email เพื่อเชิญ...', 'Enter email to invite...')}
              aria-label="Email"
              disabled={sending || isFull}
            />
          </div>
          <button
            type="submit"
            className="invite-send-btn"
            disabled={sending || isFull || !emailInput.trim()}
          >
            <Send size={15} aria-hidden="true" />
            {sending ? l('กำลังเชิญ...', 'Sending...') : l('เชิญ', 'Invite')}
          </button>
        </form>

        {feedback && (
          <div
            className={`invite-feedback ${feedback.type === 'success' ? 'is-success' : 'is-error'}`}
            role={feedback.type === 'error' ? 'alert' : 'status'}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 size={16} aria-hidden="true" />
            ) : (
              <AlertCircle size={16} aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Friends List (Name + Email + Invite button) */}
        <div className="invite-friends-section">
          <div className="invite-friends-header">
            <span>{l('รายชื่อเพื่อน', 'Friends')}</span>
            <small>{data.friends.length}</small>
          </div>

          {data.friends.length ? (
            <div className="invite-friends-list">
              {data.friends.map((friend) => {
                const profile = getProfile(
                  friend.email,
                  friend.nickname,
                  friend.id,
                )
                const friendEmail = (friend.email || '').trim().toLowerCase()
                const alreadyInRoom = room.memberIds.includes(friend.id)
                const pendingInvite =
                  !!friendEmail &&
                  outgoing.some(
                    (inv) =>
                      inv.status === 'pending' &&
                      inv.toEmail.trim().toLowerCase() === friendEmail,
                  )
                const isBusy = invitingEmail === friendEmail

                return (
                  <div className="invite-friend-row" key={friend.id}>
                    <div className="invite-friend-info">
                      <strong>{profile.nickname}</strong>
                      <small>{friend.email || '—'}</small>
                    </div>
                    {alreadyInRoom ? (
                      <span className="invite-state-pill is-member">
                        <UserCheck size={13} aria-hidden="true" />
                        {l('อยู่ในห้องแล้ว', 'Joined')}
                      </span>
                    ) : pendingInvite ? (
                      <span className="invite-state-pill is-pending">
                        <Clock size={13} aria-hidden="true" />
                        {l('เชิญแล้ว', 'Invited')}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="invite-friend-btn"
                        disabled={!friendEmail || isBusy || isFull}
                        onClick={() => void inviteByEmail(friendEmail, true)}
                      >
                        <UserPlus size={14} aria-hidden="true" />
                        {isBusy ? '...' : l('เชิญ', 'Invite')}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="invite-friends-empty">
              {l('ยังไม่มีรายชื่อเพื่อน', 'No friends yet')}
            </p>
          )}
        </div>
      </div>
    </Modal>
  )
}
