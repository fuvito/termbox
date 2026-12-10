import { type ReactNode, createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'

const ToastContext = createContext<(message: string) => void>(() => {})

// Short confirmations such as "Copied to clipboard". The message is announced to screen
// readers (role="status") and goes away by itself.
export function ToastProvider({ children, ms = 3000 }: { children: ReactNode; ms?: number }) {
  const [message, setMessage] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const show = useCallback(
    (m: string) => {
      setMessage(m)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setMessage(''), ms)
    },
    [ms],
  )
  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="tb-toast-region" role="status" aria-live="polite">
        {message && (
          <div className="tb-toast">
            <Icon name="check" size={18} />
            {message}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
