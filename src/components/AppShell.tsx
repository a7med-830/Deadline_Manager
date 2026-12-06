import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useWorkspace } from '../context/WorkspaceContext'
import { useUi } from '../context/UiContext'
import { Avatar } from './Avatar'
import { Icon, Wordmark, type IconName } from './Icon'
import { useAuth } from '../context/AuthContext'

// Bottom navigation: the four primary destinations on a phone.
const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Today', icon: 'home' },
  { to: '/board', label: 'Board', icon: 'board' },
  { to: '/courses', label: 'Courses', icon: 'book' },
  { to: '/group', label: 'Group', icon: 'users' },
]

// Desktop sidebar: the primary destinations plus the secondary screens.
const SECONDARY_NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/schedule', label: 'Schedule', icon: 'calendar' },
  { to: '/leaderboard', label: 'Leaderboard', icon: 'trophy' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
]

function GroupSwitcher() {
  const { groups, activeGroup, members, selectGroup } = useWorkspace()
  const [open, setOpen] = useState(false)

  if (!activeGroup) {
    return (
      <Link
        to="/group"
        className="flex items-center gap-3 rounded-[16px] border border-dashed border-line px-3 py-2.5 text-[13px] font-semibold text-muted hover:border-muted"
      >
        <Icon name="plus" size={16} />
        Start or join a group
      </Link>
    )
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-[16px] bg-chip px-3 py-2.5 text-left transition-colors hover:bg-line/60"
      >
        <Avatar name={activeGroup.name} size={30} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-semibold">{activeGroup.name}</span>
          <span className="block text-[11.5px] text-muted">
            {members.length} {members.length === 1 ? 'member' : 'members'}
          </span>
        </span>
        <Icon name="chevron-down" size={16} className="shrink-0 text-muted" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute inset-x-0 top-full z-20 mt-2 rounded-[16px] border border-line bg-surface p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.14)]">
            {groups.map((group) => (
              <button
                key={group.id}
                type="button"
                onClick={() => {
                  selectGroup(group.id)
                  setOpen(false)
                }}
                className="flex w-full items-center gap-2.5 rounded-[12px] px-2 py-2 text-left text-[13px] font-semibold hover:bg-chip"
              >
                <Avatar name={group.name} size={26} />
                <span className="min-w-0 flex-1 truncate">{group.name}</span>
                {group.id === activeGroup.id && <Icon name="check" size={15} className="text-success" />}
              </button>
            ))}
            <Link
              to="/group"
              onClick={() => setOpen(false)}
              className="mt-1 flex items-center gap-2 rounded-[12px] px-2 py-2 text-[12.5px] font-semibold text-muted hover:bg-chip hover:text-ink"
            >
              <Icon name="plus" size={14} />
              Manage groups
            </Link>
          </div>
        </>
      )}
    </div>
  )
}

