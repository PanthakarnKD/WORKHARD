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
  ChevronDown,
  Crown,
  Star,
} from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocale, type MessageKey } from './locale'
import { useSidebarWidth } from './useSidebarWidth'
import { useClickMotion } from './useClickMotion'
import { usePointerLight } from './usePointerLight'
import ProfileCard from './ProfileCard'
import { useLocalWorkspace } from './localWorkspace'
import { useFlipList } from './useFlipList'
import { useAuth } from './authContext'
import NotificationBell from './NotificationBell'
import Modal from './Modal'
import AppSplashScreen from './AppSplashScreen'
import { usePwaInstall } from './usePwaInstall'
import { isAdminUid } from './lib/accountHelpers'
import GoldCoinIcon from './components/GoldCoinIcon'
import { PageSkeleton } from './components/Skeleton'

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

const WelcomePage = lazy(() => import('./WelcomePage'))
const LocalWorkspacePage = lazy(() => import('./LocalWorkspacePage'))
const LegalPage = lazy(() => import('./LegalPage'))
const DashboardPage = lazy(() => import('./DashboardPage'))
const MiniCalendar = lazy(() => import('./MiniCalendar'))
const TeamPanel = lazy(() => import('./TeamPanel'))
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
  cloudLoaded,
  onClick,
}: {
  coins: number
  locale: 'th' | 'en'
  cloudLoaded: boolean
  onClick: () => void
}) {
  const [displayCoins, setDisplayCoins] = useState(coins)
  const [gainPop, setGainPop] = useState<{ id: number; amount: number } | null>(
    null,
  )
  const prevCoinsRef = useRef(coins)
  const animRef = useRef<number | null>(null)
  const settledRef = useRef(false)

  // Suppress floating "+Gold" pop during initial app-open balance hydration (0 -> starting balance),
  // while still keeping the smooth rolling digits and showing "+Gold" pop on all real gains afterward.
  useEffect(() => {
    if (!cloudLoaded) return
    const timer = window.setTimeout(() => {
      settledRef.current = true
    }, 800)
    return () => window.clearTimeout(timer)
  }, [cloudLoaded])

  useEffect(() => {
    const from = prevCoinsRef.current
    const to = coins
    prevCoinsRef.current = to
    if (from === to) return

    const delta = to - from
    let popTimer: number | null = null
    let showTimer: number | null = null
    const isInitialStartupHydration = !settledRef.current && from === 0
    if (delta > 0 && !isInitialStartupHydration) {
      const id = Date.now()
      showTimer = window.setTimeout(() => {
        setGainPop({ id, amount: delta })
      }, 0)
      popTimer = window.setTimeout(() => {
        setGainPop((cur) => (cur?.id === id ? null : cur))
      }, 1500)
    } else if (isInitialStartupHydration) {
      settledRef.current = true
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
      if (showTimer !== null) window.clearTimeout(showTimer)
      if (popTimer !== null) window.clearTimeout(popTimer)
    }
  }, [coins])

  // Replay rolling coin counter + floating "+Gold" pop right after Gold Store modal shrinks away
  useEffect(() => {
    let popTimer: number | null = null
    const onCelebrate = (event: Event) => {
      const amount = Number((event as CustomEvent<{ amount?: number }>).detail?.amount ?? 0)
      if (!Number.isFinite(amount) || amount <= 0) return
      const to = prevCoinsRef.current
      const from = Math.max(0, to - amount)
      const id = Date.now()
      setGainPop({ id, amount })
      if (popTimer !== null) window.clearTimeout(popTimer)
      popTimer = window.setTimeout(() => {
        popTimer = null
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
    return () => {
      window.removeEventListener('workhard:gold-celebrate', onCelebrate)
      if (popTimer !== null) window.clearTimeout(popTimer)
      if (animRef.current !== null) {
        cancelAnimationFrame(animRef.current)
        animRef.current = null
      }
    }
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
        <GoldCoinIcon size={20} className="gold-coin-3d" />
        <strong>{displayCoins.toLocaleString()}</strong>
        <span>Gold</span>
        <span className="topbar-gold-plus" aria-hidden="true">
          +
        </span>
      </button>
      {gainPop && (
        <span key={gainPop.id} className="gold-gain-float" aria-hidden="true">
          <span className="gold-gain-coin">
            <GoldCoinIcon size={15} />
          </span>
          +{gainPop.amount.toLocaleString()} Gold
        </span>
      )}
    </div>
  )
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false)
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
  const queryClient = useQueryClient()
  const { user, loading: authLoading, configured, signOut } = useAuth()
  const { data, cloudLoaded, blocked, flushPendingSave } = useLocalWorkspace()
  const [toast, setToast] = useState<{
    id: number
    kind: 'error' | 'info'
    message: string
  } | null>(null)
  const calendarWrapRef = useRef<HTMLDivElement | null>(null)
  const sidebarNavRef = useRef<HTMLElement | null>(null)
  const [navPill, setNavPill] = useState<{
    x: number
    y: number
    width: number
    height: number
    isChild: boolean
    ready: boolean
  }>({ x: 0, y: 0, width: 0, height: 0, isChild: false, ready: false })
  const sortedSidebarRooms = data.rooms
    .filter((room) => !room.deletedAt)
    .sort((a, b) => {
      const rank = (room: (typeof data.rooms)[number]) => {
        const starred = data.starredRoomIds.includes(room.id) ? 1 : 0
        const premium = room.tier === 'premium' ? 1 : 0
        const own = !room.ownerUid || room.ownerUid === user?.uid ? 1 : 0
        return starred * 4 + premium * 2 + own
      }
      return rank(b) - rank(a)
    })
  const sidebarRoomsFlipRef = useFlipList<HTMLDivElement>(
    sortedSidebarRooms.map((r) => r.id).join(','),
    1000,
  )
  const [roomsOpen, setRoomsOpen] = useState(() => data.rooms.length > 0)
  const [calendarPath, setCalendarPath] = useState<string | null>(null)
  const [calendarClosing, setCalendarClosing] = useState(false)
  const calendarCloseTimerRef = useRef<number | null>(null)
  const [goldStoreOpen, setGoldStoreOpen] = useState(false)
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false)
  const [verifyResendCooldown, setVerifyResendCooldown] = useState(0)
  const [verifyBusy, setVerifyBusy] = useState(false)
  useEffect(() => {
    if (verifyResendCooldown <= 0) return
    const timer = window.setTimeout(
      () => setVerifyResendCooldown((v) => Math.max(0, v - 1)),
      1000,
    )
    return () => window.clearTimeout(timer)
  }, [verifyResendCooldown])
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
  const location = useLocation()
  const navigate = useNavigate()
  const clickMotion = useClickMotion()
  usePointerLight()
  const sidebar = useSidebarWidth()
  const { locale, activeLocale, setLocale, t } = useLocale()
  const calendarOpen = calendarPath === location.pathname
  const showCalendarBtn = !isMobile && location.pathname !== '/dashboard'
  const setCalendarOpen = (open: boolean) => {
    if (calendarCloseTimerRef.current !== null) {
      window.clearTimeout(calendarCloseTimerRef.current)
      calendarCloseTimerRef.current = null
    }
    if (open) {
      setCalendarClosing(false)
      setCalendarPath(location.pathname)
    } else if (calendarPath === location.pathname && !calendarClosing) {
      setCalendarClosing(true)
      calendarCloseTimerRef.current = window.setTimeout(() => {
        setCalendarPath(null)
        setCalendarClosing(false)
        calendarCloseTimerRef.current = null
      }, 190)
    } else {
      setCalendarClosing(false)
      setCalendarPath(null)
    }
  }

  useEffect(() => {
    return () => {
      if (calendarCloseTimerRef.current !== null) {
        window.clearTimeout(calendarCloseTimerRef.current)
      }
    }
  }, [])

  // Listen for global error/info toasts (prevents silent rollbacks)
  useEffect(() => {
    let timer: number | null = null
    const onToast = (event: Event) => {
      const detail = (
        event as CustomEvent<{ kind?: 'error' | 'info'; message?: string }>
      ).detail
      if (!detail?.message) return
      const id = Date.now()
      setToast({ id, kind: detail.kind ?? 'info', message: detail.message })
      if (timer !== null) window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        setToast((cur) => (cur?.id === id ? null : cur))
      }, 4500)
    }
    window.addEventListener('workhard:toast', onToast)
    return () => {
      window.removeEventListener('workhard:toast', onToast)
      if (timer !== null) window.clearTimeout(timer)
    }
  }, [])

  // Dismiss MiniCalendar popover on outside click or Escape key
  useEffect(() => {
    if (!calendarOpen || calendarClosing) return
    const triggerClose = () => {
      if (calendarCloseTimerRef.current !== null) {
        window.clearTimeout(calendarCloseTimerRef.current)
      }
      setCalendarClosing(true)
      calendarCloseTimerRef.current = window.setTimeout(() => {
        setCalendarPath(null)
        setCalendarClosing(false)
        calendarCloseTimerRef.current = null
      }, 190)
    }
    const onDown = (e: MouseEvent) => {
      if (
        calendarWrapRef.current &&
        !calendarWrapRef.current.contains(e.target as Node)
      ) {
        triggerClose()
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') triggerClose()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [calendarOpen, calendarClosing])

  // Clear swipe animation direction after transition ends so Back/Forward doesn't replay stale slide
  useEffect(() => {
    if (!swipeDir) return
    const timer = window.setTimeout(() => setSwipeDir(null), 420)
    return () => window.clearTimeout(timer)
  }, [swipeDir])

  // Sync vertical sliding menu highlight pill with the active sidebar link
  useEffect(() => {
    const nav = sidebarNavRef.current
    if (!nav) return

    const sync = () => {
      const actives = Array.from(nav.querySelectorAll<HTMLElement>('a.active'))
      const visibleActives = actives.filter((el) => {
        const rect = el.getBoundingClientRect()
        return rect.height > 4 && rect.width > 4
      })
      const target = visibleActives[visibleActives.length - 1]
      if (!target) {
        setNavPill((prev) => (prev.ready ? { ...prev, ready: false } : prev))
        return
      }
      const navRect = nav.getBoundingClientRect()
      const targetRect = target.getBoundingClientRect()
      const nextX = targetRect.left - navRect.left
      const nextY = targetRect.top - navRect.top
      const nextW = targetRect.width
      const nextH = targetRect.height
      const nextIsChild = target.classList.contains('zone-room-link')
      setNavPill((prev) =>
        prev.ready &&
        Math.abs(prev.x - nextX) < 0.5 &&
        Math.abs(prev.y - nextY) < 0.5 &&
        Math.abs(prev.width - nextW) < 0.5 &&
        Math.abs(prev.height - nextH) < 0.5 &&
        prev.isChild === nextIsChild
          ? prev
          : {
              x: nextX,
              y: nextY,
              width: nextW,
              height: nextH,
              isChild: nextIsChild,
              ready: true,
            },
      )
    }

    const raf = window.requestAnimationFrame(sync)
    const settleTimer = window.setTimeout(sync, 260)
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(sync)
      ro.observe(nav)
    }
    window.addEventListener('resize', sync)

    return () => {
      window.cancelAnimationFrame(raf)
      window.clearTimeout(settleTimer)
      ro?.disconnect()
      window.removeEventListener('resize', sync)
    }
  }, [
    location.pathname,
    roomsOpen,
    sidebar.collapsed,
    sortedSidebarRooms.length,
    locale,
  ])

  const handleSwipeStart = (event: TouchEvent<HTMLElement>) => {
    if (!isMobile || menuOpen || event.touches.length !== 1) return
    if (
      document.querySelector(
        '.modal-overlay, .topbar-notif-popover, .room-roster-popover, .topbar-calendar-popover',
      )
    ) {
      return
    }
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
  if (location.pathname === '/privacy')
    return (
      <Suspense fallback={<div className="content" role="status">{t('loading')}</div>}>
        <LegalPage kind="privacy" />
      </Suspense>
    )
  if (location.pathname === '/terms')
    return (
      <Suspense fallback={<div className="content" role="status">{t('loading')}</div>}>
        <LegalPage kind="terms" />
      </Suspense>
    )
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
  // Enforce blocked screen BEFORE splash screen so suspended accounts never flash the workspace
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
  if (configured && user && user.emailVerified && !splashDone) {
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
    return (
      <Suspense fallback={<div className="content" role="status">{t('loading')}</div>}>
        <WelcomePage />
      </Suspense>
    )
  if (configured && (!user || !user.emailVerified))
    return <Navigate to="/welcome" replace />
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
          className={`sidebar ${menuOpen ? 'open' : ''} ${sidebar.collapsed ? 'collapsed' : ''}`}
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
              <Link
                to="/dashboard"
                className="brand-home-link"
                onClick={() => setMenuOpen(false)}
              >
                <strong>WORKHARD</strong>
              </Link>
              <a
                href="https://workhard.pasework.workers.dev/"
                target="_blank"
                rel="noopener noreferrer"
                className="brand-pase-link"
              >
                by pasework
              </a>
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
          <nav
            ref={sidebarNavRef}
            aria-label={t('navigation')}
            data-nav-ready={navPill.ready ? '1' : '0'}
          >
            <span
              className={`nav-selection ${navPill.isChild ? 'is-child' : ''}`}
              aria-hidden="true"
              style={{
                transform: `translate3d(${navPill.x}px, ${navPill.y}px, 0)`,
                width: navPill.width ? `${navPill.width}px` : undefined,
                height: navPill.height ? `${navPill.height}px` : undefined,
                opacity: navPill.ready ? 1 : 0,
              }}
            />
            {sidebarNavigation.map(({ label, path, icon: NavIcon, color }) =>
              label === 'tasks' ? (
                <div className="task-nav-links" key={path}>
                  {(
                    [
                      {
                        label: 'personalTasks',
                        text: 'Personal tasks',
                        path: '/tasks/personal',
                        icon: UserRound,
                        color: 'ios-coral',
                      },
                      {
                        label: 'assignedTasks',
                        text: 'Assigned tasks',
                        path: '/tasks/assigned',
                        icon: ListChecks,
                        color: 'ios-green',
                      },
                    ] as const
                  ).map(({ label, text, path, icon: Icon, color }) => (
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
                      aria-label={text}
                      title={text}
                      onClick={() => setMenuOpen(false)}
                    >
                      <span className={`nav-icon ios-app-icon ${color}`}>
                        <Icon size={18} strokeWidth={2.3} />
                      </span>
                      <span>{text}</span>
                    </NavLink>
                  ))}
                </div>
              ) : label === 'rooms' ? (
                <div className="work-zone-nav" key={path}>
                  <NavLink
                    to={path}
                    end
                    className={({ isActive }) => {
                      const inChildRoom = location.pathname.startsWith('/rooms/')
                      if (isActive) return 'active'
                      if (inChildRoom && (!roomsOpen || sidebar.collapsed)) {
                        return 'active'
                      }
                      return inChildRoom ? 'is-parent-active' : ''
                    }}
                    aria-label="Office zone"
                    aria-expanded={roomsOpen}
                    onClick={() => {
                      if (sidebar.collapsed) sidebar.toggle()
                      if (!roomsOpen) setRoomsOpen(true)
                      setMenuOpen(false)
                    }}
                  >
                    <span className="nav-icon ios-app-icon ios-gold">
                      <Building2 size={18} strokeWidth={2.3} />
                    </span>
                    <span>Office zone</span>
                    <button
                      type="button"
                      className={
                        'zone-chevron-pill ' + (roomsOpen ? 'expanded' : '')
                      }
                      aria-label={
                        roomsOpen
                          ? locale === 'th'
                            ? 'พับเก็บรายการ Office'
                            : 'Collapse Office list'
                          : locale === 'th'
                            ? 'แสดงรายการ Office'
                            : 'Expand Office list'
                      }
                      aria-expanded={roomsOpen}
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        if (sidebar.collapsed) sidebar.toggle()
                        setRoomsOpen((prev) => !prev)
                      }}
                    >
                      <span className="zone-count">
                        {sortedSidebarRooms.length}
                      </span>
                      <ChevronDown
                        size={14}
                        strokeWidth={2.3}
                        className="zone-chevron-icon"
                      />
                    </button>
                  </NavLink>
                  <div
                    className={
                      'zone-dropdown ' +
                      (roomsOpen && !sidebar.collapsed ? 'expanded' : '')
                    }
                    inert={!roomsOpen || sidebar.collapsed}
                    aria-hidden={!roomsOpen || sidebar.collapsed}
                  >
                    <div ref={sidebarRoomsFlipRef}>
                      {sortedSidebarRooms.map((room) => {
                        const starred = data.starredRoomIds.includes(room.id)
                        return (
                          <NavLink
                            key={room.id}
                            data-flip-id={room.id}
                            to={'/rooms/' + room.id}
                            className={({ isActive }) =>
                              `zone-room-link ${isActive ? 'active' : ''}`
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
                            {starred && (
                              <Star
                                size={12}
                                className="zone-room-star"
                                fill="#f59e0b"
                                stroke="#f59e0b"
                                aria-hidden="true"
                              />
                            )}
                          </NavLink>
                        )
                      })}
                      <Link
                        to="/rooms?create=1"
                        className="zone-create-link"
                        onClick={() => setMenuOpen(false)}
                      >
                        ＋ Create room
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <NavLink
                  key={path}
                  to={path}
                  end
                  aria-label="Dashboard"
                  title="Dashboard"
                  onClick={() => setMenuOpen(false)}
                >
                  <span className={`nav-icon ios-app-icon ios-${color}`}>
                    <NavIcon size={18} strokeWidth={2.3} />
                  </span>
                  <span>Dashboard</span>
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
              className="mobile-sidebar-close"
              onClick={() => setMenuOpen(false)}
            >
              <X size={18} /> {t('closeNavigation')}
            </button>
          </div>
          <div className="sidebar-footer">
            <span className="sidebar-footer-brand">
              <span className="footer-dots" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>{' '}
              WORKHARD
            </span>
            <button
              type="button"
              className="sidebar-toggle is-icon-only"
              onClick={sidebar.toggle}
              aria-label={t(
                sidebar.collapsed ? 'expandSidebar' : 'collapseSidebar',
              )}
              title={t(sidebar.collapsed ? 'expandSidebar' : 'collapseSidebar')}
            >
              {sidebar.collapsed ? (
                <PanelLeftOpen size={18} />
              ) : (
                <PanelLeftClose size={18} />
              )}
            </button>
          </div>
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
                cloudLoaded={cloudLoaded}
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
              {!isMobile && (
                <div
                  className={`topbar-calendar-wrap topbar-calendar-slot ${showCalendarBtn ? 'is-visible' : ''}`}
                  ref={calendarWrapRef}
                  aria-hidden={!showCalendarBtn}
                >
                  <button
                    type="button"
                    className="icon-button topbar-calendar-btn"
                    tabIndex={showCalendarBtn ? 0 : -1}
                    aria-expanded={calendarOpen && !calendarClosing}
                    aria-label={locale === 'th' ? 'ปฏิทินย่อ' : 'Mini calendar'}
                    title={locale === 'th' ? 'ปฏิทินย่อ' : 'Mini calendar'}
                    onClick={() => setCalendarOpen(!(calendarOpen && !calendarClosing))}
                  >
                    <CalendarDays size={19} />
                  </button>
                  {calendarOpen && (
                    <div
                      className={`topbar-calendar-popover ${calendarClosing ? 'is-closing' : ''}`}
                    >
                      <Suspense fallback={null}>
                        <MiniCalendar
                          compact
                          onNavigate={() => setCalendarOpen(false)}
                        />
                      </Suspense>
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
                <span className={`lang-pill-track is-${activeLocale}`}>
                  <span className="lang-pill-thumb" aria-hidden="true" />
                  <button
                    type="button"
                    lang="th"
                    aria-pressed={activeLocale === 'th'}
                    onClick={() => setLocale('th')}
                  >
                    ไทย
                  </button>
                  <button
                    type="button"
                    lang="en"
                    aria-pressed={activeLocale === 'en'}
                    onClick={() => setLocale('en')}
                  >
                    EN
                  </button>
                </span>
              </div>
              {!isDesktopWide && (
                <button
                  type="button"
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
          {user && !user.emailVerified && (
            <div
              role="status"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
                padding: '10px 18px',
                background: 'linear-gradient(90deg, #fffbeb, #fef3c7)',
                borderBottom: '1px solid #fcd34d',
                color: '#92400e',
                fontSize: 13,
              }}
            >
              <span>
                <strong>
                  {locale === 'th'
                    ? 'กรุณายืนยันอีเมลของคุณ'
                    : 'Please verify your email address'}
                </strong>{' '}
                —{' '}
                {locale === 'th'
                  ? 'ยืนยันอีเมลเพื่อปลดล็อกการสร้างห้อง เชิญเพื่อน และฟีเจอร์ครบทุกระบบ'
                  : 'Verify your email to unlock rooms, invitations, and all features.'}
              </span>
              <div style={{ display: 'inline-flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="secondary-button"
                  disabled={verifyBusy || verifyResendCooldown > 0}
                  style={{ padding: '5px 11px', fontSize: 12 }}
                  onClick={async () => {
                    setVerifyBusy(true)
                    try {
                      const [{ sendEmailVerification }, { getWorkhardAuth }] =
                        await Promise.all([
                          import('firebase/auth'),
                          import('./lib/firebase/auth'),
                        ])
                      const current = getWorkhardAuth().currentUser
                      if (!current) throw new Error('No active Firebase user')
                      await sendEmailVerification(current)
                      setVerifyResendCooldown(60)
                      window.dispatchEvent(
                        new CustomEvent('workhard:toast', {
                          detail: {
                            kind: 'success',
                            message:
                              locale === 'th'
                                ? 'ส่งลิงก์ยืนยันอีเมลแล้ว กรุณาตรวจกล่องจดหมายของคุณ'
                                : 'Verification link sent. Please check your inbox.',
                          },
                        }),
                      )
                    } catch {
                      window.dispatchEvent(
                        new CustomEvent('workhard:toast', {
                          detail: {
                            kind: 'error',
                            message:
                              locale === 'th'
                                ? 'ส่งลิงก์ยืนยันไม่สำเร็จ กรุณารอสักครู่แล้วลองใหม่'
                                : 'Could not send verification email. Try again shortly.',
                          },
                        }),
                      )
                    } finally {
                      setVerifyBusy(false)
                    }
                  }}
                >
                  {verifyResendCooldown > 0
                    ? locale === 'th'
                      ? `ส่งใหม่ใน ${verifyResendCooldown} วิ`
                      : `Resend in ${verifyResendCooldown}s`
                    : locale === 'th'
                      ? 'ส่งลิงก์ยืนยันอีกครั้ง'
                      : 'Resend verification link'}
                </button>
                <button
                  type="button"
                  className="primary-action"
                  style={{ padding: '5px 11px', fontSize: 12 }}
                  onClick={async () => {
                    try {
                      const { getWorkhardAuth } = await import(
                        './lib/firebase/auth'
                      )
                      await getWorkhardAuth().currentUser?.reload()
                      window.location.reload()
                    } catch {
                      // ignore
                    }
                  }}
                >
                  {locale === 'th' ? 'ฉันยืนยันแล้ว' : "I've verified"}
                </button>
              </div>
            </div>
          )}
          <div className="main-workspace-row">
            <div
              key={location.pathname}
              className={`route-motion ${swipeDir ? `swipe-${swipeDir}` : ''}`}
            >
            <Suspense fallback={<PageSkeleton label={t('loading')} />}>
              <Routes>
                <Route path="/rooms/:roomId" element={<RoomPage />} />
                <Route path="/tasks/personal" element={<TrackingPage />} />
                <Route path="/tasks/assigned" element={<AssignedTasksPage />} />
                <Route path="/tasks/:taskId" element={<TrackingPage />} />
                <Route path="/admin" element={<AdminPage />} />
                {navigation.map(({ label, path }) => (
                  <Route
                    key={path}
                    path={path}
                    element={
                      label === 'dashboard' ? (
                        <DashboardPage />
                      ) : label === 'tasks' ? (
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
                        <Navigate to="/rooms" replace />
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
              <Suspense fallback={null}>
                <TeamPanel
                  onClose={() => setTeamOpen(false)}
                  closable={!isDesktopWide}
                />
              </Suspense>
            </div>
          </div>
        </main>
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
                      if (user) {
                        const prevUid = user.uid
                        await flushPendingSave()
                        await signOut()
                        // Thorough shared-device cache & storage cleanup
                        queryClient.clear()
                        try {
                          localStorage.removeItem(`workhard-workspace-v1:${prevUid}`)
                          localStorage.removeItem(`workhard-last-payment-v1:${prevUid}`)
                        } catch {
                          // ignore
                        }
                        import('./lib/firebase/userDirectory')
                          .then(({ clearProfileMemoryCache }) =>
                            clearProfileMemoryCache(),
                          )
                          .catch(() => {})
                      }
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
        {toast && (
          <div
            role="status"
            aria-live="polite"
            style={{
              position: 'fixed',
              bottom: isMobile ? 86 : 24,
              right: 20,
              zIndex: 9999,
              maxWidth: 360,
              padding: '12px 16px',
              borderRadius: 14,
              background: toast.kind === 'error' ? '#991b1b' : '#192842',
              color: '#ffffff',
              fontSize: 13.5,
              fontWeight: 600,
              boxShadow: '0 12px 32px rgba(15,23,42,0.22)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label={t('cancel')}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#ffffff',
                cursor: 'pointer',
                padding: 2,
                display: 'inline-flex',
              }}
            >
              <X size={15} />
            </button>
          </div>
        )}
      </WorkspaceShellWrap>
  )
}
