import { useState, type FormEvent } from 'react'
import { useWorkspace } from '../context/WorkspaceContext'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/errors'
import { Icon, Wordmark } from '../components/Icon'

export function OnboardingPage() {
  const { createGroup, joinGroup, skipOnboarding } = useWorkspace()
  const { user } = useAuth()
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState<'join' | 'create' | null>(null)
  const [error, setError] = useState<string | null>(null)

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
    } catch (cause) {
      setError(errorMessage(cause))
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
    } catch (cause) {
      setError(errorMessage(cause))
      setBusy(null)
    }
  }

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ??
    user?.email?.split('@')[0] ??
    'there'

  return (
    <div className="flex min-h-dvh justify-center bg-bg sm:items-center sm:p-6">
      <div className="flex min-h-dvh w-full max-w-[480px] flex-col bg-surface px-7 pb-10 pt-8 sm:min-h-0 sm:rounded-[34px] sm:border sm:border-line sm:px-9 sm:py-9 sm:shadow-[0_24px_80px_rgba(0,0,0,0.10)]">
        <div className="flex items-center justify-between">
          <span className="text-[12.5px] font-medium text-muted">Getting started</span>
          <button
            type="button"
            onClick={skipOnboarding}
            className="text-[13px] font-semibold text-muted hover:text-ink"
          >
            Skip
          </button>
        </div>

        <h1 className="mt-7 text-[34px] font-bold leading-[1.05] tracking-[-1.2px]">
          Join your group
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          Hi {displayName}. Use the code your friend sent you, or start a new group.
        </p>

        <form onSubmit={handleJoin} className="card mt-6 p-4">
          <label className="section-label mb-2 block text-[11px] tracking-[1.4px]" htmlFor="invite">
            Invite code
          </label>
          <input
            id="invite"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6))}
            placeholder="K7M2QX"
            maxLength={6}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            className="field text-[20px] font-bold tracking-[6px] uppercase"
            aria-describedby="invite-help"
          />
          <button type="submit" className="btn-primary mt-3 w-full" disabled={busy !== null}>
            {busy === 'join' ? 'Joining…' : 'Join group'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-[12px] text-muted">
          <span className="h-px flex-1 bg-line" />
          or
          <span className="h-px flex-1 bg-line" />
        </div>

        <form onSubmit={handleCreate} className="card p-4">
          <label className="section-label mb-2 block text-[11px] tracking-[1.4px]" htmlFor="group-name">
            New group
          </label>
          <input
            id="group-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Group name"
            maxLength={60}
            className="field"
          />
          <button type="submit" className="btn-secondary mt-3 w-full" disabled={busy !== null}>
            {busy === 'create' ? 'Creating…' : 'Create a group'}
          </button>
        </form>

        {error && (
          <p className="mt-4 flex items-start gap-2 rounded-[14px] bg-urgent/10 px-4 py-3 text-[13px] font-medium text-urgent">
            <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
            {error}
          </p>
        )}

        <p className="mt-5 text-[12px] leading-relaxed text-muted">
          You can be in more than one group later. A group sees only its own tasks.
        </p>

        <div className="flex-1" />

        <div className="mt-8 flex items-center justify-between border-t border-line pt-5">
          <Wordmark className="scale-90 origin-left" />
          <span className="text-[11.5px] text-muted">Trouble? Ask the group owner.</span>
        </div>
      </div>
    </div>
  )
}
