import { useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/errors'
import { GoogleGlyph, Icon } from '../components/Icon'

function SampleTasks() {
  return (
    <div className="card divide-y divide-line px-5">
      <div className="flex items-center gap-3 py-3.5">
        <span className="h-5 w-5 shrink-0 rounded-full border-2 border-urgent" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold">Database report</p>
          <p className="text-[12px] text-muted">Due today, 11:59 PM</p>
        </div>
        <span className="chip chip-default">CS201</span>
      </div>
      <div className="flex items-center gap-3 py-3.5">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink text-surface">
          <Icon name="check" size={12} strokeWidth={3} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-muted line-through">Calculus quiz</p>
          <p className="text-[12px] text-muted">Done · 2 days early</p>
        </div>
        <span className="chip chip-success">Done</span>
      </div>
    </div>
  )
}

export function SignInPage() {
  const { signInWithGoogle, signInWithEmail } = useAuth()
  const [mode, setMode] = useState<'choose' | 'email'>('choose')
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleGoogle() {
    setError(null)
    setBusy(true)
    try {
      await signInWithGoogle()
    } catch (cause) {
      setError(errorMessage(cause))
      setBusy(false)
    }
  }

  async function handleEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clean = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError('Enter a valid email address.')
      return
    }
    setError(null)
    setBusy(true)
    try {
      await signInWithEmail(clean)
      setSent(true)
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh justify-center bg-bg sm:items-center sm:p-6">
      <div className="flex min-h-dvh w-full max-w-[440px] flex-col bg-surface px-8 pb-8 pt-12 sm:min-h-[760px] sm:rounded-[34px] sm:border sm:border-line sm:px-9 sm:shadow-[0_24px_80px_rgba(0,0,0,0.10)]">
        <span className="flex h-14 w-14 items-center justify-center rounded-[17px] bg-inverse text-on-inverse">
          <Icon name="check" size={28} strokeWidth={3} />
        </span>

        <h1 className="mt-6 text-[36px] font-bold leading-none tracking-[-1.4px]">Deadlines</h1>
        <p className="mt-3 text-[15.5px] leading-relaxed text-muted">
          Assignments and group projects, tracked together with your friends.
        </p>

        <div className="mt-7">
          <SampleTasks />
        </div>

        <div className="flex-1" />

        {mode === 'choose' ? (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => void handleGoogle()}
              disabled={busy}
              className="btn-secondary w-full"
            >
              <GoogleGlyph size={17} />
              Continue with Google
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null)
                setMode('email')
              }}
              disabled={busy}
              className="btn-primary w-full"
            >
              Continue with email
            </button>
          </div>
        ) : sent ? (
          <div className="rounded-[20px] border border-line px-5 py-6 text-center">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-chip text-ink">
              <Icon name="mail" size={20} />
            </span>
            <h2 className="mt-3 text-[16px] font-bold">Check your inbox</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              We sent a sign-in link to <span className="font-semibold text-ink">{email.trim()}</span>.
              Open it in this browser to continue.
            </p>
            <button
              type="button"
              onClick={() => {
                setSent(false)
                setEmail('')
              }}
              className="mt-4 text-[12.5px] font-semibold text-muted underline underline-offset-2 hover:text-ink"
            >
              Use a different email
            </button>
          </div>
        ) : (
          <form onSubmit={handleEmail} className="space-y-3">
            <label className="section-label block" htmlFor="signin-email">
              Email
            </label>
            <input
              id="signin-email"
              type="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@university.edu"
              className="field"
              disabled={busy}
            />
            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? 'Sending…' : 'Send sign-in link'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('choose')
                setError(null)
              }}
              className="w-full py-1 text-[12.5px] font-semibold text-muted hover:text-ink"
            >
              Back
            </button>
          </form>
        )}

        {error && (
          <p className="mt-3 flex items-start gap-2 rounded-[14px] bg-urgent/10 px-3.5 py-2.5 text-[12px] font-medium text-urgent">
            <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
            {error}
          </p>
        )}

        <p className="mt-5 text-center text-[11.5px] text-muted">
          No passwords. We email you a sign-in link.
        </p>
      </div>
    </div>
  )
}
