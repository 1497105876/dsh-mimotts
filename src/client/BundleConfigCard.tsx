/**
 * The plugin's configuration card on the Plugins page: registered into the
 * `plugins.bundle.config` keyed slot (key = the npm package name), it renders
 * inside the bundle's detail page between its description and its rows. The
 * write-only API key (stored through the host credentials store), the MiMo
 * endpoint, model, voice (preset dropdown or clone sample), default style,
 * request budget — plus a sample player that previews the card's current
 * style and voice, including edits not yet saved.
 *
 * The card renders the shared settings form frame, so saving, discarding,
 * override badges, and read-only/unavailable handling follow the platform's
 * configuration-form conventions exactly. The Plugins page dispatches this
 * slot with `view: 'page'` only, but the entry stays honest about it.
 * @module dsh-mimotts/client/BundleConfigCard
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  SettingsForm, SettingsSecretField, SettingsValueField,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  AUDITION_TEXT, DEFAULT_MODE, DEFAULT_VOICE, DEFAULT_VOICE_DESIGN_PROMPT,
} from '../settings.ts'
import type { CloneSamplesIndex, TtsMode } from '../settings.ts'
import { fetchCloneSamples, TtsClientError } from './api.ts'
import { errorKeyFor } from './SpeakAction.tsx'
import { VoiceHistoryModal } from './VoiceHistoryModal.tsx'
import { CloneSampleModal } from './CloneSampleModal.tsx'
import type { MimottsLocaleKey } from './locales.ts'
import { PlayerBar } from './PlayerBar.tsx'
import type { BundleConfigCardProps } from './slots.ts'
import { useAudioPlayer } from './use-audio-player.ts'

/**
 * The official preset voices of `mimo-v2.5-tts` (Xiaomi MiMo speech-synthesis
 * docs, 预置音色列表). The voice id is what the API's `audio.voice` takes;
 * the display name is the docs' naming.
 */
const PRESET_VOICES: readonly { id: string; name: string }[] = [
  { id: 'mimo_default', name: 'MiMo-默认' },
  { id: '冰糖', name: '冰糖' },
  { id: '茉莉', name: '茉莉' },
  { id: '苏打', name: '苏打' },
  { id: '白桦', name: '白桦' },
  { id: 'Mia', name: 'Mia' },
  { id: 'Chloe', name: 'Chloe' },
  { id: 'Milo', name: 'Milo' },
  { id: 'Dean', name: 'Dean' },
]

/**
 * Render the plugin's configuration card.
 * @param props - localized copy, the staged form snapshot, and its actions.
 * @returns the configuration form with its sample player, or null for a view
 * this slot does not render (bundle configuration is page-only).
 */
