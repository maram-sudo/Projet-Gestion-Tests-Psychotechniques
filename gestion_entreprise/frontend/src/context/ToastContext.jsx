import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'
import { uid } from '../utils/format'

const ToastContext = createContext(null)

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  const notify = useCallback(
    (type, title, message = '') => {
      const id = uid('toast')
      setToasts((current) => [
        ...current,
        { id, type, title, message },
      ].slice(-4))
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), 4200),
      )
    },
    [dismiss],
  )

  const value = useMemo(
    () => ({
      toasts,
      dismiss,
      notify,
      success: (title, message) => notify('success', title, message),
      error: (title, message) => notify('error', title, message),
      info: (title, message) => notify('info', title, message),
    }),
    [toasts, dismiss, notify],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((toast) => {
          const Icon = ICONS[toast.type] ?? Info
          return (
            <div
              key={toast.id}
              className={`toast ${toast.type === 'error' ? 'error' : ''}`}
            >
              <span className="toast-icon">
                <Icon size={17} strokeWidth={1.8} />
              </span>
              <div className="grow">
                <p className="toast-title">{toast.title}</p>
                {toast.message && (
                  <p className="toast-message">{toast.message}</p>
                )}
              </div>
              <button
                type="button"
                className="toast-close"
                onClick={() => dismiss(toast.id)}
                aria-label="Fermer la notification"
              >
                <X size={14} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast doit être utilisé dans ToastProvider')
  return context
}
