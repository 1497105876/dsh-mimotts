/**
 * Small modal over the Plugins-page card: hand-saved voice descriptions.
 *
 * The list loads on open only, and nothing is written unless the user presses
 * Save. Picking an entry stages its prompt into the card's draft (it does not
 * save by itself), so the user still reviews and saves the form as usual.
 * @module dsh-mimotts/client/VoiceHistoryModal
 */

import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { deleteVoice, fetchVoices, saveVoice } from './api.ts'
import { ConfirmDeleteButton } from './ConfirmDeleteButton.tsx'
import type { SavedVoicesIndex } from '../settings.ts'
import type { MimottsLocaleKey } from './locales.ts'

/** Props of the saved-voices modal. */
export interface VoiceHistoryModalProps {
  /** The prompt currently staged on the card, offered as the save default. */
  currentPrompt: string
  /** Whether the surrounding form is read-only. */
  disabled: boolean
  /** Stage a saved prompt into the card's draft. */
  onPick: (prompt: string) => void
  /** Close the modal. */
  onClose: () => void
  /** Localized copy. */
  t: (key: MimottsLocaleKey) => string
}

/** Render the modal, or null when it is not mounted. */
export function VoiceHistoryModal({ currentPrompt, disabled, onPick, onClose, t }: VoiceHistoryModalProps) {
  const [index, setIndex] = useState<SavedVoicesIndex | null>(null)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    setError(null)
    fetchVoices()
      .then(setIndex)
      .catch((failure: unknown) => setError(failure instanceof Error ? failure.message : String(failure)))
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    // 弹窗开着时别让背景跟着滚。
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  const onSave = useCallback(() => {
    if (busy || name.trim() === '' || currentPrompt.trim() === '') return
    setBusy(true)
    setError(null)
    saveVoice(name, currentPrompt)
      .then(() => { setName(''); load() })
      .catch((failure: unknown) => setError(failure instanceof Error ? failure.message : String(failure)))
      .finally(() => { setBusy(false) })
  }, [busy, name, currentPrompt, load])

  const onDelete = useCallback((id: string) => {
    setError(null)
    deleteVoice(id)
      .then(load)
      .catch((failure: unknown) => setError(failure instanceof Error ? failure.message : String(failure)))
  }, [load])

  return createPortal(
    <div
      className="mimotts-modalBackdrop"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="mimotts-modal" role="dialog" aria-modal="true" aria-label={t('voiceHistoryTitle')}>
        <div className="mimotts-modalHead">
          <h3 className="mimotts-modalTitle">{t('voiceHistoryTitle')}</h3>
          <button type="button" className="mimotts-barButton" onClick={onClose} aria-label={t('close')}>×</button>
        </div>
        <p className="mimotts-auditionHint">{t('voiceHistoryHint')}</p>
        {error !== null ? <p className="mimotts-fieldError" role="status">{error}</p> : null}
        <div className="mimotts-modalBody">
          {index === null || index.entries.length === 0
            ? <p className="mimotts-recButtonEmpty">{t('voiceHistoryEmpty')}</p>
            : (
              <ul className="mimotts-voiceList">
                {index.entries.map(entry => (
                  <li key={entry.id} className="mimotts-voiceItem">
                    <div className="mimotts-voiceItemHead">
                      <strong className="mimotts-voiceName">{entry.name}</strong>
                      <span className="mimotts-voiceDate">{new Date(entry.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="mimotts-voicePrompt" title={entry.prompt}>{entry.prompt}</p>
                    <div className="mimotts-voiceActions">
                      <button
                        type="button"
                        className="mimotts-recButton"
                        disabled={disabled}
                        onClick={() => { onPick(entry.prompt); onClose() }}
                      >
                        {t('voiceUse')}
                      </button>
                      <ConfirmDeleteButton
                        label={t('deleteVersion')}
                        confirmLabel={t('confirmDelete')}
                        onConfirm={() => { onDelete(entry.id) }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
        </div>
        <div className="mimotts-voiceSaveRow">
          <input
            className="mimotts-voiceNameInput"
            disabled={disabled || busy}
            value={name}
            placeholder={t('voiceNamePlaceholder')}
            maxLength={50}
            onChange={(event) => { setName(event.target.value) }}
          />
          <button
            type="button"
            className="mimotts-recButton"
            disabled={disabled || busy || name.trim() === '' || currentPrompt.trim() === ''}
            onClick={onSave}
          >
            {busy ? t('voiceSaving') : t('voiceSaveCurrent')}
          </button>
        </div>
        <p className="mimotts-auditionHint">{t('voiceSaveHint')}</p>
      </div>
    </div>,
    document.body,
  )
}
