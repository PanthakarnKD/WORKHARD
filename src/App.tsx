import { lazy, Suspense, useEffect, useRef, useState, type ReactNode, type TouchEvent } from 'react'
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  Users,
  Bell,
  Menu,
  X,
  Globe,
  PanelLeftClose,
  PanelLeftOpen,
  DoorOpen,
  UserRoundPlus,
  Database,
  LogOut,
  ClipboardList,
  UserRound,
  ListChecks,
  CalendarDays,
  ShieldCheck,
  Download,
  Share,
  Building2,
  Crown,
} from 'lucide-react'
import { useLocale, type MessageKey } from './locale'
import { useSidebarWidth } from './useSidebarWidth'
import TeamPanel from './TeamPanel'
import { useClickMotion } from './useClickMotion'
import { usePointerLight } from './usePointerLight'
import ProfileCard from './ProfileCard'
import LocalWorkspacePage from './LocalWorkspacePage'
import WelcomePage from './WelcomePage'
import { useLocalWorkspace } from './localWorkspace'
import { useAuth } from './authContext'
import MiniCalendar from './MiniCalendar'
import NotificationBell from './NotificationBell'
import LegalPage from './LegalPage'
import Modal from './Modal'
import AppSplashScreen from './AppSplashScreen'
import { usePwaInstall } from './usePwaInstall'
import { isAdminUid } from './lib/firebase/admin'

function hasSplashCompleted(): boolean {
  if (typeof window === 'undefined') return true
  try {
    return sessionStorage.getItem('workhard-splash-done') === '1'
  } catch {
    return true
  }
}

const MOBILE_TAB_PATHS = [
  '/dashboard',
  '/tasks/personal',
  '/rooms',
  '/tasks/assigned',
] as const

function getMobileTabIndex(pathname: string, teamOpen: boolean): number {
  if (teamOpen) return 4
  if (pathname === '/dashboard') return 0
  if (
    pathname === '/tasks/personal' ||
    pathname === '/tasks' ||
    (pathname.startsWith('/tasks/') && !pathname.startsWith('/tasks/assigned'))
  ) {
    return 1
  }
  if (pathname === '/rooms' || pathname.startsWith('/rooms/')) return 2
  if (pathname.startsWith('/tasks/assigned')) return 3
  return -1
}

