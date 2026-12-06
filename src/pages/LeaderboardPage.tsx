/* eslint-disable react-hooks/set-state-in-effect -- the leaderboard is a server RPC */
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { format, getDay } from 'date-fns'
import { useAuth } from '../context/AuthContext'
import { useWorkspace } from '../context/WorkspaceContext'
import { Avatar } from '../components/Avatar'
import { EmptyState } from '../components/EmptyState'
import { Icon } from '../components/Icon'
import { errorMessage } from '../lib/errors'
import { supabase } from '../lib/supabase'
import type { LeaderboardEntry } from '../lib/types'

/** The last seven days, oldest first, ending today. */
function lastSevenDays(now: Date): { key: string; letter: string; isToday: boolean }[] {
  const weekday = getDay(now)
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - index))
    return {
      key: format(date, 'yyyy-MM-dd'),
      // Sunday … Saturday letters; the row walks the last seven days.
      letter: 'SMTWTFS'[(weekday + index - 6 + 7) % 7],
      isToday: index === 6,
    }
  })
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="card min-w-0 px-3.5 py-3.5 sm:px-4">
      <p className="truncate text-[19px] font-bold leading-tight tracking-[-0.5px] tabular-nums sm:text-[24px]">
        {value}
      </p>
      <p className="mt-1 text-[10.5px] leading-[1.3] text-muted sm:text-[12px]">{label}</p>
    </div>
  )
}

export function LeaderboardPage() {
  const { user } = useAuth()
  const { activeGroup, activeGroupId, tasks } = useWorkspace()
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!activeGroupId) return
    const { data, error: rpcError } = await supabase.rpc('group_leaderboard', {
      p_group_id: activeGroupId,
    })
    if (rpcError) {
      setError(errorMessage(rpcError))
      setLoading(false)
      return
    }
    setEntries(data ?? [])
    setError(null)
    setLoading(false)
  }, [activeGroupId])

  useEffect(() => {
    setLoading(true)
    setEntries([])
    void load()
  }, [load])

  // Points only change when a task is finished or reopened, so the count of
  // done tasks is enough to know when to refetch.
  const doneSignature = tasks
    .filter((task) => task.status === 'done')
    .map((task) => task.id)
    .sort()
    .join(',')

  useEffect(() => {
    if (!loading) void load()
  }, [doneSignature]) // eslint-disable-line react-hooks/exhaustive-deps -- refetch on task changes

  const week = lastSevenDays(new Date())
  const streakDays = new Set((entries.find((entry) => entry.user_id === user?.id)?.recent_days ?? []).map(String))
  const me = entries.find((entry) => entry.user_id === user?.id) ?? null
  const rank = entries.findIndex((entry) => entry.user_id === user?.id) + 1

  if (!activeGroup) {
    return (
      <div className="px-6 pb-10 pt-8 sm:px-8 lg:px-10 lg:pt-10 xl:px-12">
        <div className="mx-auto w-full max-w-[820px]">
          <p className="text-[13px] font-medium text-muted">{format(new Date(), 'EEE, d MMM')}</p>
          <h1 className="mt-3 text-[34px] font-bold tracking-[-1.2px] sm:text-[38px]">Leaderboard</h1>
          <div className="mt-8">
            <EmptyState
              icon="trophy"
              title="No group yet"
              description="Join or create a group to see who is on a streak."
              action={
                <Link to="/group" className="btn-primary">
                  Start or join a group
                </Link>
              }
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="px-6 pb-10 pt-8 sm:px-8 lg:px-10 lg:pt-10 xl:px-12">
      <div className="mx-auto w-full max-w-[820px]">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[13px] font-medium text-muted">{format(new Date(), 'EEE, d MMM')}</p>
          <p className="text-[13px] font-medium text-muted">{format(new Date(), 'MMMM')}</p>
        </div>

        <div className="mt-3">
          <h1 className="text-[32px] font-bold leading-[1.05] tracking-[-1.2px] sm:text-[36px] lg:text-[40px]">
            Leaderboard
          </h1>
          <p className="mt-2 text-[14.5px] text-muted">Friendly, not a race</p>
        </div>

        {error && (
          <p className="mt-5 flex items-start gap-2 rounded-[14px] bg-urgent/10 px-4 py-3 text-[13px] font-medium text-urgent">
            <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
            <span className="min-w-0 flex-1">{error}</span>
            <button
              type="button"
              className="shrink-0 font-semibold underline underline-offset-2"
              onClick={() => void load()}
            >
              Retry
            </button>
          </p>
        )}

        <div className="mt-6 grid grid-cols-3 gap-2.5 sm:gap-4">
          <Stat value={me ? me.streak_days : '–'} label="Day streak" />
          <Stat value={me ? Number(me.points) : '–'} label="Points" />
          <Stat value={rank > 0 ? `#${rank}` : '–'} label="In group" />
        </div>

        <div className="mt-7">
          <p className="section-label mb-2 text-[11px] tracking-[1.4px]">This month</p>
          {loading ? (
            <div className="card divide-y divide-line">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-[60px] animate-pulse" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <EmptyState
              icon="trophy"
              title="Nothing here yet"
              description="Finish a task before its deadline to earn points."
            />
          ) : (
            <ol className="card divide-y divide-line">
              {entries.map((entry, index) => {
                const isMe = entry.user_id === user?.id
                return (
                  <li
                    key={entry.user_id}
                    className={`flex items-center gap-3 px-4 py-3.5 sm:px-5 ${isMe ? 'bg-chip/70' : ''}`}
                  >
                    <span
                      className={`w-5 shrink-0 text-[13px] font-semibold tabular-nums ${
                        index < 3 ? 'text-ink' : 'text-muted'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <Avatar name={entry.display_name} size={32} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-bold">
                        {entry.display_name}
                        {isMe && (
                          <span className="ml-2 text-[11px] font-semibold text-muted">you</span>
                        )}
                      </span>
                      <span className="mt-0.5 block text-[12px] text-muted">
                        {Number(entry.on_time)} on time · {Number(entry.late)} late
                      </span>
                    </span>
                    <span className="text-[16px] font-bold tabular-nums">
                      {Number(entry.points)}
                    </span>
                  </li>
                )
              })}
            </ol>
          )}
        </div>

        <div className="mt-7">
          <p className="section-label mb-2 text-[11px] tracking-[1.4px]">Your streak</p>
          <div className="card flex items-center justify-between gap-1 px-4 py-4 sm:px-5">
            {week.map((day) => (
              <div key={day.key} className="flex flex-col items-center gap-1.5">
                <span
                  className={`grid h-9 w-9 place-items-center rounded-full ${
                    streakDays.has(day.key)
                      ? 'bg-success text-white'
                      : 'border border-dashed border-muted/50 text-muted/40'
                  }`}
                  aria-label={`${day.key}: ${streakDays.has(day.key) ? 'done' : 'no on-time finish'}`}
                >
                  <Icon name="check" size={15} strokeWidth={3} />
                </span>
                <span
                  className={`text-[10.5px] font-medium ${day.isToday ? 'text-ink' : 'text-muted'}`}
                >
                  {day.letter}
                </span>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
          Points come from finishing a task before its deadline. Nothing is lost when you are late.
        </p>
      </div>
    </div>
  )
}
