/* eslint-disable react-hooks/set-state-in-effect -- comments are loaded from Supabase */
import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { errorMessage } from '../lib/errors'
import type { TaskComment } from '../lib/types'

/**
 * Comments of one task, kept live. The subscription only signals a change;
 * the list is refetched so ordering, author rows and deletes stay correct.
 * With a `limit` only the newest rows are loaded, but `total` stays exact.
 */
export function useTaskComments(taskId: string | null, limit?: number) {
  const [comments, setComments] = useState<TaskComment[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const generation = useRef(0)

  const load = useCallback(async () => {
    if (!taskId) return
    const request = ++generation.current
    const base = supabase
      .from('task_comments')
      .select('*', { count: 'exact' })
      .eq('task_id', taskId)
      .order('created_at', { ascending: limit === undefined })
    const query = limit === undefined ? base : base.limit(limit)
    const { data, count, error: loadError } = await query

    // Ignore responses from an older task or a request superseded by realtime.
    if (request !== generation.current) return
    if (loadError) {
      setError(errorMessage(loadError))
      setLoading(false)
      return
    }
    setComments(data ?? [])
    setTotal(count ?? data?.length ?? 0)
    setError(null)
    setLoading(false)
  }, [taskId, limit])

  useEffect(() => {
    generation.current += 1
    setComments([])
    setTotal(0)
    setError(null)

    if (!taskId) {
      setLoading(false)
      return
    }
    setLoading(true)

    const channel = supabase
      .channel(`comments:${taskId}:${limit ?? 'all'}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'task_comments', filter: `task_id=eq.${taskId}` },
        () => {
          void load()
        },
      )
      .subscribe()

    void load()
    return () => {
      generation.current += 1
      void supabase.removeChannel(channel)
    }
  }, [taskId, limit, load])

  return { comments, total, loading, error, refresh: load }
}
