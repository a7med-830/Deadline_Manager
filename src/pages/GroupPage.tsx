import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useWorkspace } from '../context/WorkspaceContext'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/errors'
import { Avatar } from '../components/Avatar'
import { Icon } from '../components/Icon'

export function GroupPage() {
  const {
    groups,
    activeGroup,
    members,
    selectGroup,
    createGroup,
    joinGroup,
    rotateInviteCode,
    realtime,
  } = useWorkspace()
  const { user, signOut } = useAuth()

  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState<'join' | 'create' | 'rotate' | 'signout' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  async function handleJoin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (code.trim().length !== 6) {
      setError('Invite codes are 6 characters.')
      return
    }
    setError(null)
    setBusy('join')
    try {
      await joinGroup(code.trim())
      setCode('')
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setBusy(null)
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Give the group a name.')
      return
    }
    setError(null)
    setBusy('create')
    try {
      await createGroup(name.trim())
      setName('')
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setBusy(null)
    }
  }

  async function handleCopy() {
    if (!activeGroup) return
    try {
      await navigator.clipboard.writeText(activeGroup.invite_code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Could not copy the code. Select it manually instead.')
    }
  }

  async function handleRotate() {
    if (!activeGroup) return
    const confirmed = window.confirm('Rotate the invite code? The old code will stop working.')
    if (!confirmed) return
    setError(null)
    setBusy('rotate')
    try {
      await rotateInviteCode(activeGroup.id)
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="px-6 pb-10 pt-8 sm:px-8 lg:px-10 lg:pt-10 xl:px-12">
      <div className="mx-auto w-full max-w-[880px]">
        <h1 className="text-[32px] font-bold leading-[1.05] tracking-[-1.2px] sm:text-[36px] lg:text-[40px]">
          Group
        </h1>
        <p className="mt-2 text-[14.5px] text-muted">
          Your groups, invite codes and the people you share deadlines with.
        </p>

        {error && (
          <p className="mt-5 flex items-start gap-2 rounded-[14px] bg-urgent/10 px-4 py-3 text-[13px] font-medium text-urgent">
            <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
            {error}
          </p>
        )}

        {activeGroup ? (
          <section className="card mt-6 p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <Avatar name={activeGroup.name} size={42} />
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-[20px] font-bold tracking-[-0.4px]">
                  {activeGroup.name}
                </h2>
                <p className="text-[12.5px] text-muted">
                  {members.length} {members.length === 1 ? 'member' : 'members'} ·{' '}
                  {realtime === 'connected' ? 'live updates on' : 'reconnecting…'}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-[18px] bg-chip px-4 py-3.5">
              <p className="text-[10.5px] font-semibold uppercase tracking-[1.5px] text-muted">
                Invite code
              </p>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
                <p className="text-[26px] font-bold tracking-[0.28em] tabular-nums">
                  {activeGroup.invite_code}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="btn-secondary h-9 px-3 text-[12px]"
                  >
                    <Icon name={copied ? 'check' : 'copy'} size={14} />
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRotate()}
                    disabled={busy !== null}
                    className="btn-secondary h-9 px-3 text-[12px] text-muted"
                  >
                    <Icon name="refresh" size={14} />
                    Rotate
                  </button>
                </div>
              </div>
              <p className="mt-2 text-[11.5px] text-muted">
                Share this code with friends. Anyone with it can join this group.
              </p>
            </div>

            <div className="mt-5">
              <p className="section-label mb-2 text-[11px] tracking-[1.4px]">Members</p>
              <ul className="card divide-y divide-line">
                {members.map((member) => (
                  <li key={member.user_id} className="flex items-center gap-3 px-4 py-3">
                    <Avatar name={member.display_name} size={28} />
                    <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">
                      {member.display_name}
                    </span>
                    {member.user_id === user?.id && (
                      <span className="chip chip-default">You</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : (
          <section className="mt-6 rounded-[20px] border border-dashed border-line px-5 py-8 text-center">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-chip text-muted">
              <Icon name="users" size={20} />
            </span>
            <h2 className="mt-3 text-[17px] font-bold">No group yet</h2>
            <p className="mx-auto mt-1 max-w-[40ch] text-[13.5px] leading-relaxed text-muted">
              Join with an invite code or create a group for your course below.
            </p>
          </section>
        )}

        {groups.length > 0 && (
          <section className="mt-6">
            <p className="section-label mb-2 text-[11px] tracking-[1.4px]">Your groups</p>
            <div className="card divide-y divide-line">
              {groups.map((group) => (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => selectGroup(group.id)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-chip/50"
                >
                  <Avatar name={group.name} size={28} />
                  <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">
                    {group.name}
                  </span>
                  {group.id === activeGroup?.id ? (
                    <span className="chip chip-success">Active</span>
                  ) : (
                    <span className="text-[12px] font-semibold text-muted">Switch</span>
                  )}
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="mt-6 lg:hidden">
          <p className="section-label mb-2 text-[11px] tracking-[1.4px]">More</p>
          <div className="card divide-y divide-line">
            {[
              { to: '/schedule', label: 'Schedule', icon: 'calendar' as const },
              { to: '/leaderboard', label: 'Leaderboard', icon: 'trophy' as const },
              { to: '/settings', label: 'Settings', icon: 'settings' as const },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center gap-3 px-4 py-3.5 text-[14px] font-semibold"
              >
                <Icon name={item.icon} size={18} className="text-muted" />
                <span className="flex-1">{item.label}</span>
                <Icon name="chevron-right" size={16} className="text-muted" />
              </Link>
            ))}
          </div>
        </section>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <form onSubmit={handleCreate} className="card p-4 sm:p-5">
            <label
              className="section-label mb-2 block text-[11px] tracking-[1.4px]"
              htmlFor="new-group-name"
            >
              Create a group
            </label>
            <input
              id="new-group-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Group name"
              maxLength={60}
              className="field"
            />
            <button type="submit" className="btn-primary mt-3 w-full" disabled={busy !== null}>
              {busy === 'create' ? 'Creating…' : 'Create group'}
            </button>
            <p className="mt-2 text-[11.5px] text-muted">
              You become the first member and get an invite code.
            </p>
          </form>

          <form onSubmit={handleJoin} className="card p-4 sm:p-5">
            <label
              className="section-label mb-2 block text-[11px] tracking-[1.4px]"
              htmlFor="join-code"
            >
              Join with a code
            </label>
            <input
              id="join-code"
              value={code}
              onChange={(event) =>
                setCode(
                  event.target.value
                    .replace(/[^a-zA-Z0-9]/g, '')
                    .toUpperCase()
                    .slice(0, 6),
                )
              }
              placeholder="K7M2QX"
              maxLength={6}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              className="field text-[18px] font-bold uppercase tracking-[4px]"
            />
            <button type="submit" className="btn-secondary mt-3 w-full" disabled={busy !== null}>
              {busy === 'join' ? 'Joining…' : 'Join group'}
            </button>
            <p className="mt-2 text-[11.5px] text-muted">
              Ask a friend for the 6-character code.
            </p>
          </form>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={user?.email ?? 'You'} size={32} />
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold">
                {(user?.user_metadata?.full_name as string | undefined) ?? 'Signed in'}
              </p>
              <p className="truncate text-[11.5px] text-muted">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setBusy('signout')
              void signOut().catch((cause) => {
                setError(errorMessage(cause))
                setBusy(null)
              })
            }}
            disabled={busy !== null}
            className="btn-secondary h-10 px-4 text-[12.5px]"
          >
            {busy === 'signout' ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </div>
    </div>
  )
}
