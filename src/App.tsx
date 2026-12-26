import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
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
import { isAdminUid } from './lib/firebase/admin'

const WorkspacePage = lazy(() => import('./WorkspacePage'))
const FirebasePage = lazy(() => import('./FirebasePage'))
const DemoAdminPage = lazy(() => import('./DemoAdminPage'))
const RoomPage = lazy(() => import('./RoomPage'))
const TrackingPage = lazy(() => import('./tracking/TrackingPage'))
const AssignedTasksPage = lazy(() => import('./tracking/AssignedTasksPage'))
const AdminPage = lazy(() => import('./AdminPage'))
const GoldStoreModal = lazy(() => import('./GoldStoreModal'))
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
  children,
}: {
  onClickCapture: (event: React.MouseEvent<HTMLDivElement>) => void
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
      className={`app-shell ${entering ? 'app-entering' : ''}`}
      onClickCapture={onClickCapture}
    >
      {children}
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
  const [teamOpen, setTeamOpen] = useState(() => window.innerWidth >= 1200)
  const { data } = useLocalWorkspace()
  const [roomsOpen, setRoomsOpen] = useState(() => data.rooms.length > 0)
  const [calendarPath, setCalendarPath] = useState<string | null>(null)
  const [goldStoreOpen, setGoldStoreOpen] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(max-width: 768px)')
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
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
  if (location.pathname === '/privacy') return <LegalPage kind="privacy" />
  if (location.pathname === '/terms') return <LegalPage kind="terms" />
  if (location.pathname === '/' || location.pathname === '/welcome')
    return <WelcomePage />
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
  if (configured && (!user || !user.emailVerified))
    return <Navigate to="/welcome" replace />
  return (
    <WorkspaceShellWrap onClickCapture={clickMotion}>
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
                        color: 'coral',
                      },
                      {
                        label: 'assignedTasks',
                        path: '/tasks/assigned',
                        icon: ListChecks,
                        color: 'blue',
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
                      <span className={`nav-icon ${color}`}>
                        <Icon size={23} />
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
                    <span className={'nav-icon ' + color}>
                      <NavIcon size={21} />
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
                          <DoorOpen size={15} />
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
                  <span className={`nav-icon ${color}`}>
                    <NavIcon size={21} />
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
                <span className="nav-icon yellow">
                  <ShieldCheck size={23} />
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
        <main className="main-area">
          <header className="topbar">
            <button
              className="menu-button"
              onClick={() => setMenuOpen(true)}
              aria-label={t('openNavigation')}
            >
              <Menu size={21} />
            </button>
            <span className="topbar-title">{t('workspace')}</span>
            <div className="topbar-actions">
              <button
                type="button"
                className="topbar-gold-pill"
                onClick={() => setGoldStoreOpen(true)}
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
                  {/* 3D thickness edge */}
                  <ellipse cx="14" cy="15.4" rx="11.5" ry="11.2" fill="#92400e" />
                  {/* Outer metallic rim */}
                  <circle
                    cx="14"
                    cy="13.5"
                    r="11.5"
                    fill="url(#gcRim)"
                    stroke="#78350f"
                    strokeWidth="0.7"
                  />
                  {/* Inner recessed 3D face */}
                  <circle
                    cx="14"
                    cy="13.5"
                    r="9.2"
                    fill="url(#gcFace)"
                    stroke="#fef08a"
                    strokeWidth="0.9"
                  />
                  {/* Glossy top-left shine */}
                  <ellipse
                    cx="10.8"
                    cy="9.2"
                    rx="3.4"
                    ry="1.7"
                    transform="rotate(-28 10.8 9.2)"
                    fill="#ffffff"
                    opacity="0.65"
                  />
                  {/* Embossed G / star emblem */}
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
                <strong>{data.goldCoins.toLocaleString()}</strong>
                <span>Gold</span>
                <span className="topbar-gold-plus" aria-hidden="true">
                  +
                </span>
              </button>
              <NotificationBell onOpenFriends={() => setTeamOpen(true)} />
              {location.pathname !== '/dashboard' && (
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
                  className="icon-button"
                  onClick={async () => {
                    await signOut()
                    navigate('/welcome')
                  }}
                  aria-label={t('signOut')}
                  title={t('signOut')}
                >
                  <LogOut size={18} />
                </button>
              ) : (
                <NavLink
                  className="icon-button"
                  to="/welcome"
                  aria-label={t('exitDemo')}
                  title={t('exitDemo')}
                >
                  <LogOut size={18} />
                </NavLink>
              )}
              <div
                className="language-switch"
                role="group"
                aria-label={t('language')}
              >
                <Globe size={17} aria-hidden="true" />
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
              </div>
              <button
                className="icon-button team-toggle"
                onClick={() => setTeamOpen(!teamOpen)}
                aria-expanded={teamOpen}
                aria-label={t(teamOpen ? 'hideTeam' : 'showTeam')}
                title={t(teamOpen ? 'hideTeam' : 'showTeam')}
              >
                <Users size={20} />
              </button>
            </div>
          </header>
          <div
            key={location.pathname + location.search}
            className="route-motion"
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
                        <DemoAdminPage />
                      ) : label === 'database' ? (
                        <FirebasePage />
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
          className={`team-drawer ${teamOpen ? 'visible' : ''}`}
          aria-hidden={!teamOpen}
          inert={!teamOpen}
        >
          <TeamPanel onClose={() => setTeamOpen(false)} />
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
                setTeamOpen(false)
                setMenuOpen(false)
              }}
            >
              <UserRound size={20} aria-hidden="true" />
              <span>{locale === 'th' ? 'ส่วนตัว' : 'Personal'}</span>
            </NavLink>
            <NavLink
              to="/tasks/assigned"
              className={({ isActive }) =>
                `mobile-tab ${isActive && !teamOpen ? 'is-active' : ''}`
              }
              onClick={() => {
                setTeamOpen(false)
                setMenuOpen(false)
              }}
            >
              <ListChecks size={20} aria-hidden="true" />
              <span>{locale === 'th' ? 'รับงาน' : 'Assigned'}</span>
            </NavLink>
            <NavLink
              to="/rooms"
              className={({ isActive }) =>
                `mobile-tab ${
                  (isActive || location.pathname.startsWith('/rooms/')) &&
                  !teamOpen
                    ? 'is-active'
                    : ''
                }`
              }
              onClick={() => {
                setTeamOpen(false)
                setMenuOpen(false)
              }}
            >
              <DoorOpen size={20} aria-hidden="true" />
              <span>Work zone</span>
            </NavLink>
            <button
              type="button"
              className={`mobile-tab ${teamOpen ? 'is-active' : ''}`}
              aria-expanded={teamOpen}
              onClick={() => {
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
      </WorkspaceShellWrap>
  )
}
