/**
 * Modal for the voice-clone reference-audio library.
 *
 * Add copies a local mp3/wav into the plugin's data directory (the original
 * stays untouched). Picking a sample stages its id into the card's draft;
 * nothing is saved until the card is saved.
 * @module dsh-mimotts/client/CloneSampleModal
 */

import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { deleteCloneSample, fetchCloneSamples, saveCloneSample } from './api.ts'
import { ConfirmDeleteButton } from './ConfirmDeleteButton.tsx'
import type { CloneSamplesIndex } from '../settings.ts'
import type { MimottsLocaleKey } from './locales.ts'

/** Props of the clone-sample modal. */
export interface CloneSampleModalProps {
  /** Currently selected sample id. */
  currentId: string
  /** Whether the surrounding form is read-only. */
  disabled: boolean
  /** Stage a sample id into the card's draft. */
  onPick: (id: string) => void
  /** A sample was removed; the card can clear a stale selection. */
  onDeleted: (id: string) => void
  /** Close the modal. */
  onClose: () => void
  /** Localized copy. */
  t: (key: MimottsLocaleKey) => string
}

/** Render the modal. */
export function CloneSampleModal({ currentId, disabled, onPick, onDeleted, onClose, t }: CloneSampleModalProps) {
  const [index, setIndex] = useState<CloneSamplesIndex | null>(null)
  const [path, setPath] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    setError(null)
    fetchCloneSamples()
      .then(setIndex)
      .catch((failure: unknown) => setError(failure instanceof Error ? failure.message : String(failure)))
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  const onSave = useCallback(() => {
    if (busy || path.trim() === '' || name.trim() === '') return
    setBusy(true)
    setError(null)
    saveCloneSample(path.trim(), name.trim())
      .then((entry) => {
        setPath('')
        setName('')
        // 新加的样本直接选中，省得用户再点一次「用这个」。
        onPick(entry.id)
        load()
      })
      .catch((failure: unknown) => setError(failure instanceof Error ? failure.message : String(failure)))
      .finally(() => { setBusy(false) })
  }, [busy, path, name, onPick, load])

  const onDelete = useCallback((id: string) => {
    setError(null)
    deleteCloneSample(id)
      .then(() => { onDeleted(id); load() })
      .catch((failure: unknown) => setError(failure instanceof Error ? failure.message : String(failure)))
  }, [load, onDeleted])

  return createPortal(
    <div
      className="mimotts-modalBackdrop"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="mimotts-modal" role="dialog" aria-modal="true" aria-label={t('cloneSampleTitle')}>
        <div className="mimotts-modalHead">
          <h3 className="mimotts-modalTitle">{t('cloneSampleTitle')}</h3>
          <button type="button" className="mimotts-barButton" onClick={onClose} aria-label={t('close')}>×</button>
        </div>
        <p className="mimotts-auditionHint">{t('cloneSampleHint')}</p>
        {error !== null ? <p className="mimotts-fieldError" role="status">{error}</p> : null}
        <div className="mimotts-modalBody">
          {index === null || index.entries.length === 0
            ? <p className="mimotts-recButtonEmpty">{t('cloneSampleEmpty')}</p>
            : (
              <ul className="mimotts-voiceList">
                {index.entries.map(entry => (
                  <li key={entry.id} className="mimotts-voiceItem">
                    <div className="mimotts-voiceItemHead">
                      <strong className="mimotts-voiceName">
                        {entry.name}{entry.id === currentId ? ` · ${t('cloneCurrent')}` : ''}
                      </strong>
                      <span className="mimotts-voiceDate">
                        {new Date(entry.createdAt).toLocaleString()} · {Math.round(entry.bytes / 1024)} KB
                      </span>
                    </div>
                    <div className="mimotts-voiceActions">
                      <button
                        type="button"
                        className="mimotts-recButton"
                        disabled={disabled}
                        onClick={() => { onPick(entry.id); onClose() }}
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
        <div className="mimotts-sampleSave">
          <input
            className="mimotts-voiceNameInput"
            disabled={disabled || busy}
            value={path}
            placeholder={t('clonePathPlaceholder')}
            onChange={(event) => { setPath(event.target.value) }}
          />
          <input
            className="mimotts-voiceNameInput"
            disabled={disabled || busy}
            value={name}
            placeholder={t('cloneNamePlaceholder')}
            maxLength={50}
            onChange={(event) => { setName(event.target.value) }}
          />
          <button
            type="button"
            className="mimotts-recButton"
            disabled={disabled || busy || path.trim() === '' || name.trim() === ''}
            onClick={onSave}
          >
            {busy ? t('voiceSaving') : t('cloneAdd')}
          </button>
        </div>
        <p className="mimotts-auditionHint">{t('cloneSaveHint')}</p>
      </div>
    </div>,
    document.body,
  )
}
