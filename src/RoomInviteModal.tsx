import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  Send,
  UserCheck,
  UserPlus,
  Users,
  AlertCircle,
} from 'lucide-react'
import Modal from './Modal'
import { useLocale } from './locale'
import {
  getRoomPeopleLimit,
  isRoomPremiumExpired,
  useLocalWorkspace,
  type DemoPlan,
} from './localWorkspace'
import { useAuth } from './authContext'
import { useEmailProfiles } from './useEmailNicknames'
import { checkActionRateLimit, sanitizeEmailInput } from './lib/security'
import { getAppOrigin } from './lib/appUrl'
import type { RoomInvite } from './lib/firebase/roomInvites'

type Room = ReturnType<typeof useLocalWorkspace>['data']['rooms'][number]

export default function RoomInviteModal({
  room,
  ownerPlan,
  onClose,
}: {
  room: Room
  ownerPlan?: DemoPlan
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
  const [externalInvite, setExternalInvite] = useState<{
    email: string
    url: string
    emailSent: boolean
  } | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)
  const [outgoing, setOutgoing] = useState<RoomInvite[]>([])

  const effectiveOwnerPlan = ownerPlan ?? data.plan
  const isExpiredPremium = isRoomPremiumExpired(room.tier, effectiveOwnerPlan)
  const cap = getRoomPeopleLimit(room.tier, effectiveOwnerPlan)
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
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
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
        text: isExpiredPremium
          ? l(
              'ตอนนี้ Gold Member คุณหมดอายุ จึงไม่สามารถเชิญคนเกิน 7 คนได้',
              'Your Gold Member has expired. You cannot invite more than 7 people.',
            )
          : l(
              `ห้องเต็มแล้ว (${cap} คน)`,
              `Office capacity reached (${cap} people)`,
            ),
      })
      return
    }

    if (fromFriendList) setInvitingEmail(clean)
    else setSending(true)
    setExternalInvite(null)
    setCopiedLink(false)

    try {
      const [
        { lookupUserByEmail },
        { sendRoomInvite },
        { publishSharedRoom },
        { getCurrentIdToken },
      ] = await Promise.all([
        import('./lib/firebase/userDirectory'),
        import('./lib/firebase/roomInvites'),
        import('./lib/firebase/sharedRooms'),
        import('./lib/firebase/auth'),
      ])
      const found = await lookupUserByEmail(clean)
      if (found && room.memberIds.includes(found.uid)) {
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
      const hostName = data.nickname || user.displayName || user.email || 'Host'
      const isRoomOwner = !room.ownerUid || room.ownerUid === user.uid
      if (isRoomOwner) {
        await publishSharedRoom({
          id: room.id,
          name: room.name,
          description: room.description,
          tier: room.tier === 'premium' ? 'premium' : 'office',
          ownerUid: user.uid,
          ownerEmail: user.email || '',
          ownerNickname: hostName,
          extraMembers,
          scene: room.scene,
        })
      }
      const inviteId = await sendRoomInvite({
        roomId: room.id,
        roomName: room.name,
        roomDescription: room.description,
        roomTier: room.tier === 'premium' ? 'premium' : 'office',
        fromUid: user.uid,
        fromEmail: user.email || '',
        fromNickname: hostName,
        toUid: found?.uid,
        toEmail: found ? found.email : clean,
        toNickname: found ? found.nickname || found.email : clean,
      })
      if (!fromFriendList) setEmailInput('')
      if (found) {
        setFeedback({
          type: 'success',
          text: l('เชิญสำเร็จ', 'Invitation sent!'),
        })
      } else {
        const origin = getAppOrigin()
        const inviteUrl = `${origin}/welcome?invite=${encodeURIComponent(inviteId)}&room=${encodeURIComponent(room.name)}&email=${encodeURIComponent(clean)}`
        let emailSent = false
        try {
          const token = await getCurrentIdToken()
          if (token) {
            const resp = await fetch('/api/send-invite-email', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                toEmail: clean,
                roomName: room.name,
                fromName: hostName,
                inviteUrl,
              }),
            })
            if (resp.ok) {
              const json = (await resp.json()) as { emailSent?: boolean }
              emailSent = Boolean(json.emailSent)
            }
          }
        } catch {
          // Fallback to shareable link & mailto
        }
        setExternalInvite({ email: clean, url: inviteUrl, emailSent })
        setFeedback({
          type: 'success',
          text: emailSent
            ? l(
                `ส่งอีเมลเชิญไปยัง ${clean} เรียบร้อยแล้ว! เมื่อเขากดลิงก์และเข้าสู่ระบบจะมีคำเชิญเข้าห้องขึ้นทันที`,
                `Invite email sent to ${clean}! They can join right after signing in.`,
              )
            : l(
                `สร้างคำเชิญสำหรับ ${clean} เรียบร้อยแล้ว! ส่งลิงก์หรือกดส่งอีเมลด้านล่างเพื่อให้เขาคลิกเข้าห้องได้ทันที`,
                `Invite created for ${clean}! Share the link or send via email below.`,
              ),
        })
      }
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

        {isExpiredPremium && isFull && (
          <div className="invite-feedback is-error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>
              {l(
                'ตอนนี้ Gold Member คุณหมดอายุ จึงไม่สามารถเชิญคนเกิน 7 คนได้',
                'Your Gold Member has expired. You cannot invite more than 7 people.',
              )}
            </span>
          </div>
        )}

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
              placeholder={l(
                'กรอก Email เพื่อเชิญ (เชิญคนนอกได้ด้วย)...',
                'Enter email to invite (including non-members)...',
              )}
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

        {externalInvite && (
          <div
            style={{
              display: 'grid',
              gap: 8,
              padding: 12,
              borderRadius: 12,
              background: '#f0f9ff',
              border: '1px solid #bae6fd',
            }}
          >
            <small style={{ color: '#0369a1', fontWeight: 700 }}>
              {l(
                'ลิงก์เชิญด่วน (กดเข้าด้วย Google หรือสมัครแล้วจะเห็นคำเชิญเข้าห้องทันที):',
                'Direct join link (sign in with Google or register to join immediately):',
              )}
            </small>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="secondary-button"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={() => {
                  void navigator.clipboard?.writeText(externalInvite.url)
                  setCopiedLink(true)
                }}
              >
                <Copy size={14} aria-hidden="true" />
                {copiedLink
                  ? l('คัดลอกลิงก์แล้ว', 'Link copied!')
                  : l('คัดลอกลิงก์เชิญ', 'Copy invite link')}
              </button>
              <a
                className="secondary-button"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  textDecoration: 'none',
                }}
                href={`mailto:${encodeURIComponent(externalInvite.email)}?subject=${encodeURIComponent(
                  l(
                    `เชิญเข้าร่วมห้องทำงาน "${room.name}" บน WORKHARD`,
                    `Invitation to join "${room.name}" on WORKHARD`,
                  ),
                )}&body=${encodeURIComponent(
                  l(
                    `สวัสดีครับ/ค่ะ\n\nคุณได้รับเชิญให้เข้าร่วมห้องทำงาน "${room.name}" บน WORKHARD\nคลิกลิงก์ด้านล่างเพื่อเข้าสู่ระบบด้วย Google หรือลงทะเบียนแล้วเข้าห้องได้ทันที:\n\n${externalInvite.url}`,
                    `Hi,\n\nYou have been invited to join the Office "${room.name}" on WORKHARD.\nClick the link below to sign in with Google or register and join right away:\n\n${externalInvite.url}`,
                  ),
                )}`}
              >
                <ExternalLink size={14} aria-hidden="true" />
                {l('ส่งผ่านแอปอีเมล', 'Open Email App')}
              </a>
            </div>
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
