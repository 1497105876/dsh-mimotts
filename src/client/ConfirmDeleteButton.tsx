/**
 * A delete button that asks once more before acting.
 *
 * First press arms it (the label turns into a confirmation question); a second
 * press within three seconds runs the delete. Any other interaction or the
 * timeout disarms it. Kept as an inline two-step instead of a modal so a
 * mis-click on a long history list costs one extra click, not a dialog.
 * @module dsh-mimotts/client/ConfirmDeleteButton
 */

import { useEffect, useRef, useState } from 'react'

/** How long the armed state survives without a second press. */
const ARM_TIMEOUT_MS = 3000

/** Props of the two-step delete button. */
export interface ConfirmDeleteButtonProps {
  /** Idle label (e.g. 删除). */
  label: string
  /** Armed label (e.g. 确认删除？). */
  confirmLabel: string
  /** Runs only on the second press. */
  onConfirm: () => void
  /** Extra class names; defaults to the plugin's small button. */
  className?: string
  /** Disables the button entirely. */
  disabled?: boolean
}

/** Render the two-step delete button. */
export function ConfirmDeleteButton({
  label, confirmLabel, onConfirm, className = 'mimotts-recButton', disabled = false,
}: ConfirmDeleteButtonProps) {
  const [armed, setArmed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current)
  }, [])

  const onClick = (): void => {
    if (!armed) {
      setArmed(true)
      if (timer.current !== null) clearTimeout(timer.current)
      timer.current = setTimeout(() => { setArmed(false) }, ARM_TIMEOUT_MS)
      return
    }
    if (timer.current !== null) clearTimeout(timer.current)
    setArmed(false)
    onConfirm()
  }

  return (
    <button
      type="button"
      className={armed ? `${className} mimotts-confirmArmed` : className}
      disabled={disabled}
      onClick={onClick}
    >
      {armed ? confirmLabel : label}
    </button>
  )
}
