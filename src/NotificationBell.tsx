import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Bell,
  Clock,
  MailOpen,
  MessageSquare,
  UserPlus,
} from 'lucide-react'
import { useAuth } from './authContext'
import { useLocalWorkspace } from './localWorkspace'
import { useLocale } from './locale'
import { localDate } from './roomProcessDates'
import type { TaskNotification } from './lib/firebase/notifications'

type AlertItem = {
  id: string
  kind: 'friend' | 'invite' | 'overdue' | 'dueToday' | 'taskUpdate'
  title: string
  subtitle: string
  to: string
  notifDocId?: string
}

export default function NotificationBell({
  onOpenFriends,
}: {
  onOpenFriends: () => void
}) {
  const { user, configured } = useAuth()
  const {
    data,
    incomingRoomInvites: roomInvites,
    incomingFriendRequests: friendReqs,
  } = useLocalWorkspace()
  const { locale } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [today, setToday] = useState(localDate)
  const [taskNotifs, setTaskNotifs] = useState<TaskNotification[]>([])
  const wrapRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!user?.uid || !configured) {
      return
    }
    let active = true
    let unsub: (() => void) | null = null
    import('./lib/firebase/notifications')
      .then(({ subscribeMyNotifications }) => {
        if (!active) return
        unsub = subscribeMyNotifications(user.uid, (list) => {
          if (active) setTaskNotifs(list.filter((n) => !n.read))
        })
      })
      .catch(() => {})
    return () => {
      active = false
      unsub?.()
    }
  }, [user?.uid, configured])

  useEffect(() => {
    const timer = window.setInterval(() => setToday(localDate()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  // Dismiss popover on outside click or Escape key
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const myEmail = (user?.email ?? '').trim().toLowerCase()

  const items = useMemo<AlertItem[]>(() => {
    const list: AlertItem[] = []
    const visibleTaskNotifs = user?.uid && configured ? taskNotifs : []
    for (const n of visibleTaskNotifs) {
      list.push({
        id: `tn:${n.id}`,
        kind: 'taskUpdate',
        title: n.title,
        subtitle: `${n.fromName} · ${n.body || n.roomName}`,
        to: n.roomId ? `/rooms/${n.roomId}` : '/rooms',
        notifDocId: n.id,
      })
    }
    for (const req of friendReqs) {
      list.push({
        id: `fr:${req.id}`,
        kind: 'friend',
        title:
          locale === 'th'
            ? `${req.fromNickname} ส่งคำขอเป็นเพื่อน`
            : `${req.fromNickname} sent a friend request`,
        subtitle: req.fromEmail,
        to: '__friends__',
      })
    }
    for (const inv of roomInvites) {
      list.push({
        id: `ri:${inv.id}`,
        kind: 'invite',
        title:
          locale === 'th'
            ? `เชิญเข้า Office: ${inv.roomName}`
            : `Office invite: ${inv.roomName}`,
        subtitle: `${locale === 'th' ? 'โดย' : 'From'} ${inv.fromNickname}`,
        to: '/rooms?invites=1',
      })
    }
    for (const room of data.rooms) {
      if (room.deletedAt) continue
      const isRoomOwner = !room.ownerUid || room.ownerUid === user?.uid
      for (const proj of room.scene.projects) {
        if (proj.archivedAt || proj.deletedAt) continue
        for (const proc of proj.processes) {
          if (proc.completed || !proc.dueDate) continue
          const isMine =
            (isRoomOwner && proc.assigneeId === 'owner') ||
            (Boolean(user?.uid) && proc.assigneeId === user?.uid) ||
            (myEmail &&
              (proc.assigneeEmail ?? '').trim().toLowerCase() === myEmail)
          if (!isMine) continue
          if (proc.dueDate < today) {
            list.push({
              id: `ov:${room.id}:${proc.id}`,
              kind: 'overdue',
              title:
                locale === 'th'
                  ? `เลยกำหนด: ${proc.name}`
                  : `Overdue: ${proc.name}`,
              subtitle: `${room.name} · ${proc.dueDate}`,
              to: `/rooms/${room.id}`,
            })
          } else if (proc.dueDate === today) {
            list.push({
              id: `dt:${room.id}:${proc.id}`,
              kind: 'dueToday',
              title:
                locale === 'th'
                  ? `ครบกำหนดวันนี้: ${proc.name}`
                  : `Due today: ${proc.name}`,
              subtitle: `${room.name} · ${proj.name}`,
              to: `/rooms/${room.id}`,
            })
          }
        }
      }
    }
    return list
  }, [taskNotifs, configured, friendReqs, roomInvites, data.rooms, myEmail, today, locale, user?.uid])

  return (
    <div className="topbar-notif-wrap" ref={wrapRef}>
      <button
        type="button"
        className="icon-button topbar-notif-btn"
        aria-expanded={open}
        aria-label={l('การแจ้งเตือน', 'Notifications')}
        title={l('การแจ้งเตือน', 'Notifications')}
        onClick={() => setOpen((v) => !v)}
      >
        <Bell size={18} />
        {items.length > 0 && (
          <span className="topbar-notif-badge">
            {items.length > 9 ? '9+' : items.length}
          </span>
        )}
      </button>

      {open && (
        <div
          className="topbar-notif-popover"
          role="dialog"
          aria-label={l('การแจ้งเตือน', 'Notifications')}
        >
          <div className="topbar-notif-head">
            <strong>{l('การแจ้งเตือน', 'Notifications')}</strong>
            <span>{items.length}</span>
          </div>
          {items.length === 0 ? (
            <p className="topbar-notif-empty">
              {l('ไม่มีการแจ้งเตือนใหม่', 'All caught up!')}
            </p>
          ) : (
            <ul className="topbar-notif-list">
              {items.slice(0, 12).map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`notif-item is-${item.kind}`}
                    onClick={() => {
                      setOpen(false)
                      if (item.notifDocId) {
                        const nid = item.notifDocId
                        setTaskNotifs((prev) => prev.filter((n) => n.id !== nid))
                        import('./lib/firebase/notifications')
                          .then(({ markNotificationRead }) =>
                            markNotificationRead(nid),
                          )
                          .catch(() => {})
                      }
                      if (item.to === '__friends__') onOpenFriends()
                      else navigate(item.to)
                    }}
                  >
                    <span className="notif-item-icon" aria-hidden="true">
                      {item.kind === 'taskUpdate' ? (
                        <MessageSquare size={14} />
                      ) : item.kind === 'friend' ? (
                        <UserPlus size={14} />
                      ) : item.kind === 'invite' ? (
                        <MailOpen size={14} />
                      ) : item.kind === 'overdue' ? (
                        <AlertCircle size={14} />
                      ) : (
                        <Clock size={14} />
                      )}
                    </span>
                    <span className="notif-item-copy">
                      <strong>{item.title}</strong>
                      <small>{item.subtitle}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
