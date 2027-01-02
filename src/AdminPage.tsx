import { useEffect, useState } from 'react'
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { QueryDocumentSnapshot } from 'firebase/firestore'
import {
  Ban,
  BarChart3,
  CheckCircle2,
  Crown,
  ExternalLink,
  Headphones,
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
import Modal from './Modal'
import GoldCoinIcon from './components/GoldCoinIcon'
import { useSlidingToggle } from './lib/useSlidingToggle'
import AdminRevenuePanel from './admin/AdminRevenuePanel'
import './admin.css'
import {
  ADMIN_UID,
  adjustGoldDays,
  adjustUserGold,
  deleteUserFromDatabase,
  effectivePlan,
  getAdminStatsCounts,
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
import {
  getOpenSupportTicketsCount,
  listPaymentSupportTicketsPage,
  updatePaymentSupportStatus,
  type PaymentSupportStatus,
} from './lib/firebase/paymentSupport'

type FilterMode = 'all' | 'online' | 'offline' | 'gold' | 'blocked'

export default function AdminPage() {
  const { user } = useAuth()
  const { locale } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const queryClient = useQueryClient()
  const allowed = isAdminUid(user?.uid)
  const [tab, setTab] = useState<'users' | 'gold' | 'member' | 'revenue' | 'logs' | 'support'>('users')
  const [logFilter, setLogFilter] = useState<AuditAction | 'all'>('all')
  const [search, setSearch] = useState('')
  const [serverHits, setServerHits] = useState<AdminUserRecord[] | null>(null)
  const [serverSearching, setServerSearching] = useState(false)
  const [filter, setFilter] = useState<FilterMode>('all')
  const adminTabsRef = useSlidingToggle(tab)
  const [busyUid, setBusyUid] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [now, setNow] = useState(Date.now)

  // Dedicated Gold & Gold Member adjustment panel state
  const [toolEmail, setToolEmail] = useState('')
  const [toolSearching, setToolSearching] = useState(false)
  const [toolTarget, setToolTarget] = useState<AdminUserRecord | null>(null)
  const [toolNotFound, setToolNotFound] = useState(false)
  const [goldMode, setGoldMode] = useState<'add' | 'subtract' | 'set'>('add')
  const [goldAmount, setGoldAmount] = useState('')
  const [daysMode, setDaysMode] = useState<'add' | 'subtract'>('add')
  const [daysAmount, setDaysAmount] = useState('30')
  const [managingUser, setManagingUser] = useState<AdminUserRecord | null>(null)
  const [manageGoldMode, setManageGoldMode] = useState<
    'add' | 'subtract' | 'set'
  >('add')
  const [manageGoldAmount, setManageGoldAmount] = useState('')
  const [manageDaysMode, setManageDaysMode] = useState<'add' | 'subtract'>(
    'add',
  )
  const [manageDaysAmount, setManageDaysAmount] = useState('30')
  const [confirmDeleteUser, setConfirmDeleteUser] =
    useState<AdminUserRecord | null>(null)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000)
    return () => window.clearInterval(timer)
  }, [])

  const usersQuery = useInfiniteQuery({
    queryKey: ['admin-users'],
    enabled: allowed,
    retry: false,
    initialPageParam: undefined as QueryDocumentSnapshot | undefined,
    queryFn: ({ pageParam }) => listUsersPage(50, pageParam),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.cursor : undefined,
  })

  const statsCountQuery = useQuery({
    queryKey: ['admin-users-count'],
    enabled: allowed,
    retry: false,
    queryFn: getAdminStatsCounts,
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

  const supportOpenCountQuery = useQuery({
    queryKey: ['admin-payment-support-open-count'],
    enabled: allowed,
    retry: false,
    staleTime: 60_000,
    queryFn: getOpenSupportTicketsCount,
  })

  const supportQuery = useInfiniteQuery({
    queryKey: ['admin-payment-support'],
    enabled: allowed && tab === 'support',
    retry: false,
    staleTime: 60_000,
    initialPageParam: undefined as QueryDocumentSnapshot | undefined,
    queryFn: ({ pageParam }) => listPaymentSupportTicketsPage(30, pageParam),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.cursor : undefined,
  })
  const loadedSupportTickets =
    supportQuery.data?.pages.flatMap((p) => p.items) ?? []
  const openSupportCount = supportOpenCountQuery.data ?? 0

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
  const totalUsersCount = statsCountQuery.data?.total ?? loadedUsers.length
  const onlineCount = loadedUsers.filter((u) => isUserOnline(u.lastSeen, now)).length
  const goldCount =
    statsCountQuery.data?.gold ??
    loadedUsers.filter((u) => effectivePlan(u, now) === 'gold').length
  const blockedCount =
    statsCountQuery.data?.blocked ?? loadedUsers.filter((u) => u.blocked).length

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

  const handleToolSearch = async () => {
    const q = toolEmail.trim().toLowerCase()
    setError('')
    setMessage('')
    setToolNotFound(false)
    if (!q) {
      setToolTarget(null)
      return
    }
    const localMatch = loadedUsers.find(
      (u) => u.email.trim().toLowerCase() === q,
    )
    if (localMatch) {
      setToolTarget(localMatch)
      return
    }
    setToolSearching(true)
    try {
      const hits = await searchUsersByEmailServer(q)
      const exact =
        hits.find((u) => u.email.trim().toLowerCase() === q) ?? hits[0] ?? null
      if (exact) {
        setToolTarget(exact)
      } else {
        setToolTarget(null)
        setToolNotFound(true)
      }
    } catch {
      setError(l('ค้นหาผู้ใช้ไม่สำเร็จ', 'User lookup failed'))
    } finally {
      setToolSearching(false)
    }
  }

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
      if (serverHits && search.trim()) {
        void searchUsersByEmailServer(search.trim().toLowerCase())
          .then((hits) => setServerHits(hits))
          .catch(() => {})
      }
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
    setConfirmDeleteUser(entry)
  }

  const executeCascadeDelete = async (entry: AdminUserRecord) => {
    const { getCurrentIdToken } = await import('./lib/firebase/auth')
    const token = await getCurrentIdToken().catch(() => null)
    if (token) {
      const resp = await fetch('/api/account-delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetUid: entry.uid,
          targetEmail: entry.email,
        }),
      })
      if (resp.ok) {
        await queryClient.invalidateQueries({ queryKey: ['admin-users-count'] })
        return
      }
    }
    await deleteUserFromDatabase(entry.uid, entry.email)
    await queryClient.invalidateQueries({ queryKey: ['admin-users-count'] })
  }

  const executeBlockToggle = async (
    entry: AdminUserRecord,
    nextBlocked: boolean,
  ) => {
    const { getCurrentIdToken } = await import('./lib/firebase/auth')
    const token = await getCurrentIdToken().catch(() => null)
    if (token) {
      const resp = await fetch('/api/admin-block', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetUid: entry.uid,
          blocked: nextBlocked,
        }),
      })
      if (resp.ok) {
        await queryClient.invalidateQueries({ queryKey: ['admin-users-count'] })
        return
      }
    }
    await setUserBlocked(entry.uid, nextBlocked, entry.email)
    await queryClient.invalidateQueries({ queryKey: ['admin-users-count'] })
  }

  return (
    <div className="content admin-page">
      <div className="section-heading">
        <div>
          <h1>{l('จัดการผู้ใช้งาน', 'User Administration')}</h1>
        </div>
        <button
          type="button"
          className="primary-action"
          disabled={
            usersQuery.isFetching ||
            logsQuery.isFetching ||
            supportQuery.isFetching
          }
          onClick={() => {
            if (tab === 'logs') {
              void logsQuery.refetch()
              return
            }
            if (tab === 'support') {
              void Promise.all([
                supportQuery.refetch(),
                supportOpenCountQuery.refetch(),
              ])
              return
            }
            void Promise.all([
              queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
              queryClient.invalidateQueries({ queryKey: ['admin-users-count'] }),
            ])
          }}
        >
          <RefreshCw size={16} aria-hidden="true" />
          {l('รีเฟรช', 'Refresh')}
        </button>
      </div>

      <div className="admin-security-note" role="note">
        <ShieldCheck size={15} aria-hidden="true" />
        <span>
          {l(
            'ป้องกันสูงสุด: ร้านค้าเสื้อผ้าหัก Gold บน Server 100% · API Rate Limit ทำงาน · โหลดรายชื่อแบบแบ่งหน้า (50/หน้า) · แนะนำเปิด Google 2FA บนบัญชีแอดมินนี้เสมอ',
            'Hardened: Server-verified wardrobe economy · API rate limits active · Paginated admin (50/page) · Keep Google 2FA enabled on this sole admin account.',
          )}
        </span>
      </div>

      <div
        ref={adminTabsRef}
        className="admin-tabs sliding-toggle is-tabs"
        role="tablist"
      >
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
          aria-selected={tab === 'gold'}
          className={tab === 'gold' ? 'is-active' : ''}
          onClick={() => {
            setTab('gold')
            setMessage('')
            setError('')
          }}
        >
          <GoldCoinIcon size={16} />
          {l('เพิ่ม/ลด Gold', 'Adjust Gold')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'member'}
          className={tab === 'member' ? 'is-active' : ''}
          onClick={() => {
            setTab('member')
            setMessage('')
            setError('')
          }}
        >
          <Crown size={15} aria-hidden="true" />
          {l('เพิ่ม/ลด วัน Gold', 'Gold Days')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'revenue'}
          className={tab === 'revenue' ? 'is-active' : ''}
          onClick={() => setTab('revenue')}
        >
          <BarChart3 size={15} aria-hidden="true" />
          {l('รายได้รายเดือน', 'Revenue')}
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
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'support'}
          className={tab === 'support' ? 'is-active' : ''}
          onClick={() => setTab('support')}
        >
          <Headphones size={15} aria-hidden="true" />
          {l('แจ้งปัญหาชำระเงิน', 'Payment Support')}
          {openSupportCount > 0 && (
            <span className="admin-tab-alert">{openSupportCount}</span>
          )}
        </button>
      </div>

      {tab === 'gold' || tab === 'member' ? (
        <section className="admin-tool-card">
          <div className="admin-tool-head">
            {tab === 'gold' ? (
              <GoldCoinIcon size={22} />
            ) : (
              <Crown size={20} aria-hidden="true" />
            )}
            <div>
              <h2>
                {tab === 'gold'
                  ? l('เพิ่ม / ลด Gold ผู้ใช้งาน', 'Add / Subtract User Gold')
                  : l(
                      'เพิ่ม / ลด วันสมาชิก Gold Member',
                      'Add / Subtract Gold Member Days',
                    )}
              </h2>
              <p>
                {l(
                  'กรอก Email ผู้ใช้แล้วกดค้นหา ตรวจสอบข้อมูลให้ถูกต้องก่อนกดยืนยัน',
                  'Enter user email, search, verify profile, and confirm.',
                )}
              </p>
            </div>
          </div>

          <form
            className="admin-tool-search"
            onSubmit={(e) => {
              e.preventDefault()
              void handleToolSearch()
            }}
          >
            <Search size={16} aria-hidden="true" />
            <input
              type="email"
              placeholder={l('กรอก Email ผู้ใช้งาน...', 'Enter user email...')}
              value={toolEmail}
              onChange={(e) => setToolEmail(e.target.value)}
            />
            <button
              type="submit"
              className="primary-action"
              disabled={toolSearching || !toolEmail.trim()}
            >
              {toolSearching
                ? l('กำลังค้นหา...', 'Searching...')
                : l('ค้นหา', 'Search')}
            </button>
          </form>

          {toolNotFound && (
            <div className="admin-alert is-error" role="alert">
              {l(
                `ไม่พบผู้ใช้งานอีเมล "${toolEmail}" ในระบบ`,
                `No user found for "${toolEmail}"`,
              )}
            </div>
          )}

          {message && (
            <div className="admin-alert is-ok" role="status">
              <CheckCircle2 size={16} aria-hidden="true" />
              {message}
            </div>
          )}
          {error && (
            <div className="admin-alert is-error" role="alert">
              {error}
            </div>
          )}

          {toolTarget && (
            <div className="admin-tool-body">
              <div className="admin-target-preview">
                <div className="admin-target-info">
                  <strong>{toolTarget.nickname}</strong>
                  <span>{toolTarget.email}</span>
                </div>
                <div className="admin-target-badges">
                  <span className="admin-pill gold-coin-pill">
                    <GoldCoinIcon size={14} />
                    {toolTarget.goldCoins.toLocaleString()} Gold
                  </span>
                  <span
                    className={`admin-pill ${effectivePlan(toolTarget, now) === 'gold' ? 'gold' : 'member'}`}
                  >
                    {effectivePlan(toolTarget, now) === 'gold'
                      ? 'Gold Member'
                      : 'Member'}
                  </span>
                </div>
                {toolTarget.goldExpiresAt && (
                  <small className="admin-target-exp">
                    {l(
                      `วันหมดอายุ Gold: ${formatDate(toolTarget.goldExpiresAt)}`,
                      `Gold expires: ${formatDate(toolTarget.goldExpiresAt)}`,
                    )}
                  </small>
                )}
              </div>

              {tab === 'gold' ? (
                <div className="admin-tool-controls">
                  <div className="admin-mode-pills">
                    {(
                      [
                        ['add', l('เพิ่ม Gold (+)', 'Add (+)'), Plus],
                        ['subtract', l('ลด Gold (-)', 'Subtract (-)'), Minus],
                        [
                          'set',
                          l('ตั้งค่ายอด (=)', 'Set (=)'),
                          SlidersHorizontal,
                        ],
                      ] as const
                    ).map(([m, label, Icon]) => (
                      <button
                        key={m}
                        type="button"
                        aria-pressed={goldMode === m}
                        className={`admin-mode-btn is-${m}`}
                        onClick={() => setGoldMode(m)}
                      >
                        <Icon size={14} aria-hidden="true" /> {label}
                      </button>
                    ))}
                  </div>

                  <label className="admin-tool-field">
                    <span>{l('จำนวน Gold', 'Gold Amount')}</span>
                    <input
                      type="number"
                      min={0}
                      max={1000000}
                      placeholder={l('เช่น 500', 'e.g. 500')}
                      value={goldAmount}
                      onChange={(e) => setGoldAmount(e.target.value)}
                    />
                  </label>

                  <button
                    type="button"
                    className="admin-tool-confirm"
                    disabled={
                      busyUid === toolTarget.uid || !goldAmount.trim()
                    }
                    onClick={() => {
                      const val = Number(goldAmount)
                      if (!Number.isFinite(val) || val < 0) return
                      const target = toolTarget
                      void runAction(
                        target.uid,
                        async () => {
                          const nextGold = await adjustUserGold({
                            uid: target.uid,
                            targetEmail: target.email,
                            currentGold: target.goldCoins,
                            mode: goldMode,
                            amount: val,
                          })
                          setToolTarget({ ...target, goldCoins: nextGold })
                          setGoldAmount('')
                        },
                        l(
                          `ยืนยันปรับ Gold (${goldMode === 'add' ? '+' : goldMode === 'subtract' ? '-' : '='}${val.toLocaleString()}) ให้ ${target.email} เรียบร้อยแล้ว`,
                          `Updated Gold (${goldMode} ${val.toLocaleString()}) for ${target.email}`,
                        ),
                      )
                    }}
                  >
                    <CheckCircle2 size={16} aria-hidden="true" />
                    {l('ยืนยันการปรับ Gold', 'Confirm Gold Update')}
                  </button>
                </div>
              ) : (
                <div className="admin-tool-controls">
                  <div className="admin-mode-pills">
                    <button
                      type="button"
                      aria-pressed={daysMode === 'add'}
                      className="admin-mode-btn is-add"
                      onClick={() => setDaysMode('add')}
                    >
                      <Plus size={14} aria-hidden="true" />{' '}
                      {l('เพิ่มวัน (+)', 'Add Days (+)')}
                    </button>
                    <button
                      type="button"
                      aria-pressed={daysMode === 'subtract'}
                      className="admin-mode-btn is-subtract"
                      onClick={() => setDaysMode('subtract')}
                    >
                      <Minus size={14} aria-hidden="true" />{' '}
                      {l('ลดวัน (-)', 'Subtract Days (-)')}
                    </button>
                  </div>

                  <label className="admin-tool-field">
                    <span>{l('จำนวนวัน', 'Number of Days')}</span>
                    <input
                      type="number"
                      min={1}
                      max={3650}
                      placeholder={l('เช่น 30', 'e.g. 30')}
                      value={daysAmount}
                      onChange={(e) => setDaysAmount(e.target.value)}
                    />
                  </label>

                  <div className="admin-day-presets">
                    {[7, 30, 60, 90, 365].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDaysAmount(String(d))}
                      >
                        {d === 365 ? l('1 ปี (365 วัน)', '1 Year (365d)') : `${d} ${l('วัน', 'd')}`}
                      </button>
                    ))}
                  </div>

                  <div className="admin-tool-confirm-row">
                    <button
                      type="button"
                      className="admin-tool-confirm"
                      disabled={
                        busyUid === toolTarget.uid ||
                        !daysAmount.trim() ||
                        Number(daysAmount) <= 0
                      }
                      onClick={() => {
                        const d = Number(daysAmount)
                        if (!Number.isFinite(d) || d <= 0) return
                        const target = toolTarget
                        void runAction(
                          target.uid,
                          async () => {
                            const updated = await adjustGoldDays(
                              target.uid,
                              daysMode,
                              d,
                              target.goldExpiresAt,
                              target.email,
                            )
                            setToolTarget({
                              ...target,
                              plan: updated.plan,
                              goldExpiresAt: updated.goldExpiresAt,
                            })
                            void queryClient.invalidateQueries({
                              queryKey: [
                                'user-email-profile',
                                target.email.trim().toLowerCase(),
                              ],
                            })
                          },
                          l(
                            `ยืนยัน${daysMode === 'add' ? 'เพิ่ม' : 'ลด'} Gold Member ${d} วันให้ ${target.email} เรียบร้อยแล้ว`,
                            `${daysMode === 'add' ? 'Added' : 'Subtracted'} ${d} Gold day(s) for ${target.email}`,
                          ),
                        )
                      }}
                    >
                      <CheckCircle2 size={16} aria-hidden="true" />
                      {l('ยืนยันการปรับวัน Gold', 'Confirm Gold Days')}
                    </button>

                    {effectivePlan(toolTarget, now) === 'gold' && (
                      <button
                        type="button"
                        className="btn-neutral"
                        disabled={busyUid === toolTarget.uid}
                        onClick={() => {
                          const target = toolTarget
                          void runAction(
                            target.uid,
                            async () => {
                              await revokeGold(target.uid, target.email)
                              setToolTarget({
                                ...target,
                                plan: 'member',
                                goldExpiresAt: null,
                              })
                              void queryClient.invalidateQueries({
                                queryKey: [
                                  'user-email-profile',
                                  target.email.trim().toLowerCase(),
                                ],
                              })
                            },
                            l(
                              `ถอดสิทธิ์ Gold Member ของ ${target.email} แล้ว`,
                              `Revoked Gold Member for ${target.email}`,
                            ),
                          )
                        }}
                      >
                        {l('ถอด Gold ทั้งหมด', 'Revoke Gold')}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      ) : tab === 'revenue' ? (
        <AdminRevenuePanel locale={locale} enabled={allowed && tab === 'revenue'} />
      ) : tab === 'logs' ? (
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
      ) : tab === 'support' ? (
        <section className="admin-support-section">
          <div className="admin-support-head">
            <h2>
              {l(
                'รายการแจ้งปัญหาชำระเงินจากลูกค้า',
                'Customer Payment Support Tickets',
              )}
            </h2>
            <p>
              {l(
                'ระบบดึงสถานะจริงจาก Stripe + ใบเสร็จ Firestore มาให้ครบเพื่อตรวจสอบและคืนเงินได้ทันที',
                'Live Stripe status & Firestore fulfillment diagnostics attached automatically for verification and refunds.',
              )}
            </p>
          </div>

          {supportQuery.isLoading ? (
            <p className="admin-empty">{l('กำลังโหลดรายการ…', 'Loading tickets…')}</p>
          ) : supportQuery.isError ? (
            <p className="form-error" role="alert">
              {l(
                'ไม่สามารถโหลดรายการแจ้งปัญหาได้ กรุณากดรีเฟรชอีกครั้ง',
                'Could not load payment support tickets. Please refresh.',
              )}
            </p>
          ) : loadedSupportTickets.length === 0 ? (
            <p className="admin-empty">
              {l('ยังไม่มีรายการแจ้งปัญหาชำระเงิน', 'No payment support tickets yet.')}
            </p>
          ) : (
            <div className="admin-support-list">
              {loadedSupportTickets.map((ticket) => {
                const needsRefundOrCredit =
                  ticket.moneyReceived && !ticket.firestoreFulfilled && !ticket.refunded
                const handleSetStatus = async (nextStatus: PaymentSupportStatus) => {
                  setBusyUid(ticket.id)
                  try {
                    await updatePaymentSupportStatus(ticket.id, nextStatus)
                    await Promise.all([
                      supportQuery.refetch(),
                      supportOpenCountQuery.refetch(),
                    ])
                    setMessage(
                      l(
                        `อัปเดตสถานะเคส ${ticket.ticketId} เรียบร้อย`,
                        `Updated ticket ${ticket.ticketId}`,
                      ),
                    )
                  } catch {
                    setError(l('อัปเดตสถานะไม่สำเร็จ', 'Failed to update ticket status'))
                  } finally {
                    setBusyUid(null)
                  }
                }
                return (
                  <article
                    key={ticket.id}
                    className={`admin-support-card is-${ticket.status} ${needsRefundOrCredit ? 'is-urgent' : ''}`}
                  >
                    <div className="admin-support-top">
                      <div>
                        <strong>{ticket.ticketId}</strong>
                        <span className={`admin-pill ${ticket.status === 'open' ? 'red' : ticket.status === 'refunded' ? 'gold' : 'green'}`}>
                          {ticket.status === 'open'
                            ? l('รอตรวจสอบ', 'Open')
                            : ticket.status === 'refunded'
                              ? l('คืนเงินแล้ว', 'Refunded')
                              : l('แก้ไขแล้ว', 'Resolved')}
                        </span>
                        <span className={`admin-pill ${ticket.livemode ? 'green' : 'gray'}`}>
                          {ticket.livemode ? 'LIVE' : 'TEST'}
                        </span>
                      </div>
                      <small>{formatDate(ticket.createdAtMs)}</small>
                    </div>

                    <div
                      className={`admin-support-diagnosis ${needsRefundOrCredit ? 'is-danger' : ticket.moneyReceived ? 'is-ok' : 'is-warn'}`}
                    >
                      {ticket.diagnosisTh}
                    </div>

                    <div className="admin-support-grid">
                      <div>
                        <small>{l('ลูกค้า', 'Customer')}</small>
                        <strong>{ticket.nickname}</strong>
                        <span>{ticket.email}</span>
                        <code>UID: {ticket.uid}</code>
                      </div>
                      <div>
                        <small>{l('สินค้า & ยอดเงิน', 'Product & Amount')}</small>
                        <strong>{ticket.productLabel || ticket.productId || '—'}</strong>
                        <span>
                          {l('ยอดสั่งซื้อ', 'Expected')}: ฿{ticket.amountExpectedThb.toLocaleString()} ·{' '}
                          {l('เงินเข้า Stripe จริง', 'Received')}:{' '}
                          <b>฿{ticket.amountReceivedThb.toLocaleString()}</b>
                        </span>
                        <span>
                          {l('เงินคืนแล้ว', 'Refunded')}: ฿{ticket.amountRefundedThb.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <small>{l('สถานะระบบ', 'System Status')}</small>
                        <span>
                          Stripe: <b>{ticket.stripeStatus}</b>
                        </span>
                        <span>
                          {l('เงินเข้าจริง', 'Money received')}:{' '}
                          <b>{ticket.moneyReceived ? 'YES ✅' : 'NO ❌'}</b>
                        </span>
                        <span>
                          {l('เติมของในแอพแล้ว', 'App fulfilled')}:{' '}
                          <b>{ticket.firestoreFulfilled ? 'YES ✅' : 'NO ❌'}</b>
                        </span>
                      </div>
                      <div>
                        <small>{l('เลขอ้างอิงสำหรับคืนเงิน', 'IDs & Bank Details')}</small>
                        <code>PI: {ticket.paymentIntentId || '—'}</code>
                        <code>CH: {ticket.chargeId || '—'}</code>
                        {ticket.cancellationReason && (
                          <span>
                            {l('เหตุผลยกเลิก', 'Cancel reason')}: {ticket.cancellationReason}
                          </span>
                        )}
                        {ticket.lastPaymentError && (
                          <span className="admin-support-err">
                            Error: {ticket.lastPaymentError}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="admin-support-actions">
                      {ticket.stripeDashboardUrl.startsWith(
                        'https://dashboard.stripe.com/',
                      ) && (
                        <a
                          href={ticket.stripeDashboardUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="admin-btn"
                        >
                          <ExternalLink size={14} aria-hidden="true" />
                          {l('เปิดดู / คืนเงินใน Stripe', 'Open in Stripe')}
                        </a>
                      )}
                      {ticket.status !== 'resolved' && (
                        <button
                          type="button"
                          className="admin-btn gold"
                          disabled={busyUid === ticket.id}
                          onClick={() => void handleSetStatus('resolved')}
                        >
                          <CheckCircle2 size={14} aria-hidden="true" />
                          {l('ทำเครื่องหมายแก้ไขแล้ว', 'Mark Resolved')}
                        </button>
                      )}
                      {ticket.status !== 'refunded' && (
                        <button
                          type="button"
                          className="admin-btn danger"
                          disabled={busyUid === ticket.id}
                          onClick={() => void handleSetStatus('refunded')}
                        >
                          {l('บันทึกว่าคืนเงินแล้ว', 'Mark Refunded')}
                        </button>
                      )}
                    </div>
                  </article>
                )
              })}
              {supportQuery.hasNextPage && (
                <div className="admin-load-more">
                  <button
                    type="button"
                    className="admin-btn"
                    disabled={supportQuery.isFetchingNextPage}
                    onClick={() => void supportQuery.fetchNextPage()}
                  >
                    {supportQuery.isFetchingNextPage
                      ? l('กำลังโหลดเพิ่ม…', 'Loading more…')
                      : l('โหลดรายการแจ้งปัญหาเพิ่ม', 'Load more tickets')}
                  </button>
                </div>
              )}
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
                    <GoldCoinIcon size={14} />{' '}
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

              <div className="admin-actions">
                <button
                  type="button"
                  className="primary-action"
                  disabled={busy}
                  style={{
                    padding: '7px 14px',
                    fontSize: 13,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                  onClick={() => {
                    setManagingUser(entry)
                    setManageGoldMode('add')
                    setManageGoldAmount('')
                    setManageDaysMode('add')
                    setManageDaysAmount('30')
                  }}
                >
                  <SlidersHorizontal size={14} aria-hidden="true" />
                  {l('จัดการ', 'Manage')}
                </button>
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
              : l('โหลดผู้ใช้เพิ่มเติม (+50)', 'Load more users (+50)')}
          </button>
        </div>
      )}
        </>
      )}

      {managingUser && (
        <Modal
          title={l('จัดการผู้ใช้งาน', 'Manage User')}
          wide
          onClose={() => setManagingUser(null)}
        >
          <div style={{ display: 'grid', gap: 18 }}>
            {/* User Header Summary */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                padding: '12px 14px',
                borderRadius: 14,
                background: 'var(--ui-bg)',
                border: '1px solid var(--ui-border)',
              }}
            >
              <div>
                <strong style={{ fontSize: 16, color: 'var(--navy)' }}>
                  {managingUser.nickname || managingUser.email || managingUser.uid}
                </strong>
                <div style={{ fontSize: 13, color: 'var(--ui-text-muted)' }}>
                  {managingUser.email || '—'}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span className="admin-pill gold-coin-pill">
                  <GoldCoinIcon size={14} />{' '}
                  {managingUser.goldCoins.toLocaleString()} Gold
                </span>
                <span
                  className={`admin-pill ${effectivePlan(managingUser, now) === 'gold' ? 'gold' : 'blue'}`}
                >
                  {effectivePlan(managingUser, now) === 'gold' ? (
                    <>
                      <Crown size={12} aria-hidden="true" /> Gold (
                      {daysLeft(managingUser.goldExpiresAt)} {l('วัน', 'd')})
                    </>
                  ) : (
                    'Member'
                  )}
                </span>
                {managingUser.blocked && (
                  <span className="admin-pill red">
                    <Ban size={12} aria-hidden="true" /> Blocked
                  </span>
                )}
              </div>
            </div>

            {/* Section 1: Add / Subtract / Set Gold */}
            <div className="admin-tool-controls" style={{ padding: 14, borderRadius: 14, border: '1px solid #e2e8f0' }}>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#92400e' }}>
                <GoldCoinIcon size={18} />
                {l('เพิ่ม / ลด Gold', 'Add / Subtract Gold')}
              </strong>
              <div className="admin-mode-pills">
                <button
                  type="button"
                  aria-pressed={manageGoldMode === 'add'}
                  className="admin-mode-btn is-add"
                  onClick={() => setManageGoldMode('add')}
                >
                  <Plus size={14} aria-hidden="true" /> {l('เพิ่ม (+)', 'Add (+)')}
                </button>
                <button
                  type="button"
                  aria-pressed={manageGoldMode === 'subtract'}
                  className="admin-mode-btn is-subtract"
                  onClick={() => setManageGoldMode('subtract')}
                >
                  <Minus size={14} aria-hidden="true" /> {l('ลด (-)', 'Subtract (-)')}
                </button>
                <button
                  type="button"
                  aria-pressed={manageGoldMode === 'set'}
                  className="admin-mode-btn is-set"
                  onClick={() => setManageGoldMode('set')}
                >
                  <SlidersHorizontal size={14} aria-hidden="true" /> {l('ตั้งค่า (=)', 'Set (=)')}
                </button>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  placeholder={l('ระบุจำนวน Gold...', 'Enter Gold amount...')}
                  value={manageGoldAmount}
                  onChange={(e) => setManageGoldAmount(e.target.value)}
                  style={{ flex: 1, minWidth: 160, padding: '9px 12px', borderRadius: 10, border: '1px solid #cbd5e1' }}
                />
                <button
                  type="button"
                  className="admin-tool-confirm"
                  disabled={
                    busyUid === managingUser.uid || !manageGoldAmount.trim()
                  }
                  onClick={() => {
                    const val = Number(manageGoldAmount)
                    if (!Number.isFinite(val) || val < 0) return
                    const target = managingUser
                    void runAction(
                      target.uid,
                      async () => {
                        const nextGold = await adjustUserGold({
                          uid: target.uid,
                          targetEmail: target.email,
                          currentGold: target.goldCoins,
                          mode: manageGoldMode,
                          amount: val,
                        })
                        setManagingUser({ ...target, goldCoins: nextGold })
                        setManageGoldAmount('')
                      },
                      l(
                        `ปรับ Gold ให้ ${target.email} เรียบร้อยแล้ว`,
                        `Updated Gold for ${target.email}`,
                      ),
                    )
                  }}
                >
                  <CheckCircle2 size={15} aria-hidden="true" />
                  {l('ยืนยันปรับ Gold', 'Confirm Gold')}
                </button>
              </div>
            </div>

            {/* Section 2: Add / Subtract Gold Member Days */}
            <div className="admin-tool-controls" style={{ padding: 14, borderRadius: 14, border: '1px solid #e2e8f0' }}>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#b45309' }}>
                <Crown size={16} aria-hidden="true" />
                {l('เพิ่ม / ลด วัน Gold Member', 'Add / Subtract Gold Member Days')}
              </strong>
              <div className="admin-mode-pills">
                <button
                  type="button"
                  aria-pressed={manageDaysMode === 'add'}
                  className="admin-mode-btn is-add"
                  onClick={() => setManageDaysMode('add')}
                >
                  <Plus size={14} aria-hidden="true" /> {l('เพิ่มวัน (+)', 'Add Days (+)')}
                </button>
                <button
                  type="button"
                  aria-pressed={manageDaysMode === 'subtract'}
                  className="admin-mode-btn is-subtract"
                  onClick={() => setManageDaysMode('subtract')}
                >
                  <Minus size={14} aria-hidden="true" /> {l('ลดวัน (-)', 'Subtract Days (-)')}
                </button>
              </div>
              <div className="admin-day-presets">
                {[7, 30, 60, 90, 365].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setManageDaysAmount(String(d))}
                  >
                    {d === 365 ? l('1 ปี', '1Y') : `${d} ${l('วัน', 'd')}`}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <input
                  type="number"
                  min={1}
                  max={3650}
                  value={manageDaysAmount}
                  onChange={(e) => setManageDaysAmount(e.target.value)}
                  style={{ flex: 1, minWidth: 140, padding: '9px 12px', borderRadius: 10, border: '1px solid #cbd5e1' }}
                />
                <button
                  type="button"
                  className="admin-tool-confirm"
                  disabled={
                    busyUid === managingUser.uid ||
                    !manageDaysAmount.trim() ||
                    Number(manageDaysAmount) <= 0
                  }
                  onClick={() => {
                    const d = Number(manageDaysAmount)
                    if (!Number.isFinite(d) || d <= 0) return
                    const target = managingUser
                    void runAction(
                      target.uid,
                      async () => {
                        const updated = await adjustGoldDays(
                          target.uid,
                          manageDaysMode,
                          d,
                          target.goldExpiresAt,
                          target.email,
                        )
                        setManagingUser({
                          ...target,
                          plan: updated.plan,
                          goldExpiresAt: updated.goldExpiresAt,
                        })
                        void queryClient.invalidateQueries({
                          queryKey: [
                            'user-email-profile',
                            target.email.trim().toLowerCase(),
                          ],
                        })
                      },
                      l(
                        `ปรับวัน Gold Member ให้ ${target.email} เรียบร้อยแล้ว`,
                        `Updated Gold Member days for ${target.email}`,
                      ),
                    )
                  }}
                >
                  <CheckCircle2 size={15} aria-hidden="true" />
                  {l('ยืนยันปรับวัน Gold', 'Confirm Days')}
                </button>
                {effectivePlan(managingUser, now) === 'gold' && (
                  <button
                    type="button"
                    className="btn-neutral"
                    disabled={busyUid === managingUser.uid}
                    onClick={() => {
                      const target = managingUser
                      void runAction(
                        target.uid,
                        async () => {
                          await revokeGold(target.uid, target.email)
                          setManagingUser({
                            ...target,
                            plan: 'member',
                            goldExpiresAt: null,
                          })
                          void queryClient.invalidateQueries({
                            queryKey: [
                              'user-email-profile',
                              target.email.trim().toLowerCase(),
                            ],
                          })
                        },
                        l(
                          `ยกเลิก Gold Member ของ ${target.email} แล้ว`,
                          `Revoked Gold Member for ${target.email}`,
                        ),
                      )
                    }}
                  >
                    {l('ยกเลิก Gold', 'Revoke Gold')}
                  </button>
                )}
              </div>
            </div>

            {/* Section 3: Block / Unblock & Delete */}
            {managingUser.uid !== ADMIN_UID && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                  padding: '12px 14px',
                  borderRadius: 14,
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                }}
              >
                <strong style={{ color: '#991b1b', fontSize: 13.5 }}>
                  {l('จัดการสิทธิ์และลบบัญชี', 'Account Restrictions & Delete')}
                </strong>
                <div className="admin-danger-group">
                  <button
                    type="button"
                    disabled={busyUid === managingUser.uid}
                    className={
                      managingUser.blocked ? 'btn-unblock' : 'btn-block'
                    }
                    onClick={() => {
                      const target = managingUser
                      const nextBlocked = !target.blocked
                      void runAction(
                        target.uid,
                        async () => {
                          await executeBlockToggle(target, nextBlocked)
                          setManagingUser({ ...target, blocked: nextBlocked })
                        },
                        nextBlocked
                          ? l(
                              `บล็อก ${target.email} แล้ว`,
                              `Blocked ${target.email}`,
                            )
                          : l(
                              `ปลดบล็อก ${target.email} แล้ว`,
                              `Unblocked ${target.email}`,
                            ),
                      )
                    }}
                  >
                    <Ban size={13} aria-hidden="true" />
                    {managingUser.blocked ? 'Unblock' : 'Block'}
                  </button>
                  <button
                    type="button"
                    disabled={busyUid === managingUser.uid}
                    className="btn-delete"
                    onClick={() => {
                      const target = managingUser
                      setManagingUser(null)
                      handleDelete(target)
                    }}
                  >
                    <Trash2 size={13} aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {confirmDeleteUser && (
        <Modal
          title={l('ยืนยันการลบบัญชีถาวร', 'Confirm Permanent Account Deletion')}
          onClose={() => setConfirmDeleteUser(null)}
        >
          <div style={{ display: 'grid', gap: 14 }}>
            <p style={{ margin: 0, color: 'var(--ui-text)', lineHeight: 1.55 }}>
              {l(
                `ต้องการลบบัญชีและข้อมูลทั้งหมดของ ${confirmDeleteUser.email || confirmDeleteUser.uid} ออกจากระบบถาวร (รวม Firebase Auth, ห้องที่สร้าง, งานส่วนตัว และคำเชิญ) หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้`,
                `Permanently delete ${confirmDeleteUser.email || confirmDeleteUser.uid} including Firebase Auth, owned rooms, tasks, and invites? This cannot be undone.`,
              )}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="secondary-action"
                onClick={() => setConfirmDeleteUser(null)}
              >
                {l('ยกเลิก', 'Cancel')}
              </button>
              <button
                type="button"
                className="btn-delete"
                disabled={busyUid === confirmDeleteUser.uid}
                onClick={() => {
                  const target = confirmDeleteUser
                  setConfirmDeleteUser(null)
                  void runAction(
                    target.uid,
                    () => executeCascadeDelete(target),
                    l(
                      'ลบบัญชีและข้อมูลทั้งหมดเรียบร้อยแล้ว',
                      'Account and all user data permanently deleted',
                    ),
                  )
                }}
              >
                <Trash2 size={14} aria-hidden="true" />
                {l('ยืนยันลบถาวร', 'Delete Permanently')}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
