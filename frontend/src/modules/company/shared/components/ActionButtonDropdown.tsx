import { useState, useRef, useEffect, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'

interface ActionItem {
  label: string
  onClick: () => void
  danger?: boolean
}

interface Props {
  actions: ActionItem[]
}

const MENU_WIDTH = 176 // w-44

/**
 * Row action menu. The menu is rendered in a portal with fixed positioning,
 * so table wrappers with overflow (scroll / clip) can't push it out of line
 * with its trigger. It flips upward near the bottom of the viewport.
 */
const ActionDropdown = ({ actions }: Props) => {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number }>({ left: 0 })
  const btnRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useLayoutEffect(() => {
    if (!open || !btnRef.current) return
    const r = btnRef.current.getBoundingClientRect()
    const left = Math.max(8, Math.min(r.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8))
    const estimatedHeight = actions.length * 36 + 8
    const flip = r.bottom + estimatedHeight + 8 > window.innerHeight && r.top > estimatedHeight
    setPos(flip ? { bottom: window.innerHeight - r.top + 4, left } : { top: r.bottom + 4, left })
  }, [open, actions.length])

  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const handleClick = (e: MouseEvent) => {
      const t = e.target as Node
      if (!btnRef.current?.contains(t) && !menuRef.current?.contains(t)) close()
    }
    document.addEventListener('click', handleClick)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('click', handleClick)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  return (
    <div className="relative inline-block">
      <button
        ref={btnRef}
        type="button"
        aria-label="Row actions"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          setOpen((p) => !p)
        }}
        className="p-1 rounded hover:bg-gray-100"
      >
        ⋮
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ position: 'fixed', top: pos.top, bottom: pos.bottom, left: pos.left, width: MENU_WIDTH }}
            className="bg-white border rounded-xl shadow-lg z-50"
          >
            {actions.map((action, i) => (
              <button
                key={i}
                role="menuitem"
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  action.onClick()
                  setOpen(false)
                }}
                className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-100 ${
                  action.danger ? 'text-red-500' : ''
                }`}
              >
                {action.label}
              </button>
            ))}
          </div>,
          document.body
        )}
    </div>
  )
}

export default ActionDropdown
