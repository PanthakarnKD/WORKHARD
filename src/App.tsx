import { lazy, Suspense, useState } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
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
  PanelRight,
  DoorOpen,
  UserRoundPlus,
  Database,
  LogOut,
  ClipboardList,
} from 'lucide-react'
import { useLocale, type MessageKey } from './locale'
import { useSidebarWidth } from './useSidebarWidth'
import TeamPanel from './TeamPanel'
import { useClickMotion } from './useClickMotion'
import ProfileCard from './ProfileCard'
import LocalWorkspacePage from './LocalWorkspacePage'
import WelcomePage from './WelcomePage'

const WorkspacePage = lazy(() => import('./WorkspacePage'))
const FirebasePage = lazy(() => import('./FirebasePage'))
const DemoAdminPage = lazy(() => import('./DemoAdminPage'))
const RoomPage = lazy(() => import('./RoomPage'))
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
  ['dashboard', 'tasks', 'rooms', 'notifications'].includes(label),
)

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [resizing, setResizing] = useState(false)
  const [teamOpen, setTeamOpen] = useState(() => window.innerWidth >= 1200)
  const location = useLocation()
  const clickMotion = useClickMotion()
  const sidebar = useSidebarWidth()
  const { locale, setLocale, t } = useLocale()
  if (location.pathname === '/') return <WelcomePage />
  return (
    <div className="app-shell" onClickCapture={clickMotion}>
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
        </button>
        <div className="nav-caption">{t('workspace')}</div>
        <nav aria-label={t('navigation')}>
          <span
            className="nav-selection"
            aria-hidden="true"
            style={{
              transform: `translateY(${
                Math.max(
                  0,
                  sidebarNavigation.findIndex(
                    ({ path }) =>
                      path === location.pathname ||
                      (path === '/rooms' &&
                        location.pathname.startsWith('/rooms/')),
                  ),
                ) * 58
              }px)`,
              opacity: sidebarNavigation.some(
                ({ path }) =>
                  path === location.pathname ||
                  (path === '/rooms' &&
                    location.pathname.startsWith('/rooms/')),
              )
                ? 1
                : 0,
            }}
          />
          {sidebarNavigation.map(({ label, path, icon: Icon, color }) => (
            <NavLink
              key={path}
              to={path}
              end={path !== '/rooms'}
              aria-label={t(label)}
              title={t(label)}
              onClick={() => setMenuOpen(false)}
            >
              <span className={`nav-icon ${color}`}>
                <Icon size={19} />
              </span>
              <span>{t(label)}</span>
            </NavLink>
          ))}
        </nav>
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
            <NavLink
              className="friends-link"
              to="/friends"
              aria-label={t('friends')}
              title={t('friends')}
            >
              <UserRoundPlus size={19} />
              <span>{t('friends')}</span>
            </NavLink>
            <NavLink
              className="icon-button"
              to="/"
              aria-label={t('exitDemo')}
              title={t('exitDemo')}
            >
              <LogOut size={18} />
            </NavLink>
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
              <PanelRight size={20} />
            </button>
          </div>
        </header>
        <div key={location.pathname} className="route-motion">
          <Suspense
            fallback={
              <div className="content" role="status">
                {t('loading')}
              </div>
            }
          >
            <Routes>
              <Route path="/rooms/:roomId" element={<RoomPage />} />
              {navigation.map(({ label, path, color }) => (
                <Route
                  key={path}
                  path={path}
                  element={
                    label === 'demoAdmin' ? (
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
      <div
        className={`team-drawer ${teamOpen ? 'visible' : ''}`}
        aria-hidden={!teamOpen}
        inert={!teamOpen}
      >
        <TeamPanel onClose={() => setTeamOpen(false)} />
      </div>
    </div>
  )
}
