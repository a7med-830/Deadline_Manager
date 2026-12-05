import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useWorkspace } from './WorkspaceContext'
import { Sheet } from '../components/Sheet'
import { TaskForm } from '../components/TaskForm'

type UiContextValue = {
  openAddTask: (parentId?: string | null) => void
}

const UiContext = createContext<UiContextValue | null>(null)

export function UiProvider({ children }: { children: ReactNode }) {
  const { tasks } = useWorkspace()
  const [parentId, setParentId] = useState<string | null | undefined>(undefined)

  const openAddTask = useCallback((id: string | null = null) => setParentId(id), [])
  const close = useCallback(() => setParentId(undefined), [])

  const parentTask = useMemo(
    () => (parentId ? (tasks.find((task) => task.id === parentId) ?? null) : null),
    [parentId, tasks],
  )

  const value = useMemo(() => ({ openAddTask }), [openAddTask])

  return (
    <UiContext.Provider value={value}>
      {children}
      <Sheet
        open={parentId !== undefined}
        onClose={close}
        label={parentTask ? 'New subtask' : 'New task'}
      >
        <TaskForm parentTask={parentTask} onDone={close} />
      </Sheet>
    </UiContext.Provider>
  )
}

export function useUi(): UiContextValue {
  const context = useContext(UiContext)
  if (!context) throw new Error('useUi must be used inside UiProvider')
  return context
}