export function BundleConfigCard({ view, useForm, edit, resetField, save, discard, synthesize, t }: BundleConfigCardProps) {
  const state = useForm(snapshot => snapshot)
  const [sampleUrl, setSampleUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<TtsClientError | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [sampleOpen, setSampleOpen] = useState(false)
  const [samples, setSamples] = useState<CloneSamplesIndex | null>(null)
  const player = useAudioPlayer(sampleUrl)
  const toggle = player.toggle
  const autoplay = useRef(false)
  const sampleRef = useRef<string | null>(null)
  sampleRef.current = sampleUrl

  // Release the sample object URL when the page closes.
  useEffect(() => () => {
    if (sampleRef.current !== null) URL.revokeObjectURL(sampleRef.current)
  }, [])

  useEffect(() => {
    if (sampleUrl === null || !autoplay.current) return
    autoplay.current = false
    toggle()
  }, [sampleUrl, toggle])

  const modeDraft = (state.mode.text.trim() || DEFAULT_MODE) as TtsMode
  const promptDraft = state.voiceDesignPrompt.text.trim() || DEFAULT_VOICE_DESIGN_PROMPT
  const designMode = modeDraft === 'voicedesign'

  // 样本库只在克隆模式下需要：用来把 id 换成能看懂的名字。
  const reloadSamples = useCallback(() => {
    fetchCloneSamples().then(setSamples).catch(() => { setSamples(null) })
  }, [])
  useEffect(() => {
    if (modeDraft === 'voiceclone') reloadSamples()
  }, [modeDraft, reloadSamples])

  const audition = useCallback(() => {
    if (busy) return
    setBusy(true)
    setFailure(null)
    void synthesize({
      text: AUDITION_TEXT,
      mode: modeDraft,
      voiceDesignPrompt: modeDraft === 'voicedesign' ? promptDraft : undefined,
      cloneSampleId: modeDraft === 'voiceclone' ? state.cloneSampleId.text.trim() || undefined : undefined,
      style: state.style.text.trim() === '' ? undefined : state.style.text,
      voice: state.voice.text.trim() === '' ? undefined : state.voice.text,
    }).then((blob) => {
      autoplay.current = true
      setBusy(false)
      setSampleUrl((previous) => {
        if (previous !== null) URL.revokeObjectURL(previous)
        return URL.createObjectURL(blob)
      })
    }).catch((error: unknown) => {
      setBusy(false)
      setFailure(error instanceof TtsClientError ? error : new TtsClientError('generic', String(error)))
    })
  }, [busy, modeDraft, promptDraft, state.cloneSampleId.text, state.style.text, state.voice.text, synthesize])

  if (view !== 'page') return null
  const disabled = !state.writable
  const failureKey: MimottsLocaleKey | null = failure === null ? null : errorKeyFor(failure)
  // A blank draft inherits the preset default, so the dropdown shows it; a
  // hand-edited custom voice outside the official list stays selectable.
  const voiceDraft = state.voice.text.trim() === '' ? DEFAULT_VOICE : state.voice.text
  const customVoice = PRESET_VOICES.some(voice => voice.id === voiceDraft)
    ? null
    : voiceDraft

  // 预置音色和风格拆成两段，按模式决定各自出现在主区还是高级区，
  // 保证任一字段在同一时刻只出现一次。
  const voiceField = (
    <div className="mimotts-selectField">
      <label className="mimotts-selectLabel" htmlFor="mimotts-voice-select">{t('voice')}</label>
      <select
        id="mimotts-voice-select"
        className="mimotts-select"
        disabled={disabled}
        value={voiceDraft}
        onChange={(event) => { edit('voice', event.target.value) }}
      >
        {PRESET_VOICES.map(voice => (
          <option key={voice.id} value={voice.id}>
            {voice.id === DEFAULT_VOICE ? `${voice.name}（默认）` : voice.name}
          </option>
        ))}
        {customVoice !== null ? <option value={customVoice}>{customVoice}</option> : null}
      </select>
      <p className="mimotts-auditionHint">{t('voiceHint')}</p>
    </div>
  )
  const styleField = (
    <SettingsValueField
      id="mimotts-style"
      label={t('style')}
      hint={t('styleHint')}
      overriddenLabel={t('overridden')}
      resetLabel={t('reset')}
      invalidLabel={t('invalidNumber')}
      disabled={disabled}
      {...state.style}
      onEdit={(text) => { edit('style', text) }}
      onReset={() => { resetField('style') }}
    />
  )
  const presetFields = (<>{voiceField}{styleField}</>)

  // 克隆模式：样本下拉（显示名字而非 id）+ 管理入口。风格字段由高级区提供，
  // 这里不再重复一份，避免同一个配置出现两个输入框。
  const selectedSampleId = state.cloneSampleId.text.trim()
  const selectedKnown = samples?.entries.some(entry => entry.id === selectedSampleId) ?? false
  const cloneFields = (
    <div className="mimotts-selectField">
      <label className="mimotts-selectLabel" htmlFor="mimotts-clone-sample">{t('cloneSample')}</label>
      <div className="mimotts-voiceButtons">
        <select
          id="mimotts-clone-sample"
          className="mimotts-select"
          disabled={disabled}
          value={selectedSampleId}
          onChange={(event) => { edit('cloneSampleId', event.target.value) }}
        >
          <option value="">{t('cloneNoSample')}</option>
          {(samples?.entries ?? []).map(entry => (
            <option key={entry.id} value={entry.id}>{entry.name}</option>
          ))}
          {/* 配置里存了一个库里已经没有的 id：保留下拉不停在空位上 */}
          {selectedSampleId !== '' && !selectedKnown
            ? <option value={selectedSampleId}>{t('cloneMissing')}</option>
            : null}
        </select>
        <button
          type="button"
          className="mimotts-recButton"
          disabled={disabled}
          onClick={() => { setSampleOpen(true) }}
        >
          {t('cloneManage')}
        </button>
      </div>
      <p className="mimotts-auditionHint">{t('cloneSampleHint')}</p>
    </div>
  )
  // 克隆模式下风格是主设置（决定克隆声音怎么说），放主区。
  const cloneFieldsWithStyle = (<>{cloneFields}{styleField}</>)
  return (
    <SettingsForm
      labels={{
        unavailable: t('unavailable'),
        readOnly: t('readOnly'),
        saveFailed: t('saveFailed'),
        save: t('save'),
        saving: t('saving'),
      }}
      state={state}
      onSave={save}
      onDiscard={discard}
    >
      <SettingsSecretField
        id="mimotts-api-key"
        label={t('apiKey')}
        hint={t('apiKeyHint')}
        text={state.apiKey.text}
        disabled={disabled}
        configured={state.apiKeyConfigured}
        stateLabel={state.apiKeyConfigured ? t('apiKeySet') : t('apiKeyUnset')}
        onEdit={(text) => { edit('apiKey', text) }}
      />
      <div className="mimotts-selectField">
        <label className="mimotts-selectLabel" htmlFor="mimotts-mode-select">{t('mode')}</label>
        <select
          id="mimotts-mode-select"
          className="mimotts-select"
          disabled={disabled}
          value={modeDraft}
          onChange={(event) => { edit('mode', event.target.value) }}
        >
          <option value="voiceclone">{t('modeClone')}</option>
          <option value="voicedesign">{t('modeDesign')}</option>
          <option value="tts">{t('modeTts')}</option>
        </select>
        <p className="mimotts-auditionHint">{t('modeHint')}</p>
      </div>
      {designMode
        ? (
          <div className="mimotts-textareaField">
            <label className="mimotts-selectLabel" htmlFor="mimotts-prompt">{t('voiceDesignPrompt')}</label>
            <textarea
              id="mimotts-prompt"
              className="mimotts-textarea"
              disabled={disabled}
              rows={5}
              value={promptDraft}
              onChange={(event) => { edit('voiceDesignPrompt', event.target.value) }}
            />
            <div className="mimotts-textareaFoot">
              <p className="mimotts-auditionHint">{t('voiceDesignPromptHint')}</p>
              <div className="mimotts-voiceButtons">
                <button
                  type="button"
                  className="mimotts-recButton"
                  disabled={disabled}
                  onClick={() => { resetField('voiceDesignPrompt') }}
                >
                  {t('resetDefault')}
                </button>
                <button
                  type="button"
                  className="mimotts-recButton"
                  disabled={disabled}
                  onClick={() => { setHistoryOpen(true) }}
                >
                  {t('voiceHistory')}
                </button>
              </div>
            </div>
          </div>
        )
        : modeDraft === 'voiceclone' ? cloneFieldsWithStyle : presetFields}
      {historyOpen && designMode
        ? (
          <VoiceHistoryModal
            currentPrompt={promptDraft}
            disabled={disabled}
            onPick={(prompt) => { edit('voiceDesignPrompt', prompt) }}
            onClose={() => { setHistoryOpen(false) }}
            t={t}
          />
        )
        : null}
      {sampleOpen && modeDraft === 'voiceclone'
        ? (
          <CloneSampleModal
            currentId={state.cloneSampleId.text}
            disabled={disabled}
            onPick={(id) => { edit('cloneSampleId', id) }}
            onDeleted={(id) => {
              // 删掉的正是当前选用项：清空草稿，免得配置指向不存在的样本。
              if (state.cloneSampleId.text.trim() === id) edit('cloneSampleId', '')
              reloadSamples()
            }}
            onClose={() => { setSampleOpen(false); reloadSamples() }}
            t={t}
          />
        )
        : null}
      <details className="mimotts-advanced">
        <summary className="mimotts-advancedSummary">{t('advanced')}</summary>
        <p className="mimotts-auditionHint">{t('advancedHint')}</p>
        <p className="mimotts-auditionHint" role="status">
          {state.apiKeyEnv !== undefined && state.apiKeyEnv.trim() !== ''
            ? `${t('apiKeyRef')} ${state.apiKeyEnv}`
            : t('apiKeyRefDefault')}
        </p>
        {/* 设计：音色+风格都只作降级用；克隆：风格在主区，这里只补预置音色 */}
        {designMode ? presetFields : modeDraft === 'voiceclone' ? voiceField : null}
        <SettingsValueField
          id="mimotts-max-chars"
          label={t('maxChars')}
          hint={t('maxCharsHint')}
          overriddenLabel={t('overridden')}
          resetLabel={t('reset')}
          invalidLabel={t('invalidNumber')}
          numeric
          disabled={disabled}
          {...state.maxChars}
          onEdit={(text) => { edit('maxChars', text) }}
          onReset={() => { resetField('maxChars') }}
        />
        <SettingsValueField
          id="mimotts-timeout"
          label={t('timeoutMs')}
          hint={t('timeoutMsHint')}
          overriddenLabel={t('overridden')}
          resetLabel={t('reset')}
          invalidLabel={t('invalidNumber')}
          numeric
          disabled={disabled}
          {...state.timeoutMs}
          onEdit={(text) => { edit('timeoutMs', text) }}
          onReset={() => { resetField('timeoutMs') }}
        />
      </details>
      <div className="mimotts-audition">
        <p className="mimotts-auditionHint">{t('auditionHint')}</p>
        <div className="mimotts-auditionRow">
          <button type="button" className="mimotts-auditionButton" disabled={busy} onClick={audition}>
            {busy ? t('auditioning') : t('audition')}
          </button>
          {sampleUrl !== null
            ? (
              <PlayerBar
                state={player.state}
                onToggle={player.toggle}
                onSeek={player.seek}
                labels={{ play: t('play'), pause: t('pause'), progress: t('progress') }}
              />
            )
            : null}
        </div>
        {failureKey !== null ? <p className="mimotts-fieldError" role="status">{t(failureKey)}</p> : null}
      </div>
    </SettingsForm>
  )
}
