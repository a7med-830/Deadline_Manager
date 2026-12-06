/* eslint-disable react-hooks/set-state-in-effect -- the calendar token is loaded from Supabase */
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'
import { useWorkspace } from '../context/WorkspaceContext'
import { Avatar } from '../components/Avatar'
import { Icon } from '../components/Icon'
import { Sheet } from '../components/Sheet'
import { errorMessage } from '../lib/errors'
import { supabase } from '../lib/supabase'
import { currentTheme, setTheme, type Theme } from '../lib/theme'

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: () => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
        checked ? 'bg-inverse' : 'bg-chip'
      }`}
    >
      <span
        className={`absolute top-1 h-5 w-5 rounded-full bg-surface shadow-sm transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  )
}

function SettingsRow({
  title,
  children,
  divided = true,
}: {
  title: string
  children?: ReactNode
  divided?: boolean
}) {
  return (
    <div
      className={`flex min-h-[52px] items-center justify-between gap-4 px-4 py-3 ${
        divided ? 'border-b border-line' : ''
      }`}
    >
      <span className="text-[14px] font-medium">{title}</span>
      {children}
    </div>
  )
}

export function SettingsPage() {
  const { user, signOut } = useAuth()
  const { activeGroup, myDisplayName } = useWorkspace()
  const [theme, setThemeState] = useState<Theme>(currentTheme)
  const [token, setToken] = useState<string | null>(null)
  const [calendarLoading, setCalendarLoading] = useState(true)
  const [calendarError, setCalendarError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [copyFallback, setCopyFallback] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [showPoints, setShowPoints] = useState(false)

  const loadToken = useCallback(async () => {
    setCalendarLoading(true)
    const { data, error } = await supabase.rpc('calendar_feed_token')
    if (error) {
      setCalendarError(errorMessage(error))
      setCalendarLoading(false)
      return
    }
    setToken(data)
    setCalendarError(null)
    setCalendarLoading(false)
  }, [])

  useEffect(() => {
    void loadToken()
  }, [loadToken])

  const feedUrl = token
    ? `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/calendar?token=${token}`
    : null

  function changeTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    setThemeState(next)
  }

  async function copyFeed() {
    if (!feedUrl) return
    try {
      await navigator.clipboard.writeText(feedUrl)
      setCopyFallback(false)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Embedded browsers and some privacy settings deny the Clipboard API.
      // Keep the action useful by revealing a selectable field instead.
      setCopyFallback(true)
      window.requestAnimationFrame(() => {
        const input = document.getElementById('ics-feed-url')
        if (input instanceof HTMLInputElement) {
          input.focus()
          input.select()
        }
      })
    }
  }

  async function resetFeed() {
    if (!window.confirm('Reset the calendar feed link? Calendars using the old link will stop updating.')) {
      return
    }
    setResetting(true)
    setCalendarError(null)
    const { data, error } = await supabase.rpc('rotate_calendar_feed_token')
    if (error) setCalendarError(errorMessage(error))
    else {
      setToken(data)
      setCopied(false)
      setCopyFallback(false)
    }
    setResetting(false)
  }

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await signOut()
    } catch (cause) {
      setCalendarError(errorMessage(cause))
      setSigningOut(false)
    }
  }

  return (
    <div className="px-6 pb-10 pt-8 sm:px-8 lg:px-10 lg:pt-10 xl:px-12">
      <div className="mx-auto w-full max-w-[760px]">
        <h1 className="text-[32px] font-bold leading-[1.05] tracking-[-1.2px] sm:text-[36px] lg:text-[40px]">
          Settings
        </h1>

        <section className="card mt-6 flex items-center gap-3.5 px-4 py-4 sm:px-5">
          <Avatar name={myDisplayName} size={42} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold">{myDisplayName}</p>
            <p className="truncate text-[12.5px] text-muted">{user?.email}</p>
          </div>
          {activeGroup && <span className="chip chip-default shrink-0">{activeGroup.name}</span>}
        </section>

        <section className="mt-7">
          <p className="section-label mb-2 text-[11px] tracking-[1.4px]">App</p>
          <div className="card">
            <SettingsRow title="Dark mode">
              <Toggle checked={theme === 'dark'} onChange={changeTheme} label="Dark mode" />
            </SettingsRow>
            <SettingsRow title="Language" divided={false}>
              <span className="text-[13px] text-muted">English</span>
            </SettingsRow>
          </div>
        </section>

        <section className="mt-7">
          <p className="section-label mb-2 text-[11px] tracking-[1.4px]">Calendar</p>
          <div className="card">
            <SettingsRow title="ICS feed link">
              <button
                type="button"
                onClick={() => void copyFeed()}
                disabled={!feedUrl || calendarLoading}
                className="chip chip-default h-8 px-3 text-[12px] disabled:opacity-50"
              >
                <Icon name={copied ? 'check' : 'copy'} size={13} />
                {calendarLoading ? 'Preparing…' : copied ? 'Copied' : 'Copy'}
              </button>
            </SettingsRow>
            {feedUrl ? (
              <a
                href={`${feedUrl}&download=1`}
                className="flex min-h-[52px] items-center justify-between gap-4 border-b border-line px-4 py-3 text-[14px] font-medium transition-colors hover:bg-chip/40"
              >
                Download .ics
                <Icon name="download" size={16} className="text-muted" />
              </a>
            ) : (
              <div className="flex min-h-[52px] items-center justify-between border-b border-line px-4 py-3 text-[14px] text-muted">
                Download .ics
                <Icon name="download" size={16} />
              </div>
            )}
            <SettingsRow title="Reset feed link" divided={false}>
              <button
                type="button"
                onClick={() => void resetFeed()}
                disabled={resetting || calendarLoading}
                className="text-[12px] font-semibold text-muted hover:text-ink disabled:opacity-50"
              >
                {resetting ? 'Resetting…' : 'Reset'}
              </button>
            </SettingsRow>
          </div>
          {copyFallback && feedUrl && (
            <div className="mt-3">
              <label htmlFor="ics-feed-url" className="section-label mb-2 block text-[11px] tracking-[1.4px]">
                Select and copy the feed link
              </label>
              <input
                id="ics-feed-url"
                className="field font-mono text-[11px]"
                value={feedUrl}
                readOnly
                onFocus={(event) => event.target.select()}
              />
              <p className="mt-2 text-[12px] text-muted">
                Clipboard access was blocked, so the link is selected for manual copying.
              </p>
            </div>
          )}
          <p className="mt-2.5 text-[12px] leading-relaxed text-muted">
            In Google Calendar, choose Other calendars → From URL and paste the feed link. It includes
            only groups you belong to. Keep the link private.
          </p>
          {calendarError && (
            <div className="mt-3 flex items-start gap-2 rounded-[14px] bg-urgent/10 px-4 py-3 text-[13px] font-medium text-urgent">
              <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
              <span className="min-w-0 flex-1">{calendarError}</span>
              <button
                type="button"
                onClick={() => void loadToken()}
                className="shrink-0 font-semibold underline underline-offset-2"
              >
                Retry
              </button>
            </div>
          )}
        </section>

        <section className="mt-7">
          <p className="section-label mb-2 text-[11px] tracking-[1.4px]">Account</p>
          <div className="card">
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              className="flex min-h-[52px] w-full items-center px-4 py-3 text-left text-[14px] font-medium text-urgent disabled:opacity-50"
            >
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </section>

        <section className="mt-7">
          <p className="section-label mb-2 text-[11px] tracking-[1.4px]">About</p>
          <div className="card">
            <SettingsRow title="Version">
              <span className="text-[13px] text-muted">1.0.0</span>
            </SettingsRow>
            <button
              type="button"
              onClick={() => setShowPoints(true)}
              className="flex min-h-[52px] w-full items-center justify-between px-4 py-3 text-left text-[14px] font-medium"
            >
              How points work
              <Icon name="chevron-right" size={16} className="text-muted" />
            </button>
          </div>
        </section>
      </div>

      <Sheet open={showPoints} onClose={() => setShowPoints(false)} label="How points work">
        <div className="px-6 pb-7 pt-3 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[22px] font-bold tracking-[-0.5px]">Friendly, not a race</h2>
              <p className="mt-1 text-[13px] text-muted">A small nudge to finish things on time.</p>
            </div>
            <button
              type="button"
              className="icon-button -mr-2"
              onClick={() => setShowPoints(false)}
              aria-label="Close"
            >
              <Icon name="x" size={19} />
            </button>
          </div>
          <ul className="mt-5 space-y-3 text-[14px] leading-relaxed">
            <li className="rounded-[16px] bg-chip px-4 py-3">
              Finish a task before its deadline to earn <strong>20 points</strong>.
            </li>
            <li className="rounded-[16px] bg-chip px-4 py-3">
              Finishing late earns no points, but <strong>nothing is lost</strong>.
            </li>
            <li className="rounded-[16px] bg-chip px-4 py-3">
              A streak counts consecutive days with at least one on-time finish.
            </li>
            <li className="rounded-[16px] bg-chip px-4 py-3">
              Points are calculated by the database and cannot be edited in the app.
            </li>
          </ul>
        </div>
      </Sheet>
    </div>
  )
}
