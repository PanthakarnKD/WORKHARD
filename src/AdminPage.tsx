import { useEffect, useState } from 'react'
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { QueryDocumentSnapshot } from 'firebase/firestore'
import {
  Ban,
  CheckCircle2,
  Coins,
  Crown,
  Minus,
  Plus,
  RefreshCw,
  ScrollText,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Users,
} from 'lucide-react'
import { useAuth } from './authContext'
import { useLocale } from './locale'
import {
  ADMIN_UID,
  adjustUserGold,
  deleteUserFromDatabase,
  effectivePlan,
  getTotalUsersCount,
  grantGoldDays,
  isAdminUid,
  isUserOnline,
  listUsersPage,
  revokeGold,
  searchUsersByEmailServer,
  setUserBlocked,
  type AdminUserRecord,
} from './lib/firebase/admin'
import {
  listAuditLogsPage,
  type AuditAction,
} from './lib/firebase/auditLogs'

type FilterMode = 'all' | 'online' | 'offline' | 'gold' | 'blocked'

export default function AdminPage() {
  const { user } = useAuth()
  const { locale } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const queryClient = useQueryClient()
  const allowed = isAdminUid(user?.uid)
  const [tab, setTab] = useState<'users' | 'logs'>('users')
  const [logFilter, setLogFilter] = useState<AuditAction | 'all'>('all')
  const [goldInputs, setGoldInputs] = useState<Record<string, string>>({})
  const [search, setSearch] = useState('')
  const [serverHits, setServerHits] = useState<AdminUserRecord[] | null>(null)
  const [serverSearching, setServerSearching] = useState(false)
  const [filter, setFilter] = useState<FilterMode>('all')
  const [busyUid, setBusyUid] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000)
    return () => window.clearInterval(timer)
  }, [])

  const usersQuery = useInfiniteQuery({
    queryKey: ['admin-users'],
    enabled: allowed,
    retry: false,
    initialPageParam: undefined as QueryDocumentSnapshot | undefined,
    queryFn: ({ pageParam }) => listUsersPage(200, pageParam),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.cursor : undefined,
  })

  const totalCountQuery = useQuery({
    queryKey: ['admin-users-count'],
    enabled: allowed,
    retry: false,
    queryFn: getTotalUsersCount,
  })

  const logsQuery = useInfiniteQuery({
    queryKey: ['admin-audit-logs', logFilter],
    enabled: allowed && tab === 'logs',
    retry: false,
    initialPageParam: undefined as QueryDocumentSnapshot | undefined,
    queryFn: ({ pageParam }) =>
      listAuditLogsPage({ pageSize: 50, cursor: pageParam, action: logFilter }),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.cursor : undefined,
  })

  if (!allowed) {
    return (
      <div className="content admin-page">
        <section className="admin-denied" role="alert">
          <ShieldAlert size={36} aria-hidden="true" />
          <h1>{l('ไม่มีสิทธิ์เข้าถึง', 'Access denied')}</h1>
          <p>
            {l(
              'หน้านี้จำกัดเฉพาะผู้ดูแลระบบสูงสุดเท่านั้น และถูกป้องกันด้วย Firestore Security Rules',
              'This page is restricted to the sole owner admin and enforced by Firestore Security Rules.',
            )}
          </p>
        </section>
      </div>
    )
  }

  const loadedUsers = usersQuery.data?.pages.flatMap((p) => p.items) ?? []
  const allUsers = serverHits ?? loadedUsers
  const totalUsersCount = totalCountQuery.data ?? loadedUsers.length
  const onlineCount = loadedUsers.filter((u) => isUserOnline(u.lastSeen, now)).length
  const goldCount = loadedUsers.filter((u) => effectivePlan(u, now) === 'gold').length
  const blockedCount = loadedUsers.filter((u) => u.blocked).length

  const runServerSearch = async () => {
    const clean = search.trim().toLowerCase()
    if (!clean) {
      setServerHits(null)
      return
    }
    setServerSearching(true)
    setError('')
    try {
      const hits = await searchUsersByEmailServer(clean)
      setServerHits(hits)
    } catch {
      setError(l('ค้นหาจาก Server ไม่สำเร็จ', 'Server search failed'))
    } finally {
      setServerSearching(false)
    }
  }

  const needle = search.trim().toLowerCase()
  const filtered = allUsers.filter((entry) => {
    const online = isUserOnline(entry.lastSeen, now)
    const gold = effectivePlan(entry, now) === 'gold'
    if (filter === 'online' && !online) return false
    if (filter === 'offline' && online) return false
    if (filter === 'gold' && !gold) return false
    if (filter === 'blocked' && !entry.blocked) return false
    if (!needle) return true
    return `${entry.email} ${entry.nickname} ${entry.uid}`
      .toLowerCase()
      .includes(needle)
  })

  const runAction = async (
    uid: string,
    action: () => Promise<void>,
    okText: string,
  ) => {
    setBusyUid(uid)
    setError('')
    setMessage('')
    try {
      await action()
      setMessage(okText)
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] })
    } catch {
      setError(
        l(
          'ดำเนินการไม่สำเร็จ กรุณาตรวจสอบสิทธิ์หรือการเชื่อมต่อ',
          'Action failed. Check permissions or connection.',
        ),
      )
    } finally {
      setBusyUid(null)
    }
  }

  const formatDate = (ms: number | null) => {
    if (!ms) return '—'
    return new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(ms)
  }

  const daysLeft = (ms: number | null) => {
    if (!ms) return 0
    return Math.max(0, Math.ceil((ms - now) / 86400000))
  }

  const handleDelete = (entry: AdminUserRecord) => {
    if (entry.uid === ADMIN_UID) return
    const ok = window.confirm(
      l(
        `ลบข้อมูลผู้ใช้ ${entry.email || entry.uid} ออกจาก Firestore ถาวรหรือไม่? (บัญชี Auth ยังอยู่หากยังไม่ได้ลบใน Firebase Console)`,
        `Delete Firestore data for ${entry.email || entry.uid}? (Auth account remains until removed in Firebase Console.)`,
      ),
    )
    if (!ok) return
    void runAction(
      entry.uid,
      () => deleteUserFromDatabase(entry.uid, entry.email),
      l('ลบข้อมูลผู้ใช้จาก Firestore แล้ว', 'User data deleted from Firestore'),
    )
  }

  return (
    <div className="content admin-page">
      <div className="section-heading">
        <div>
          <div className="eyebrow">
            <ShieldCheck size={14} aria-hidden="true" /> Admin Only
          </div>
          <h1>{l('จัดการผู้ใช้งาน', 'User Administration')}</h1>
        </div>
        <button
          type="button"
          className="primary-action"
          disabled={usersQuery.isFetching || logsQuery.isFetching}
          onClick={() => {
            if (tab === 'logs') void logsQuery.refetch()
            else void usersQuery.refetch()
          }}
        >
          <RefreshCw size={16} aria-hidden="true" />
          {l('รีเฟรช', 'Refresh')}
        </button>
      </div>

      <div className="admin-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'users'}
          className={tab === 'users' ? 'is-active' : ''}
          onClick={() => setTab('users')}
        >
          <Users size={15} aria-hidden="true" />
          {l('ผู้ใช้งาน', 'Users')} ({totalUsersCount.toLocaleString()})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'logs'}
          className={tab === 'logs' ? 'is-active' : ''}
          onClick={() => setTab('logs')}
        >
          <ScrollText size={15} aria-hidden="true" />
          {l('บันทึกกิจกรรม (Logs)', 'Audit Logs')}
        </button>
      </div>

      {tab === 'logs' ? (
        <section className="admin-logs-section">
          <div className="admin-filters">
            {(
              [
                ['all', l('ทั้งหมด', 'All')],
                ['account_created', l('สร้างบัญชี', 'Accounts')],
                ['room_created', l('สร้างห้อง', 'Rooms')],
                ['wardrobe_purchased', l('ซื้อเสื้อผ้า', 'Shop')],
                ['gold_adjusted', l('ปรับ Gold', 'Gold')],
                ['gold_member_granted', l('เติม Gold Member', 'Gold Member')],
                ['user_blocked', 'Block'],
                ['user_deleted', 'Delete'],
              ] as const
            ).map(([act, label]) => (
              <button
                key={act}
                type="button"
                aria-pressed={logFilter === act}
                onClick={() => setLogFilter(act)}
              >
                {label}
              </button>
            ))}
          </div>

          {logsQuery.isLoading && (
            <p role="status">{l('กำลังโหลด Log…', 'Loading logs…')}</p>
          )}
          {logsQuery.isError && (
            <p className="admin-msg err" role="alert">
              {l('โหลด Log ไม่สำเร็จ', 'Could not load audit logs')}
            </p>
          )}
          {!logsQuery.isLoading &&
            (logsQuery.data?.pages.flatMap((p) => p.items) ?? []).length ===
              0 && (
              <p className="admin-empty">
                {l('ยังไม่มีบันทึกกิจกรรม', 'No audit logs yet')}
              </p>
            )}

          <div className="admin-log-list">
            {(logsQuery.data?.pages.flatMap((p) => p.items) ?? []).map(
              (log) => (
                <article className="admin-log-row" key={log.id}>
                  <span className={`admin-log-tag tag-${log.action}`}>
                    {log.action.replace(/_/g, ' ')}
                  </span>
                  <div className="admin-log-body">
                    <strong>{log.detail}</strong>
                    <small>
                      {log.actorEmail || log.actorUid} ·{' '}
                      {formatDate(log.createdAtMs)}
                    </small>
                  </div>
                </article>
              ),
            )}
          </div>

          {logsQuery.hasNextPage && (
            <div className="admin-load-more-wrap">
              <button
                type="button"
                className="primary-action"
                disabled={logsQuery.isFetchingNextPage}
                onClick={() => void logsQuery.fetchNextPage()}
              >
                {logsQuery.isFetchingNextPage
                  ? l('กำลังโหลดเพิ่ม…', 'Loading more…')
                  : l('โหลด Log เพิ่มเติม (+50)', 'Load more logs (+50)')}
              </button>
            </div>
          )}
        </section>
      ) : (
        <>

      <div className="admin-stats">
        <article>
          <span className="admin-stat-icon blue">
            <Users size={20} />
          </span>
          <div>
            <small>{l('ผู้ใช้ทั้งหมด', 'Total users')}</small>
            <strong>{totalUsersCount.toLocaleString()}</strong>
          </div>
        </article>
        <article>
          <span className="admin-stat-icon green">
            <CheckCircle2 size={20} />
          </span>
          <div>
            <small>{l('ออนไลน์อยู่', 'Online now')}</small>
            <strong>{onlineCount}</strong>
          </div>
        </article>
        <article>
          <span className="admin-stat-icon gold">
            <Crown size={20} />
          </span>
          <div>
            <small>Gold Member</small>
            <strong>{goldCount}</strong>
          </div>
        </article>
        <article>
          <span className="admin-stat-icon red">
            <Ban size={20} />
          </span>
          <div>
            <small>{l('ถูกบล็อก', 'Blocked')}</small>
            <strong>{blockedCount}</strong>
          </div>
        </article>
      </div>

      <div className="admin-toolbar">
        <form
          className="admin-search"
          onSubmit={(e) => {
            e.preventDefault()
            void runServerSearch()
          }}
        >
          <Search size={17} aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              if (!e.target.value.trim()) setServerHits(null)
            }}
            placeholder={l(
              'ค้นหา Email, ชื่อเล่น หรือ UID… (กด Enter ค้นหาทั้ง Server)',
              'Search email, nickname or UID… (Enter for server lookup)',
            )}
            aria-label={l('ค้นหาผู้ใช้', 'Search users')}
          />
          <button
            type="submit"
            className="admin-server-search-btn"
            disabled={serverSearching}
          >
            {serverSearching ? '…' : l('ค้นหา Server', 'Server')}
          </button>
        </form>
        <div className="admin-filters">
          {(
            [
              ['all', l('ทั้งหมด', 'All')],
              ['online', 'Online'],
              ['offline', 'Offline'],
              ['gold', 'Gold'],
              ['blocked', 'Blocked'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              aria-pressed={filter === mode}
              onClick={() => setFilter(mode)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <p className="admin-msg ok" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="admin-msg err" role="alert">
          {error}
        </p>
      )}
      {usersQuery.isLoading && <p role="status">{l('กำลังโหลด…', 'Loading…')}</p>}
      {usersQuery.isError && (
        <p className="admin-msg err" role="alert">
          {l(
            'โหลดรายชื่อผู้ใช้ไม่สำเร็จ ตรวจสอบว่าอีเมลแอดมินยืนยันแล้ว (email_verified)',
            'Could not load users. Make sure your admin email is verified.',
          )}
        </p>
      )}

      {!usersQuery.isLoading && filtered.length === 0 && (
        <p className="admin-empty">
          {l('ไม่พบผู้ใช้ที่ตรงกับเงื่อนไข', 'No matching users found')}
        </p>
      )}

      <div className="admin-user-list">
        {filtered.map((entry) => {
          const online = isUserOnline(entry.lastSeen, now)
          const plan = effectivePlan(entry, now)
          const isSelf = entry.uid === ADMIN_UID
          const busy = busyUid === entry.uid
          return (
            <article
              key={entry.uid}
              className={`admin-user-card ${entry.blocked ? 'is-blocked' : ''}`}
            >
              <div className="admin-user-head">
                <div className="admin-user-identity">
                  <span
                    className={`presence-dot ${online ? 'online' : 'offline'}`}
                    title={online ? 'Online' : 'Offline'}
                  />
                  <div>
                    <strong>
                      {entry.nickname || entry.email || entry.uid}
                      {isSelf && (
                        <span className="admin-self-badge">ADMIN</span>
                      )}
                    </strong>
                    <div className="admin-user-email">{entry.email || '—'}</div>
                    <small className="admin-user-uid">UID: {entry.uid}</small>
                  </div>
                </div>
                <div className="admin-user-badges">
                  <span
                    className={`admin-pill ${online ? 'green' : 'gray'}`}
                  >
                    {online
                      ? 'Online'
                      : `Offline · ${formatDate(entry.lastSeen)}`}
                  </span>
                  <span
                    className={`admin-pill ${plan === 'gold' ? 'gold' : 'blue'}`}
                  >
                    {plan === 'gold' ? (
                      <>
                        <Crown size={12} aria-hidden="true" /> Gold Member
                      </>
                    ) : (
                      'Member'
                    )}
                  </span>
                  <span className="admin-pill gold-coin-pill">
                    <Coins size={12} aria-hidden="true" />{' '}
                    {entry.goldCoins.toLocaleString()} Gold
                  </span>
                  {entry.blocked && (
                    <span className="admin-pill red">
                      <Ban size={12} aria-hidden="true" />{' '}
                      {l('ถูกบล็อก', 'Blocked')}
                    </span>
                  )}
                </div>
              </div>

              {entry.goldExpiresAt && (
                <div className="admin-expiry">
                  <Crown size={13} aria-hidden="true" />
                  <span>
                    {plan === 'gold'
                      ? l(
                          `หมดอายุ: ${formatDate(entry.goldExpiresAt)} (เหลือ ${daysLeft(entry.goldExpiresAt)} วัน)`,
                          `Expires: ${formatDate(entry.goldExpiresAt)} (${daysLeft(entry.goldExpiresAt)} days left)`,
                        )
                      : l(
                          `หมดอายุแล้วเมื่อ: ${formatDate(entry.goldExpiresAt)}`,
                          `Expired on: ${formatDate(entry.goldExpiresAt)}`,
                        )}
                  </span>
                </div>
              )}

              <div className="admin-gold-coins-bar">
                <span className="admin-gold-coins-label">
                  <Coins size={14} aria-hidden="true" />
                  {l('จัดการ Gold:', 'Gold Coins:')}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  className="btn-gold-quick"
                  onClick={() =>
                    void runAction(
                      entry.uid,
                      () =>
                        adjustUserGold({
                          uid: entry.uid,
                          targetEmail: entry.email,
                          currentGold: entry.goldCoins,
                          mode: 'add',
                          amount: 100,
                        }).then(() => {}),
                      l(
                        `เพิ่ม +100 Gold ให้ ${entry.email} แล้ว`,
                        `Added +100 Gold to ${entry.email}`,
                      ),
                    )
                  }
                >
                  +100
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="btn-gold-quick"
                  onClick={() =>
                    void runAction(
                      entry.uid,
                      () =>
                        adjustUserGold({
                          uid: entry.uid,
                          targetEmail: entry.email,
                          currentGold: entry.goldCoins,
                          mode: 'add',
                          amount: 500,
                        }).then(() => {}),
                      l(
                        `เพิ่ม +500 Gold ให้ ${entry.email} แล้ว`,
                        `Added +500 Gold to ${entry.email}`,
                      ),
                    )
                  }
                >
                  +500
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="btn-gold-quick is-sub"
                  onClick={() =>
                    void runAction(
                      entry.uid,
                      () =>
                        adjustUserGold({
                          uid: entry.uid,
                          targetEmail: entry.email,
                          currentGold: entry.goldCoins,
                          mode: 'subtract',
                          amount: 100,
                        }).then(() => {}),
                      l(
                        `ลด -100 Gold จาก ${entry.email} แล้ว`,
                        `Subtracted -100 Gold from ${entry.email}`,
                      ),
                    )
                  }
                >
                  -100
                </button>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  className="admin-gold-input"
                  placeholder={l('ระบุจำนวน', 'Amount')}
                  value={goldInputs[entry.uid] ?? ''}
                  onChange={(e) =>
                    setGoldInputs((prev) => ({
                      ...prev,
                      [entry.uid]: e.target.value,
                    }))
                  }
                />
                {(
                  [
                    ['add', l('เพิ่ม', 'Add'), Plus],
                    ['subtract', l('ลด', 'Sub'), Minus],
                    ['set', l('ตั้งค่า', 'Set'), SlidersHorizontal],
                  ] as const
                ).map(([mode, label, Icon]) => (
                  <button
                    key={mode}
                    type="button"
                    disabled={busy || !goldInputs[entry.uid]?.trim()}
                    className={`btn-gold-op is-${mode}`}
                    onClick={() => {
                      const val = Number(goldInputs[entry.uid])
                      if (!Number.isFinite(val) || val < 0) return
                      void runAction(
                        entry.uid,
                        () =>
                          adjustUserGold({
                            uid: entry.uid,
                            targetEmail: entry.email,
                            currentGold: entry.goldCoins,
                            mode,
                            amount: val,
                          }).then(() => {
                            setGoldInputs((prev) => ({
                              ...prev,
                              [entry.uid]: '',
                            }))
                          }),
                        l(
                          `ปรับ Gold (${label} ${val}) ให้ ${entry.email} แล้ว`,
                          `Updated Gold (${label} ${val}) for ${entry.email}`,
                        ),
                      )
                    }}
                  >
                    <Icon size={12} aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>

              <div className="admin-actions">
                <div className="admin-gold-group">
                  {(
                    [
                      [30, l('+30 วัน', '+30d')],
                      [60, l('+60 วัน', '+60d')],
                      [90, l('+90 วัน', '+90d')],
                      [365, l('+1 ปี', '+1y')],
                    ] as const
                  ).map(([days, label]) => (
                    <button
                      key={days}
                      type="button"
                      disabled={busy}
                      className="btn-gold"
                      onClick={() =>
                        void runAction(
                          entry.uid,
                          () =>
                            grantGoldDays(
                              entry.uid,
                              days,
                              entry.goldExpiresAt,
                              entry.email,
                            ).then(() => {
                              void queryClient.invalidateQueries({
                                queryKey: [
                                  'user-email-profile',
                                  entry.email.trim().toLowerCase(),
                                ],
                              })
                            }),
                          l(
                            `เพิ่ม Gold Member ${days} วันให้ ${entry.email} แล้ว`,
                            `Added ${days} Gold days to ${entry.email}`,
                          ),
                        )
                      }
                    >
                      <Crown size={13} aria-hidden="true" /> {label}
                    </button>
                  ))}
                  {plan === 'gold' && (
                    <button
                      type="button"
                      disabled={busy}
                      className="btn-neutral"
                      onClick={() =>
                        void runAction(
                          entry.uid,
                          () =>
                            revokeGold(entry.uid, entry.email).then(() => {
                              void queryClient.invalidateQueries({
                                queryKey: [
                                  'user-email-profile',
                                  entry.email.trim().toLowerCase(),
                                ],
                              })
                            }),
                          l(
                            `ยกเลิก Gold ของ ${entry.email} แล้ว`,
                            `Revoked Gold for ${entry.email}`,
                          ),
                        )
                      }
                    >
                      {l('ถอด Gold', 'Revoke')}
                    </button>
                  )}
                </div>

                {!isSelf && (
                  <div className="admin-danger-group">
                    <button
                      type="button"
                      disabled={busy}
                      className={entry.blocked ? 'btn-unblock' : 'btn-block'}
                      onClick={() =>
                        void runAction(
                          entry.uid,
                          () => setUserBlocked(entry.uid, !entry.blocked),
                          entry.blocked
                            ? l(
                                `ปลดบล็อก ${entry.email} แล้ว`,
                                `Unblocked ${entry.email}`,
                              )
                            : l(
                                `บล็อก ${entry.email} แล้ว`,
                                `Blocked ${entry.email}`,
                              ),
                        )
                      }
                    >
                      <Ban size={13} aria-hidden="true" />
                      {entry.blocked
                        ? 'Unblock'
                        : 'Block'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      className="btn-delete"
                      onClick={() => handleDelete(entry)}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      {l('Delete', 'Delete')}
                    </button>
                  </div>
                )}
              </div>
            </article>
          )
        })}
      </div>

      {!serverHits && usersQuery.hasNextPage && (
        <div className="admin-load-more-wrap">
          <button
            type="button"
            className="primary-action"
            disabled={usersQuery.isFetchingNextPage}
            onClick={() => void usersQuery.fetchNextPage()}
          >
            {usersQuery.isFetchingNextPage
              ? l('กำลังโหลดเพิ่ม…', 'Loading more…')
              : l('โหลดผู้ใช้เพิ่มเติม (+200)', 'Load more users (+200)')}
          </button>
        </div>
      )}
        </>
      )}
    </div>
  )
}
