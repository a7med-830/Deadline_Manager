/* eslint-disable react-hooks/set-state-in-effect -- data loading, localStorage sync and realtime status are external-system effects */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { supabase } from '../lib/supabase'
import { errorMessage } from '../lib/errors'
import { sortByDeadline } from '../lib/dates'
import { nextCourseColor } from '../lib/courses'
import {
  toTask,
  type ClassInput,
  type ClassRow,
  type Course,
  type CourseInput,
  type Group,
  type Member,
  type Task,
  type TaskInput,
  type TaskStatus,
} from '../lib/types'
import { useAuth } from './AuthContext'

const ACTIVE_GROUP_KEY = 'deadlines.active-group'
const SKIP_KEY_PREFIX = 'deadlines.skip-onboarding.'

type RealtimeState = 'connecting' | 'connected' | 'disconnected'

type WorkspaceContextValue = {
  groups: Group[]
  memberships: Member[]
  members: Member[]
  tasks: Task[]
  courses: Course[]
  classes: ClassRow[]
  activeGroup: Group | null
  activeGroupId: string | null
  myDisplayName: string
  loading: boolean
  dataLoading: boolean
  error: string | null
  realtime: RealtimeState
  skipped: boolean
  selectGroup: (id: string) => void
  refresh: () => Promise<void>
  createGroup: (name: string) => Promise<{ id: string; name: string; invite_code: string }>
  joinGroup: (code: string) => Promise<{ id: string; name: string; invite_code: string }>
  rotateInviteCode: (groupId: string) => Promise<string>
  saveTask: (input: TaskInput, taskId?: string) => Promise<Task>
  deleteTask: (taskId: string) => Promise<void>
  setTaskStatus: (taskId: string, status: TaskStatus) => Promise<void>
  ensureCourse: (name: string) => Promise<Course | null>
  saveCourse: (input: CourseInput, courseId?: string) => Promise<Course>
  deleteCourse: (courseId: string) => Promise<void>
  saveClass: (input: ClassInput, classId?: string) => Promise<ClassRow>
  deleteClass: (classId: string) => Promise<void>
  skipOnboarding: () => void
  openOnboarding: () => void
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

async function fetchBase(userId: string) {
  const [groupsResult, membershipsResult] = await Promise.all([
    supabase.from('groups').select('*').order('created_at', { ascending: true }),
    supabase.from('members').select('*').eq('user_id', userId),
  ])
  if (groupsResult.error) throw groupsResult.error
  if (membershipsResult.error) throw membershipsResult.error
  return {
    groups: groupsResult.data ?? [],
    memberships: membershipsResult.data ?? [],
  }
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const skipKey = `${SKIP_KEY_PREFIX}${userId}`

  const [groups, setGroups] = useState<Group[]>([])
  const [memberships, setMemberships] = useState<Member[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [classes, setClasses] = useState<ClassRow[]>([])
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [dataLoading, setDataLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [realtime, setRealtime] = useState<RealtimeState>('connecting')
  const [skipped, setSkipped] = useState(() => localStorage.getItem(skipKey) === '1')

  useEffect(() => {
    let active = true

    if (!userId) {
      setGroups([])
      setMemberships([])
      setMembers([])
      setTasks([])
      setCourses([])
      setClasses([])
      setActiveGroupId(null)
      setLoading(false)
      setDataLoading(false)
      return () => {
        active = false
      }
    }

    setLoading(true)
    setError(null)

    void fetchBase(userId)
      .then((base) => {
        if (!active) return
        setGroups(base.groups)
        setMemberships(base.memberships)
        const stored = localStorage.getItem(ACTIVE_GROUP_KEY)
        const next =
          base.groups.find((group) => group.id === stored)?.id ?? base.groups[0]?.id ?? null
        setActiveGroupId(next)
      })
      .catch((cause) => {
        if (active) setError(errorMessage(cause))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [userId])

  useEffect(() => {
    if (activeGroupId) localStorage.setItem(ACTIVE_GROUP_KEY, activeGroupId)
    else localStorage.removeItem(ACTIVE_GROUP_KEY)
  }, [activeGroupId])

  useEffect(() => {
    setSkipped(userId ? localStorage.getItem(skipKey) === '1' : false)
  }, [skipKey, userId])

  const refreshGroups = useCallback(async () => {
    const base = await fetchBase(userId)
    setGroups(base.groups)
    setMemberships(base.memberships)
    setActiveGroupId((current) => {
      if (current && base.groups.some((group) => group.id === current)) return current
      return base.groups[0]?.id ?? null
    })
  }, [userId])

  const refreshActive = useCallback(
    async (silent = false) => {
      if (!activeGroupId) {
        setMembers([])
        setTasks([])
        setCourses([])
        setClasses([])
        return
      }

      if (!silent) setDataLoading(true)

      try {
        const [membersResult, tasksResult, coursesResult, classesResult] = await Promise.all([
          supabase
            .from('members')
            .select('*')
            .eq('group_id', activeGroupId)
            .order('display_name', { ascending: true }),
          supabase
            .from('tasks')
            .select('*, courses(name, color)')
            .eq('group_id', activeGroupId)
            .order('deadline', { ascending: true }),
          supabase
            .from('courses')
            .select('*')
            .eq('group_id', activeGroupId)
            .order('name', { ascending: true }),
          supabase
            .from('classes')
            .select('*')
            .eq('group_id', activeGroupId)
            .order('day', { ascending: true })
            .order('start_time', { ascending: true }),
        ])
        if (membersResult.error) throw membersResult.error
        if (tasksResult.error) throw tasksResult.error
        if (coursesResult.error) throw coursesResult.error
        if (classesResult.error) throw classesResult.error
        setMembers(membersResult.data ?? [])
        setTasks((tasksResult.data ?? []).map(toTask))
        setCourses(coursesResult.data ?? [])
        setClasses(classesResult.data ?? [])
        setError(null)
      } catch (cause) {
        setError(errorMessage(cause))
      } finally {
        if (!silent) setDataLoading(false)
      }
    },
    [activeGroupId],
  )

  useEffect(() => {
    void refreshActive(false)
  }, [refreshActive])

  useEffect(() => {
    if (!activeGroupId) {
      setRealtime('connecting')
      return
    }

    setRealtime('connecting')
    const channel = supabase
      .channel(`group:${activeGroupId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks', filter: `group_id=eq.${activeGroupId}` },
        () => {
          void refreshActive(true)
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'members', filter: `group_id=eq.${activeGroupId}` },
        () => {
          void refreshActive(true)
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'courses', filter: `group_id=eq.${activeGroupId}` },
        () => {
          void refreshActive(true)
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'classes', filter: `group_id=eq.${activeGroupId}` },
        () => {
          void refreshActive(true)
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setRealtime('connected')
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setRealtime('disconnected')
        }
      })

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [activeGroupId, refreshActive])

  const selectGroup = useCallback((id: string) => {
    setActiveGroupId(id)
  }, [])

  const createGroup = useCallback(
    async (name: string) => {
      const { data, error: rpcError } = await supabase.rpc('create_group', { p_name: name })
      if (rpcError) throw rpcError
      const group = data?.[0]
      if (!group) throw new Error('The group was not created. Please try again.')
      await refreshGroups()
      setActiveGroupId(group.id)
      localStorage.removeItem(skipKey)
      setSkipped(false)
      return group
    },
    [refreshGroups, skipKey],
  )

  const joinGroup = useCallback(
    async (code: string) => {
      const { data, error: rpcError } = await supabase.rpc('join_group', { p_code: code })
      if (rpcError) throw rpcError
      const group = data?.[0]
      if (!group) throw new Error('That invite code did not match a group.')
      await refreshGroups()
      setActiveGroupId(group.id)
      localStorage.removeItem(skipKey)
      setSkipped(false)
      return group
    },
    [refreshGroups, skipKey],
  )

  const rotateInviteCode = useCallback(async (groupId: string) => {
    const { data, error: rpcError } = await supabase.rpc('rotate_invite_code', {
      p_group_id: groupId,
    })
    if (rpcError) throw rpcError
    setGroups((current) =>
      current.map((group) => (group.id === groupId ? { ...group, invite_code: data } : group)),
    )
    return data
  }, [])

  const saveTask = useCallback(
    async (input: TaskInput, taskId?: string) => {
      if (!activeGroupId) throw new Error('Choose a group first.')

      const payload = { ...input, group_id: activeGroupId }
      const query = taskId
        ? supabase
            .from('tasks')
            .update(payload)
            .eq('id', taskId)
            .select('*, courses(name, color)')
            .single()
        : supabase
            .from('tasks')
            .insert(payload)
            .select('*, courses(name, color)')
            .single()

      const { data, error: saveError } = await query
      if (saveError) throw saveError
      if (!data) throw new Error('The task was not saved.')

      const task = toTask(data)
      setTasks((current) =>
        taskId
          ? current.map((item) => (item.id === task.id ? task : item))
          : sortByDeadline([...current, task]),
      )
      return task
    },
    [activeGroupId],
  )

  const deleteTask = useCallback(async (taskId: string) => {
    const { error: deleteError } = await supabase.from('tasks').delete().eq('id', taskId)
    if (deleteError) throw deleteError
    setTasks((current) => current.filter((task) => task.id !== taskId))
  }, [])

  const setTaskStatus = useCallback(async (taskId: string, status: TaskStatus) => {
    let snapshot: Task[] = []
    setTasks((current) => {
      snapshot = current
      return current.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status,
              completed_at: status === 'done' ? new Date().toISOString() : null,
            }
          : task,
      )
    })

    const { error: updateError } = await supabase
      .from('tasks')
      .update({ status })
      .eq('id', taskId)

    if (updateError) {
      setTasks(snapshot)
      throw updateError
    }
  }, [])

  const ensureCourse = useCallback(
    async (name: string) => {
      if (!activeGroupId) throw new Error('Choose a group first.')
      const clean = name.trim().slice(0, 60)
      if (!clean) return null

      const existing = courses.find(
        (course) => course.name.trim().toLowerCase() === clean.toLowerCase(),
      )
      if (existing) return existing

      const { data, error: insertError } = await supabase
        .from('courses')
        .insert({
          group_id: activeGroupId,
          name: clean,
          color: nextCourseColor(courses.length),
        })
        .select('*')
        .single()

      if (insertError) throw insertError
      if (!data) throw new Error('The course was not created.')

      setCourses((current) =>
        [...current, data].sort((a, b) => a.name.localeCompare(b.name)),
      )
      return data
    },
    [activeGroupId, courses],
  )

  const saveCourse = useCallback(
    async (input: CourseInput, courseId?: string) => {
      if (!activeGroupId) throw new Error('Choose a group first.')

      const query = courseId
        ? supabase
            .from('courses')
            .update({ name: input.name, color: input.color })
            .eq('id', courseId)
            .select('*')
            .single()
        : supabase
            .from('courses')
            .insert({ ...input, group_id: activeGroupId })
            .select('*')
            .single()

      const { data, error: saveError } = await query
      if (saveError) throw saveError
      if (!data) throw new Error('The course was not saved.')

      setCourses((current) => {
        const next = courseId
          ? current.map((course) => (course.id === data.id ? data : course))
          : [...current, data]
        return next.sort((a, b) => a.name.localeCompare(b.name))
      })
      if (courseId) await refreshActive(true)
      return data
    },
    [activeGroupId, refreshActive],
  )

  const deleteCourse = useCallback(
    async (courseId: string) => {
      const { error: deleteError } = await supabase
        .from('courses')
        .delete()
        .eq('id', courseId)
      if (deleteError) throw deleteError
      setCourses((current) => current.filter((course) => course.id !== courseId))
      await refreshActive(true)
    },
    [refreshActive],
  )

  const saveClass = useCallback(
    async (input: ClassInput, classId?: string) => {
      if (!activeGroupId) throw new Error('Choose a group first.')

      const query = classId
        ? supabase.from('classes').update(input).eq('id', classId).select('*').single()
        : supabase
            .from('classes')
            .insert({ ...input, group_id: activeGroupId })
            .select('*')
            .single()

      const { data, error: saveError } = await query
      if (saveError) throw saveError
      if (!data) throw new Error('The class was not saved.')

      setClasses((current) => {
        const next = classId
          ? current.map((item) => (item.id === data.id ? data : item))
          : [...current, data]
        return next.sort(
          (a, b) => a.day - b.day || a.start_time.localeCompare(b.start_time),
        )
      })
      return data
    },
    [activeGroupId],
  )

  const deleteClass = useCallback(async (classId: string) => {
    const { error: deleteError } = await supabase.from('classes').delete().eq('id', classId)
    if (deleteError) throw deleteError
    setClasses((current) => current.filter((item) => item.id !== classId))
  }, [])

  const skipOnboarding = useCallback(() => {
    localStorage.setItem(skipKey, '1')
    setSkipped(true)
  }, [skipKey])

  const openOnboarding = useCallback(() => {
    localStorage.removeItem(skipKey)
    setSkipped(false)
  }, [skipKey])

  const refresh = useCallback(async () => {
    await refreshGroups()
    await refreshActive(false)
  }, [refreshGroups, refreshActive])

  const activeGroup = groups.find((group) => group.id === activeGroupId) ?? null
  const myDisplayName =
    memberships.find((membership) => membership.group_id === activeGroupId)?.display_name ??
    (user?.user_metadata?.full_name as string | undefined) ??
    user?.email?.split('@')[0] ??
    'You'

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      groups,
      memberships,
      members,
      tasks,
      courses,
      classes,
      activeGroup,
      activeGroupId,
      myDisplayName,
      loading,
      dataLoading,
      error,
      realtime,
      skipped,
      selectGroup,
      refresh,
      createGroup,
      joinGroup,
      rotateInviteCode,
      saveTask,
      deleteTask,
      setTaskStatus,
      ensureCourse,
      saveCourse,
      deleteCourse,
      saveClass,
      deleteClass,
      skipOnboarding,
      openOnboarding,
    }),
    [
      groups,
      memberships,
      members,
      tasks,
      courses,
      classes,
      activeGroup,
      activeGroupId,
      myDisplayName,
      loading,
      dataLoading,
      error,
      realtime,
      skipped,
      selectGroup,
      refresh,
      createGroup,
      joinGroup,
      rotateInviteCode,
      saveTask,
      deleteTask,
      setTaskStatus,
      ensureCourse,
      saveCourse,
      deleteCourse,
      saveClass,
      deleteClass,
      skipOnboarding,
      openOnboarding,
    ],
  )

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext)
  if (!context) throw new Error('useWorkspace must be used inside WorkspaceProvider')
  return context
}