function Sidebar() {
  const { myDisplayName, groups, realtime } = useWorkspace()
  const { user, signOut } = useAuth()
  const { openAddTask } = useUi()
  const [signingOut, setSigningOut] = useState(false)

  return (
    <aside className="hidden w-[248px] shrink-0 flex-col border-r border-line px-5 py-7 lg:flex">
      <Wordmark />

      <div className="mt-7">
        <p className="section-label mb-2 px-1 text-[11px] tracking-[1.4px]">Group</p>
        <GroupSwitcher />
      </div>

      <button
        type="button"
        onClick={() => openAddTask(null)}
        className="btn-primary mt-5 w-full"
        disabled={groups.length === 0}
      >
        <Icon name="plus" size={17} strokeWidth={2.4} />
        New task
      </button>

      <nav className="mt-7 space-y-1">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-[14px] px-3 py-2.5 text-[14px] font-semibold transition-colors ${
                isActive ? 'bg-chip text-ink' : 'text-muted hover:bg-chip/60 hover:text-ink'
              }`
            }
          >
            <Icon name={item.icon} size={19} />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <p className="section-label mt-7 mb-2 px-1 text-[11px] tracking-[1.4px]">More</p>
      <nav className="space-y-1">
        {SECONDARY_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-[14px] px-3 py-2.5 text-[14px] font-semibold transition-colors ${
                isActive ? 'bg-chip text-ink' : 'text-muted hover:bg-chip/60 hover:text-ink'
              }`
            }
          >
            <Icon name={item.icon} size={19} />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="flex-1" />

      <div className="mb-4 flex items-center gap-2 px-1 text-[11.5px] font-medium text-muted">
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            realtime === 'connected'
              ? 'bg-success'
              : realtime === 'connecting'
                ? 'bg-avatar-yellow'
                : 'bg-urgent'
          }`}
        />
        {realtime === 'connected'
          ? 'Live updates on'
          : realtime === 'connecting'
            ? 'Connecting…'
            : 'Reconnecting…'}
      </div>

      <div className="flex items-center gap-3 border-t border-line pt-4">
        <Avatar name={myDisplayName} size={34} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-semibold">{myDisplayName}</p>
          <p className="truncate text-[11.5px] text-muted">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSigningOut(true)
            void signOut().catch(() => setSigningOut(false))
          }}
          disabled={signingOut}
          className="text-[11.5px] font-semibold text-muted hover:text-ink"
        >
          Sign out
        </button>
      </div>
    </aside>
  )
}

function BottomNav() {
  const location = useLocation()
  const secondaryPaths = ['/schedule', '/leaderboard', '/settings']

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(14px,env(safe-area-inset-bottom))] lg:hidden">
      <div className="mx-auto flex max-w-[440px] items-center rounded-[30px] border border-line bg-surface/95 px-2 py-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.10)] backdrop-blur">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => {
              const active =
                isActive ||
                (item.to === '/group' &&
                  secondaryPaths.some((path) => location.pathname.startsWith(path)))
              return `flex h-10 flex-1 items-center justify-center rounded-[22px] text-[13px] font-semibold transition-colors ${
                active ? 'bg-chip text-ink' : 'text-muted hover:text-ink'
              }`
            }}
          >
            {item.label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

function FloatingAdd() {
  const { openAddTask } = useUi()
  const { activeGroup } = useWorkspace()
  if (!activeGroup) return null

  return (
    <button
      type="button"
      onClick={() => openAddTask(null)}
      aria-label="Add task"
      className="fixed bottom-[92px] right-5 z-30 grid h-14 w-14 place-items-center rounded-full bg-inverse text-on-inverse shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-transform active:scale-95 lg:hidden"
    >
      <Icon name="plus" size={24} strokeWidth={2.2} />
    </button>
  )
}

export function AppShell() {
  const { error, refresh } = useWorkspace()
  const location = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="min-h-dvh bg-bg lg:p-6 xl:p-7">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[1480px] bg-surface lg:min-h-[calc(100dvh-48px)] lg:rounded-[26px] lg:border lg:border-line lg:shadow-[0_18px_60px_rgba(0,0,0,0.06)]">
        <Sidebar />

        <div className="flex min-w-0 flex-1 flex-col">
          {error && (
            <div className="mx-4 mt-4 flex items-center gap-3 rounded-[14px] bg-urgent/10 px-4 py-2.5 text-[12.5px] font-medium text-urgent lg:mx-8">
              <Icon name="alert" size={15} className="shrink-0" />
              <span className="min-w-0 flex-1 truncate">{error}</span>
              <button
                type="button"
                onClick={() => void refresh()}
                className="shrink-0 font-semibold underline underline-offset-2"
              >
                Retry
              </button>
            </div>
          )}

          <main key={location.pathname} className="flex-1 pb-28 lg:pb-0">
            <Outlet />
          </main>
        </div>

        <BottomNav />
        <FloatingAdd />
      </div>
    </div>
  )
}