function isInsideHorizontalScroller(
  target: EventTarget | null,
  stopAt: EventTarget | null,
): boolean {
  let node = target instanceof HTMLElement ? target : null
  while (node && node !== stopAt) {
    const tag = node.tagName
    if (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      node.dataset.noSwipe !== undefined ||
      node.classList.contains('v3d-viewport')
    ) {
      return true
    }
    const style = window.getComputedStyle(node)
    if (
      (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
      node.scrollWidth > node.clientWidth + 8
    ) {
      return true
    }
    node = node.parentElement
  }
  return false
}

const WorkspacePage = lazy(() => import('./WorkspacePage'))
const FirebasePage = lazy(() => import('./FirebasePage'))
const DemoAdminPage = lazy(() => import('./DemoAdminPage'))
const RoomPage = lazy(() => import('./RoomPage'))
const TrackingPage = lazy(() => import('./tracking/TrackingPage'))
const AssignedTasksPage = lazy(() => import('./tracking/AssignedTasksPage'))
const AdminPage = lazy(() => import('./AdminPage'))
const GoldStoreModal = lazy(() => import('./GoldStoreModal'))
const FirstLoginSetupModal = lazy(() => import('./FirstLoginSetupModal'))
const navigation = [
  {
    label: 'dashboard',
    path: '/dashboard',
    icon: LayoutDashboard,
    color: 'blue',
  },
  { label: 'tasks', path: '/tasks', icon: ListTodo, color: 'coral' },
  { label: 'projects', path: '/projects', icon: FolderKanban, color: 'yellow' },
  { label: 'members', path: '/members', icon: Users, color: 'green' },
  { label: 'rooms', path: '/rooms', icon: DoorOpen, color: 'yellow' },
  { label: 'friends', path: '/friends', icon: UserRoundPlus, color: 'green' },
  { label: 'notifications', path: '/notifications', icon: Bell, color: 'blue' },
  { label: 'database', path: '/database', icon: Database, color: 'blue' },
  {
    label: 'demoAdmin',
    path: '/admin-preview',
    icon: ClipboardList,
    color: 'yellow',
  },
] as const satisfies readonly {
  label: MessageKey
  path: string
  icon: typeof Bell
  color: string
}[]

const sidebarNavigation = navigation.filter(({ label }) =>
  ['dashboard', 'tasks', 'rooms'].includes(label),
)

function consumeEnterAnimFlag() {
  try {
    if (sessionStorage.getItem('workhard-enter-anim') === '1') {
      sessionStorage.removeItem('workhard-enter-anim')
      return true
    }
  } catch {
    // ignore storage errors
  }
  return false
}

function WorkspaceShellWrap({
  onClickCapture,
  exiting = false,
  children,
}: {
  onClickCapture: (event: React.MouseEvent<HTMLDivElement>) => void
  exiting?: boolean
  children: ReactNode
}) {
  const [entering, setEntering] = useState(consumeEnterAnimFlag)
  useEffect(() => {
    if (!entering) return
    const timer = window.setTimeout(() => setEntering(false), 1300)
    return () => window.clearTimeout(timer)
  }, [entering])
  return (
    <div
      className={`app-shell ${entering ? 'app-entering' : ''} ${exiting ? 'app-exiting' : ''}`}
      onClickCapture={onClickCapture}
    >
      {children}
    </div>
  )
}

function GoldBalancePill({
  coins,
  locale,
  onClick,
}: {
  coins: number
  locale: 'th' | 'en'
  onClick: () => void
}) {
  const [displayCoins, setDisplayCoins] = useState(coins)
  const [gainPop, setGainPop] = useState<{ id: number; amount: number } | null>(
    null,
  )
  const prevCoinsRef = useRef(coins)
  const animRef = useRef<number | null>(null)

  useEffect(() => {
    const from = prevCoinsRef.current
    const to = coins
    prevCoinsRef.current = to
    if (from === to) return

    const delta = to - from
    let popTimer: number | null = null
    if (delta > 0) {
      const id = Date.now()
      const showTimer = window.setTimeout(() => {
        setGainPop({ id, amount: delta })
      }, 0)
      popTimer = window.setTimeout(() => {
        setGainPop((cur) => (cur?.id === id ? null : cur))
      }, 1500)
      void showTimer
    }

    const duration = 720
    const startTime = performance.now()
    if (animRef.current !== null) cancelAnimationFrame(animRef.current)
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      const nextVal = Math.round(from + (to - from) * eased)
      setDisplayCoins(nextVal)
      if (progress < 1) {
        animRef.current = requestAnimationFrame(tick)
      } else {
        animRef.current = null
      }
    }
    animRef.current = requestAnimationFrame(tick)

    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current)
      if (popTimer !== null) window.clearTimeout(popTimer)
    }
  }, [coins])

  // Replay rolling coin counter + floating "+Gold" pop right after Gold Store modal shrinks away
  useEffect(() => {
    const onCelebrate = (event: Event) => {
      const amount = Number((event as CustomEvent<{ amount?: number }>).detail?.amount ?? 0)
      if (!Number.isFinite(amount) || amount <= 0) return
      const to = prevCoinsRef.current
      const from = Math.max(0, to - amount)
      const id = Date.now()
      setGainPop({ id, amount })
      window.setTimeout(() => {
        setGainPop((cur) => (cur?.id === id ? null : cur))
      }, 1900)
      const duration = 900
      const startTime = performance.now()
      if (animRef.current !== null) cancelAnimationFrame(animRef.current)
      const tick = (now: number) => {
        const progress = Math.min(1, (now - startTime) / duration)
        const eased = 1 - Math.pow(1 - progress, 3)
        setDisplayCoins(Math.round(from + (to - from) * eased))
        if (progress < 1) {
          animRef.current = requestAnimationFrame(tick)
        } else {
          animRef.current = null
        }
      }
      animRef.current = requestAnimationFrame(tick)
    }
    window.addEventListener('workhard:gold-celebrate', onCelebrate)
    return () => window.removeEventListener('workhard:gold-celebrate', onCelebrate)
  }, [])

  return (
    <div className="topbar-gold-wrap">
      <button
        type="button"
        className={`topbar-gold-pill ${gainPop ? 'is-gaining' : ''}`}
        onClick={onClick}
        aria-label={
          locale === 'th'
            ? 'เติม Gold และซื้อ Gold Member'
            : 'Top up Gold & Gold Member'
        }
        title={
          locale === 'th'
            ? 'คลิกเพื่อเติม Gold หรือซื้อ Gold Member'
            : 'Click to top up Gold or buy Gold Member'
        }
      >
        <svg
          className="gold-coin-3d"
          width="20"
          height="20"
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="gcRim" x1="2" y1="2" x2="26" y2="26">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="45%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
            <radialGradient id="gcFace" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fffbeb" />
              <stop offset="32%" stopColor="#fde047" />
              <stop offset="72%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </radialGradient>
          </defs>
          <ellipse cx="14" cy="15.4" rx="11.5" ry="11.2" fill="#92400e" />
          <circle
            cx="14"
            cy="13.5"
            r="11.5"
            fill="url(#gcRim)"
            stroke="#78350f"
            strokeWidth="0.7"
          />
          <circle
            cx="14"
            cy="13.5"
            r="9.2"
            fill="url(#gcFace)"
            stroke="#fef08a"
            strokeWidth="0.9"
          />
          <ellipse
            cx="10.8"
            cy="9.2"
            rx="3.4"
            ry="1.7"
            transform="rotate(-28 10.8 9.2)"
            fill="#ffffff"
            opacity="0.65"
          />
          <path
            d="M14 7.8L15.45 11.1L19 11.45L16.3 13.8L17.1 17.3L14 15.45L10.9 17.3L11.7 13.8L9 11.45L12.55 11.1L14 7.8Z"
            fill="#b45309"
            opacity="0.85"
          />
          <path
            d="M14 8.3L15.2 11.1L18.2 11.4L15.9 13.4L16.6 16.4L14 14.8L11.4 16.4L12.1 13.4L9.8 11.4L12.8 11.1L14 8.3Z"
            fill="#fef08a"
          />
        </svg>
        <strong>{displayCoins.toLocaleString()}</strong>
        <span>Gold</span>
        <span className="topbar-gold-plus" aria-hidden="true">
          +
        </span>
      </button>
      {gainPop && (
        <span key={gainPop.id} className="gold-gain-float" aria-hidden="true">
          <span className="gold-gain-coin">🪙</span>+{gainPop.amount.toLocaleString()} Gold
        </span>
      )}
    </div>
  )
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [resizing, setResizing] = useState(false)
  const [isMobile, setIsMobile] = useState(
    () =>
      typeof window !== 'undefined' &&
      (window.matchMedia
        ? window.matchMedia('(max-width: 768px)').matches
        : window.innerWidth <= 768),
  )
  const [isDesktopWide, setIsDesktopWide] = useState(
    () =>
      typeof window !== 'undefined' &&
      (window.matchMedia
        ? window.matchMedia('(min-width: 1200px)').matches
        : window.innerWidth >= 1200),
  )
  const [teamOpen, setTeamOpen] = useState(() => window.innerWidth >= 1200)
  const effectiveTeamOpen = isDesktopWide || teamOpen
  const { data, cloudLoaded, blocked } = useLocalWorkspace()
  const [roomsOpen, setRoomsOpen] = useState(() => data.rooms.length > 0)
  const [calendarPath, setCalendarPath] = useState<string | null>(null)
  const [goldStoreOpen, setGoldStoreOpen] = useState(false)
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [appExiting, setAppExiting] = useState(false)
  const [iosInstallOpen, setIosInstallOpen] = useState(false)
  const [splashDone, setSplashDone] = useState(hasSplashCompleted)
  const [swipeDir, setSwipeDir] = useState<'left' | 'right' | null>(null)
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(
    null,
  )
  const pwa = usePwaInstall()
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(max-width: 768px)')
    const mqDesk = window.matchMedia('(min-width: 1200px)')
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    const onDeskChange = (e: MediaQueryListEvent) => setIsDesktopWide(e.matches)
    mq.addEventListener('change', onChange)
    mqDesk.addEventListener('change', onDeskChange)
    return () => {
      mq.removeEventListener('change', onChange)
      mqDesk.removeEventListener('change', onDeskChange)
    }
  }, [])
  const { user, loading: authLoading, configured, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const clickMotion = useClickMotion()
  usePointerLight()
  const sidebar = useSidebarWidth()
  const { locale, setLocale, t } = useLocale()
  const calendarOpen = calendarPath === location.pathname
  const setCalendarOpen = (open: boolean) =>
    setCalendarPath(open ? location.pathname : null)

  const handleSwipeStart = (event: TouchEvent<HTMLElement>) => {
    if (!isMobile || menuOpen || event.touches.length !== 1) return
    if (document.querySelector('.modal-overlay')) return
    if (isInsideHorizontalScroller(event.target, event.currentTarget)) return
    const touch = event.touches[0]
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
    }
  }

  const handleSwipeEnd = (event: TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current
    touchStartRef.current = null
    if (!start || !isMobile || menuOpen || event.changedTouches.length !== 1)
      return
    const touch = event.changedTouches[0]
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    const dt = Date.now() - start.time
    if (dt > 600 || Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.45) {
      return
    }
    if (teamOpen) {
      if (dx > 0) setTeamOpen(false)
      return
    }
    const idx = getMobileTabIndex(location.pathname, false)
    if (idx < 0) return
    if (dx < 0 && idx < 4) {
      const nextIdx = idx + 1
      if (nextIdx === 4) {
        setTeamOpen(true)
      } else {
        setSwipeDir('left')
        navigate(MOBILE_TAB_PATHS[nextIdx])
      }
    } else if (dx > 0 && idx > 0) {
      setSwipeDir('right')
      navigate(MOBILE_TAB_PATHS[idx - 1])
    }
  }
  if (location.pathname === '/privacy') return <LegalPage kind="privacy" />
  if (location.pathname === '/terms') return <LegalPage kind="terms" />
  if (configured && authLoading)
    return (
      <div
        className="content"
        role="status"
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          fontWeight: 700,
          color: '#2c4469',
        }}
      >
        {t('loading')}
      </div>
    )
  if (configured && user && user.emailVerified && !splashDone) {
    // Preserve invite link query params so already-signed-in users land on /rooms?invites=1
    const params = new URLSearchParams(location.search)
    if (params.get('invite') === '1' || params.get('room')) {
      try {
        sessionStorage.setItem('workhard-pending-invite', '1')
      } catch {
        // ignore
      }
    }
    return (
      <AppSplashScreen
        user={user}
        onComplete={() => {
          try {
            sessionStorage.setItem('workhard-splash-done', '1')
          } catch {
            // ignore storage errors
          }
          setSplashDone(true)
          let hasInvite: boolean
          try {
            hasInvite = Boolean(
              sessionStorage.getItem('workhard-pending-invite'),
            )
          } catch {
            hasInvite = false
          }
          if (hasInvite) {
            navigate('/rooms?invites=1', { replace: true })
          } else if (
            location.pathname === '/' ||
            location.pathname === '/welcome'
          ) {
            navigate('/dashboard', { replace: true })
          }
        }}
      />
    )
  }
  if (location.pathname === '/' || location.pathname === '/welcome')
    return <WelcomePage />
  if (configured && (!user || !user.emailVerified))
    return <Navigate to="/welcome" replace />
  if (configured && user && blocked) {
    return (
      <div
        className="content"
        role="alert"
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            maxWidth: 420,
            padding: '28px 24px',
            borderRadius: 20,
            background: '#ffffff',
            border: '1px solid #fecaca',
            boxShadow: '0 12px 32px rgba(15,23,42,0.08)',
          }}
        >
          <h1 style={{ margin: '0 0 8px', color: '#991b1b', fontSize: 22 }}>
            {locale === 'th' ? 'บัญชีถูกระงับการใช้งาน' : 'Account Suspended'}
          </h1>
          <p style={{ margin: '0 0 18px', color: '#475569', fontSize: 14 }}>
            {locale === 'th'
              ? 'บัญชีนี้ถูกระงับโดยผู้ดูแลระบบ กรุณาติดต่อฝ่ายสนับสนุนหากคุณเชื่อว่าเป็นข้อผิดพลาด'
              : 'This account has been suspended by an administrator. Please contact support if you believe this is an error.'}
          </p>
          <button
            type="button"
            className="primary-action"
            onClick={() => void signOut().then(() => navigate('/welcome'))}
          >
            {t('signOut')}
          </button>
        </div>
      </div>
    )
  }
  return (
    <WorkspaceShellWrap onClickCapture={clickMotion} exiting={appExiting}>
        {menuOpen && (
          <button
            className="backdrop"
            aria-label={t('closeNavigation')}
            onClick={() => setMenuOpen(false)}
          />
        )}
        <aside
          className={`sidebar ${menuOpen ? 'open' : ''} ${sidebar.collapsed ? 'collapsed' : ''} ${resizing ? 'resizing' : ''}`}
          style={{ width: sidebar.width }}
        >
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span className="brand-name">
              <strong>WORKHARD</strong>
              <small>by pasework</small>
            </span>
            <button
              className="close-menu"
              onClick={() => setMenuOpen(false)}
              aria-label={t('closeNavigation')}
            >
              <X size={20} />
            </button>
          </div>
          <ProfileCard />
          <div className="nav-caption">{t('workspace')}</div>
          <nav aria-label={t('navigation')}>
            {sidebarNavigation.map(({ label, path, icon: NavIcon, color }) =>
              label === 'tasks' ? (
                <div className="task-nav-links" key={path}>
                  {(
                    [
                      {
                        label: 'personalTasks',
                        path: '/tasks/personal',
                        icon: UserRound,
                        color: 'ios-coral',
                      },
                      {
                        label: 'assignedTasks',
                        path: '/tasks/assigned',
                        icon: ListChecks,
                        color: 'ios-green',
                      },
                    ] as const
                  ).map(({ label, path, icon: Icon, color }) => (
                    <NavLink
                      key={path}
                      to={path}
                      className={({ isActive }) =>
                        isActive ||
                        (label === 'personalTasks' &&
                          location.pathname.startsWith('/tasks/') &&
                          !location.pathname.startsWith('/tasks/assigned')) ||
                        (label === 'personalTasks' &&
                          location.pathname === '/tasks')
                          ? 'active'
                          : ''
                      }
                      aria-label={t(label)}
                      title={t(label)}
                      onClick={() => setMenuOpen(false)}
                    >
                      <span className={`nav-icon ios-app-icon ${color}`}>
                        <Icon size={18} strokeWidth={2.3} />
                      </span>
                      <span>{t(label)}</span>
                    </NavLink>
                  ))}
                </div>
              ) : label === 'rooms' ? (
                <div className="work-zone-nav" key={path}>
                  <NavLink
                    to={path}
                    end={false}
                    className={({ isActive }) => (isActive ? 'active' : '')}
                    aria-label={t('workZone')}
                    aria-expanded={roomsOpen}
                    onClick={() => {
                      if (sidebar.collapsed) sidebar.toggle()
                      setRoomsOpen(!roomsOpen)
                    }}
                  >
                    <span className="nav-icon ios-app-icon ios-gold">
                      <Building2 size={18} strokeWidth={2.3} />
                    </span>
                    <span>{t('workZone')}</span>
                    <span
                      className={
                        'zone-chevron ' + (roomsOpen ? 'expanded' : '')
                      }
                    >
                      ⌄
                    </span>
                  </NavLink>
                  <div
                    className={
                      'zone-dropdown ' +
                      (roomsOpen && !sidebar.collapsed ? 'expanded' : '')
                    }
                    inert={!roomsOpen || sidebar.collapsed}
                    aria-hidden={!roomsOpen || sidebar.collapsed}
                  >
                    <div>
                      {data.rooms.map((room) => (
                        <NavLink
                          key={room.id}
                          to={'/rooms/' + room.id}
                          className={({ isActive }) =>
                            `zone-room-link ${isActive ? 'active' : ''} ${room.deletedAt ? 'is-pending-delete' : ''}`
                          }
                          onClick={() => setMenuOpen(false)}
                        >
                          <span
                            className={`zone-room-badge ${room.tier === 'premium' ? 'is-premium' : ''}`}
                            aria-hidden="true"
                          >
                            {room.tier === 'premium' ? (
                              <Crown size={11} strokeWidth={2.4} />
                            ) : (
                              <Building2 size={11} strokeWidth={2.3} />
                            )}
                          </span>
                          <span>{room.name}</span>
                        </NavLink>
                      ))}
                      <Link
                        to="/rooms?create=1"
                        className="zone-create-link"
                        onClick={() => setMenuOpen(false)}
                      >
                        ＋ {t('createRoom')}
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <NavLink
                  key={path}
                  to={path}
                  end
                  aria-label={t(label)}
                  title={t(label)}
                  onClick={() => setMenuOpen(false)}
                >
                  <span className={`nav-icon ios-app-icon ios-${color}`}>
                    <NavIcon size={18} strokeWidth={2.3} />
                  </span>
                  <span>{t(label)}</span>
                </NavLink>
              ),
            )}
            {isAdminUid(user?.uid) && (
              <NavLink
                to="/admin"
                end
                aria-label="Admin"
                title="Admin"
                onClick={() => setMenuOpen(false)}
              >
                <span className="nav-icon ios-app-icon ios-purple">
                  <ShieldCheck size={18} strokeWidth={2.3} />
                </span>
                <span>Admin</span>
              </NavLink>
            )}
          </nav>
          <div className="sidebar-bottom-actions">
            <button
              className="sidebar-toggle"
              onClick={sidebar.toggle}
              aria-label={t(
                sidebar.collapsed ? 'expandSidebar' : 'collapseSidebar',
              )}
              title={t(sidebar.collapsed ? 'expandSidebar' : 'collapseSidebar')}
            >
              {sidebar.collapsed ? (
                <PanelLeftOpen size={19} />
              ) : (
                <PanelLeftClose size={19} />
              )}
              <span>
                {t(sidebar.collapsed ? 'expandSidebar' : 'collapseSidebar')}
              </span>
            </button>
            <button
              className="mobile-sidebar-close"
              onClick={() => setMenuOpen(false)}
            >
              <X size={18} /> {t('closeNavigation')}
            </button>
          </div>
          <div className="sidebar-footer">
            <span className="footer-dots" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>{' '}
            WORKHARD
          </div>
          <div
            className="sidebar-resizer"
            role="separator"
            aria-orientation="vertical"
            aria-label={t('resizeSidebar')}
            aria-valuemin={sidebar.min}
            aria-valuemax={sidebar.max}
            aria-valuenow={sidebar.width}
            tabIndex={0}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId)
              setResizing(true)
            }}
            onLostPointerCapture={() => setResizing(false)}
            onPointerMove={sidebar.onPointerMove}
            onKeyDown={sidebar.onKeyDown}
            onDoubleClick={sidebar.toggle}
          />
        </aside>
        <main
          className="main-area"
          onTouchStart={handleSwipeStart}
          onTouchEnd={handleSwipeEnd}
        >
          <header className="topbar">
            <button
              className="menu-button"
              onClick={() => setMenuOpen(true)}
              aria-label={t('openNavigation')}
            >
              <Menu size={21} />
            </button>
            <div className="topbar-title topbar-brand-banner">
              <div className="topbar-brand-top">
                <span className="topbar-tagline-dot" aria-hidden="true" />
                <strong className="topbar-brand-heading">Office Online</strong>
                <em className="topbar-brand-italic">
                  {locale === 'th'
                    ? 'รวมทีม วางแผน ปิดโปรเจกต์'
                    : 'Align · Plan · Ship'}
                </em>
              </div>
              <span className="topbar-brand-sub">
                {locale === 'th'
                  ? '— จัดการงานได้ครบจบแบบมือโปร'
                  : '— All-in-one pro workflow management'}
              </span>
            </div>
            <div className="topbar-actions">
              <GoldBalancePill
                key={user?.uid ?? 'guest'}
                coins={data.goldCoins}
                locale={locale}
                onClick={() => setGoldStoreOpen(true)}
              />
              {(pwa.canPrompt || pwa.iosGuideAvailable) && (
                <button
                  type="button"
                  className="icon-button pwa-install-btn"
                  onClick={() => {
                    if (pwa.canPrompt) {
                      void pwa.promptInstall()
                    } else {
                      setIosInstallOpen(true)
                    }
                  }}
                  aria-label={locale === 'th' ? 'ติดตั้งแอป' : 'Install App'}
                  title={
                    locale === 'th'
                      ? 'ติดตั้งแอปลงหน้าจอโฮม'
                      : 'Install app to home screen'
                  }
                >
                  <Download size={18} />
                </button>
              )}
              <NotificationBell onOpenFriends={() => setTeamOpen(true)} />
              {!isMobile && location.pathname !== '/dashboard' && (
                <div className="topbar-calendar-wrap">
                  <button
                    className="icon-button"
                    aria-expanded={calendarOpen}
                    aria-label={locale === 'th' ? 'ปฏิทินย่อ' : 'Mini calendar'}
                    title={locale === 'th' ? 'ปฏิทินย่อ' : 'Mini calendar'}
                    onClick={() => setCalendarOpen(!calendarOpen)}
                  >
                    <CalendarDays size={19} />
                  </button>
                  {calendarOpen && (
                    <div className="topbar-calendar-popover">
                      <MiniCalendar
                        compact
                        onNavigate={() => setCalendarOpen(false)}
                      />
                    </div>
                  )}
                </div>
              )}
              {user ? (
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => setSignOutConfirmOpen(true)}
                  aria-label={t('signOut')}
                  title={t('signOut')}
                >
                  <LogOut size={18} />
                </button>
              ) : (
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => setSignOutConfirmOpen(true)}
                  aria-label={t('exitDemo')}
                  title={t('exitDemo')}
                >
                  <LogOut size={18} />
                </button>
              )}
              <div
                className="language-switch"
                role="group"
                aria-label={t('language')}
              >
                <Globe size={17} aria-hidden="true" />
                <span className={`lang-pill-track is-${locale}`}>
                  <span className="lang-pill-thumb" aria-hidden="true" />
                  <button
                    lang="th"
                    aria-pressed={locale === 'th'}
                    onClick={() => setLocale('th')}
                  >
                    ไทย
                  </button>
                  <button
                    lang="en"
                    aria-pressed={locale === 'en'}
                    onClick={() => setLocale('en')}
                  >
                    EN
                  </button>
                </span>
              </div>
              {!isDesktopWide && (
                <button
                  className="icon-button team-toggle"
                  onClick={() => setTeamOpen(!teamOpen)}
                  aria-expanded={effectiveTeamOpen}
                  aria-label={t(effectiveTeamOpen ? 'hideTeam' : 'showTeam')}
                  title={t(effectiveTeamOpen ? 'hideTeam' : 'showTeam')}
                >
                  <Users size={20} />
                </button>
              )}
            </div>
          </header>
          <div
            key={location.pathname + location.search}
            className={`route-motion ${swipeDir ? `swipe-${swipeDir}` : ''}`}
          >
            <Suspense
              fallback={
                <div className="content" role="status">
                  {t('loading')}
                </div>
              }
            >
              <Routes>
                <Route path="/rooms/:roomId" element={<RoomPage />} />
                <Route path="/tasks/personal" element={<TrackingPage />} />
                <Route path="/tasks/assigned" element={<AssignedTasksPage />} />
                <Route path="/tasks/:taskId" element={<TrackingPage />} />
                <Route path="/admin" element={<AdminPage />} />
                {navigation.map(({ label, path, color }) => (
                  <Route
                    key={path}
                    path={path}
                    element={
                      label === 'tasks' ? (
                        <TrackingPage />
                      ) : label === 'demoAdmin' ? (
                        isAdminUid(user?.uid) ? (
                          <DemoAdminPage />
                        ) : (
                          <Navigate to="/dashboard" replace />
                        )
                      ) : label === 'database' ? (
                        isAdminUid(user?.uid) ? (
                          <FirebasePage />
                        ) : (
                          <Navigate to="/dashboard" replace />
                        )
                      ) : label === 'rooms' || label === 'friends' ? (
                        <LocalWorkspacePage section={label} />
                      ) : (
                        <WorkspacePage section={label} color={color} />
                      )
                    }
                  />
                ))}
                <Route
                  path="*"
                  element={
                    <div className="content">
                      <h1>{t('notFound')}</h1>
                      <NavLink to="/dashboard">{t('returnHome')}</NavLink>
                    </div>
                  }
                />
              </Routes>
            </Suspense>
          </div>
        </main>
        {isMobile && teamOpen && (
          <button
            type="button"
            className="mobile-team-backdrop"
            aria-label={t('hideTeam')}
            onClick={() => setTeamOpen(false)}
          />
        )}
        <div
          className={`team-drawer ${effectiveTeamOpen ? 'visible' : ''} ${isDesktopWide ? 'is-pinned-desktop' : ''}`}
          aria-hidden={!effectiveTeamOpen}
          inert={!effectiveTeamOpen}
          onTouchStart={handleSwipeStart}
          onTouchEnd={handleSwipeEnd}
        >
          <TeamPanel
            onClose={() => setTeamOpen(false)}
            closable={!isDesktopWide}
          />
        </div>
        {isMobile && (
          <nav
            className="mobile-bottom-nav"
            aria-label={locale === 'th' ? 'เมนูหลักมือถือ' : 'Mobile navigation'}
          >
            <NavLink
              to="/dashboard"
              end
              className={({ isActive }) =>
                `mobile-tab ${isActive && !teamOpen ? 'is-active' : ''}`
              }
              onClick={() => {
                setSwipeDir(null)
                setTeamOpen(false)
                setMenuOpen(false)
              }}
            >
              <LayoutDashboard size={20} aria-hidden="true" />
              <span>Dashboard</span>
            </NavLink>
            <NavLink
              to="/tasks/personal"
              className={({ isActive }) =>
                `mobile-tab ${
                  (isActive ||
                    location.pathname === '/tasks' ||
                    (location.pathname.startsWith('/tasks/') &&
                      !location.pathname.startsWith('/tasks/assigned'))) &&
                  !teamOpen
                    ? 'is-active'
                    : ''
                }`
              }
              onClick={() => {
                setSwipeDir(null)
                setTeamOpen(false)
                setMenuOpen(false)
              }}
            >
              <UserRound size={20} aria-hidden="true" />
              <span>{locale === 'th' ? 'ส่วนตัว' : 'Personal'}</span>
            </NavLink>
            <NavLink
              to="/rooms"
              className={({ isActive }) =>
                `mobile-tab mobile-tab-center ${
                  (isActive || location.pathname.startsWith('/rooms/')) &&
                  !teamOpen
                    ? 'is-active'
                    : ''
                }`
              }
              onClick={() => {
                setSwipeDir(null)
                setTeamOpen(false)
                setMenuOpen(false)
              }}
            >
              <Building2 size={23} strokeWidth={2.2} aria-hidden="true" />
              <span>Work zone</span>
            </NavLink>
            <NavLink
              to="/tasks/assigned"
              className={({ isActive }) =>
                `mobile-tab ${isActive && !teamOpen ? 'is-active' : ''}`
              }
              onClick={() => {
                setSwipeDir(null)
                setTeamOpen(false)
                setMenuOpen(false)
              }}
            >
              <ListChecks size={20} aria-hidden="true" />
              <span>{locale === 'th' ? 'รับงาน' : 'Assigned'}</span>
            </NavLink>
            <button
              type="button"
              className={`mobile-tab ${teamOpen ? 'is-active' : ''}`}
              aria-expanded={teamOpen}
              onClick={() => {
                setSwipeDir(null)
                setMenuOpen(false)
                setTeamOpen((prev) => !prev)
              }}
            >
              <Users size={20} aria-hidden="true" />
              <span>{t('friends')}</span>
            </button>
          </nav>
        )}
        {goldStoreOpen && (
          <Suspense fallback={null}>
            <GoldStoreModal onClose={() => setGoldStoreOpen(false)} />
          </Suspense>
        )}
        {cloudLoaded &&
          configured &&
          user &&
          user.emailVerified &&
          !data.profileSetupDone && (
            <Suspense fallback={null}>
              <FirstLoginSetupModal />
            </Suspense>
          )}
        {iosInstallOpen && (
          <Modal
            title={
              locale === 'th'
                ? 'ติดตั้งแอป WORKHARD บน iPhone / iPad'
                : 'Install WORKHARD on iPhone / iPad'
            }
            onClose={() => setIosInstallOpen(false)}
          >
            <div style={{ display: 'grid', gap: 14, color: '#334155', lineHeight: 1.6 }}>
              <p style={{ margin: 0 }}>
                {locale === 'th'
                  ? 'ติดตั้งเป็นแอปเต็มหน้าจอเหมือนแอปจาก App Store ได้ใน 2 ขั้นตอน:'
                  : 'Install as a full-screen native-like app in 2 quick steps:'}
              </p>
              <ol style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 8 }}>
                <li>
                  {locale === 'th' ? (
                    <>
                      แตะปุ่มแชร์ <Share size={15} style={{ verticalAlign: 'middle' }} /> ด้านล่างของ Safari
                    </>
                  ) : (
                    <>
                      Tap the Share icon <Share size={15} style={{ verticalAlign: 'middle' }} /> at the bottom of Safari
                    </>
                  )}
                </li>
                <li>
                  {locale === 'th'
                    ? 'เลื่อนลงแล้วเลือก "เพิ่มไปยังหน้าจอโฮม" (Add to Home Screen)'
                    : 'Scroll down and tap "Add to Home Screen"'}
                </li>
              </ol>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="primary-action"
                  onClick={() => setIosInstallOpen(false)}
                >
                  {locale === 'th' ? 'เข้าใจแล้ว' : 'Got it'}
                </button>
              </div>
            </div>
          </Modal>
        )}
        {signOutConfirmOpen && (
          <Modal
            title={
              locale === 'th' ? 'ยืนยันการออกจากระบบ' : 'Confirm Sign Out'
            }
            onClose={() => {
              if (!signingOut) setSignOutConfirmOpen(false)
            }}
          >
            <div style={{ display: 'grid', gap: 16 }}>
              <p style={{ margin: 0, color: '#475569', lineHeight: 1.6 }}>
                {locale === 'th'
                  ? 'คุณต้องการออกจากระบบใช่หรือไม่?'
                  : 'Are you sure you want to sign out of your account?'}
                {user?.email ? (
                  <span
                    style={{
                      display: 'block',
                      marginTop: 6,
                      fontWeight: 600,
                      color: '#1e293b',
                      wordBreak: 'break-all',
                    }}
                  >
                    {user.email}
                  </span>
                ) : null}
              </p>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 10,
                  marginTop: 4,
                }}
              >
                <button
                  type="button"
                  className="secondary-button"
                  disabled={signingOut}
                  onClick={() => setSignOutConfirmOpen(false)}
                >
                  {t('cancel')}
                </button>
                <button
                  type="button"
                  className="primary-action"
                  disabled={signingOut}
                  style={{
                    background: '#dc2626',
                    borderColor: '#dc2626',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                  onClick={async () => {
                    if (signingOut) return
                    setSigningOut(true)
                    setSignOutConfirmOpen(false)
                    setAppExiting(true)
                    try {
                      try {
                        sessionStorage.removeItem('workhard-splash-done')
                        sessionStorage.removeItem('workhard-pending-invite')
                        sessionStorage.setItem('workhard-welcome-enter-anim', '1')
                      } catch {
                        // ignore
                      }
                      await new Promise((resolve) =>
                        window.setTimeout(resolve, 360),
                      )
                      if (user) await signOut()
                      setSplashDone(false)
                      setGoldStoreOpen(false)
                      navigate('/welcome')
                    } finally {
                      setAppExiting(false)
                      setSigningOut(false)
                    }
                  }}
                >
                  <LogOut size={16} aria-hidden="true" />
                  {signingOut
                    ? locale === 'th'
                      ? 'กำลังออกจากระบบ...'
                      : 'Signing out...'
                    : user
                      ? t('signOut')
                      : t('exitDemo')}
                </button>
              </div>
            </div>
          </Modal>
        )}
      </WorkspaceShellWrap>
  )
}
