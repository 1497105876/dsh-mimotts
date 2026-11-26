import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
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
import { useCallback, useEffect, useRef, useState } from 'react';
import { SettingsForm, SettingsSecretField, SettingsValueField, } from '@deepseek-ai/dsh-client-ui-primitives';
import { AUDITION_TEXT, DEFAULT_MODE, DEFAULT_VOICE, DEFAULT_VOICE_DESIGN_PROMPT, } from "../settings.js";
import { fetchCloneSamples, TtsClientError } from "./api.js";
import { errorKeyFor } from "./SpeakAction.js";
import { VoiceHistoryModal } from "./VoiceHistoryModal.js";
import { CloneSampleModal } from "./CloneSampleModal.js";
import { PlayerBar } from "./PlayerBar.js";
import { useAudioPlayer } from "./use-audio-player.js";
/**
 * The official preset voices of `mimo-v2.5-tts` (Xiaomi MiMo speech-synthesis
 * docs, 预置音色列表). The voice id is what the API's `audio.voice` takes;
 * the display name is the docs' naming.
 */
const PRESET_VOICES = [
    { id: 'mimo_default', name: 'MiMo-默认' },
    { id: '冰糖', name: '冰糖' },
    { id: '茉莉', name: '茉莉' },
    { id: '苏打', name: '苏打' },
    { id: '白桦', name: '白桦' },
    { id: 'Mia', name: 'Mia' },
    { id: 'Chloe', name: 'Chloe' },
    { id: 'Milo', name: 'Milo' },
    { id: 'Dean', name: 'Dean' },
];
/**
 * Render the plugin's configuration card.
 * @param props - localized copy, the staged form snapshot, and its actions.
 * @returns the configuration form with its sample player, or null for a view
 * this slot does not render (bundle configuration is page-only).
 */
export function BundleConfigCard({ view, useForm, edit, resetField, save, discard, synthesize, t }) {
    const state = useForm(snapshot => snapshot);
    const [sampleUrl, setSampleUrl] = useState(null);
    const [busy, setBusy] = useState(false);
    const [failure, setFailure] = useState(null);
    const [historyOpen, setHistoryOpen] = useState(false);
    const [sampleOpen, setSampleOpen] = useState(false);
    const [samples, setSamples] = useState(null);
    const player = useAudioPlayer(sampleUrl);
    const toggle = player.toggle;
    const autoplay = useRef(false);
    const sampleRef = useRef(null);
    sampleRef.current = sampleUrl;
    // Release the sample object URL when the page closes.
    useEffect(() => () => {
        if (sampleRef.current !== null)
            URL.revokeObjectURL(sampleRef.current);
    }, []);
    useEffect(() => {
        if (sampleUrl === null || !autoplay.current)
            return;
        autoplay.current = false;
        toggle();
    }, [sampleUrl, toggle]);
    const modeDraft = (state.mode.text.trim() || DEFAULT_MODE);
    const promptDraft = state.voiceDesignPrompt.text.trim() || DEFAULT_VOICE_DESIGN_PROMPT;
    const designMode = modeDraft === 'voicedesign';
    // 样本库只在克隆模式下需要：用来把 id 换成能看懂的名字。
    const reloadSamples = useCallback(() => {
        fetchCloneSamples().then(setSamples).catch(() => { setSamples(null); });
    }, []);
    useEffect(() => {
        if (modeDraft === 'voiceclone')
            reloadSamples();
    }, [modeDraft, reloadSamples]);
    const audition = useCallback(() => {
        if (busy)
            return;
        setBusy(true);
        setFailure(null);
        void synthesize({
            text: AUDITION_TEXT,
            mode: modeDraft,
            voiceDesignPrompt: modeDraft === 'voicedesign' ? promptDraft : undefined,
            cloneSampleId: modeDraft === 'voiceclone' ? state.cloneSampleId.text.trim() || undefined : undefined,
            style: state.style.text.trim() === '' ? undefined : state.style.text,
            voice: state.voice.text.trim() === '' ? undefined : state.voice.text,
        }).then((blob) => {
            autoplay.current = true;
            setBusy(false);
            setSampleUrl((previous) => {
                if (previous !== null)
                    URL.revokeObjectURL(previous);
                return URL.createObjectURL(blob);
            });
        }).catch((error) => {
            setBusy(false);
            setFailure(error instanceof TtsClientError ? error : new TtsClientError('generic', String(error)));
        });
    }, [busy, modeDraft, promptDraft, state.cloneSampleId.text, state.style.text, state.voice.text, synthesize]);
    if (view !== 'page')
        return null;
    const disabled = !state.writable;
    const failureKey = failure === null ? null : errorKeyFor(failure);
    // A blank draft inherits the preset default, so the dropdown shows it; a
    // hand-edited custom voice outside the official list stays selectable.
    const voiceDraft = state.voice.text.trim() === '' ? DEFAULT_VOICE : state.voice.text;
    const customVoice = PRESET_VOICES.some(voice => voice.id === voiceDraft)
        ? null
        : voiceDraft;
    // 预置音色和风格拆成两段，按模式决定各自出现在主区还是高级区，
    // 保证任一字段在同一时刻只出现一次。
    const voiceField = (_jsxs("div", { className: "mimotts-selectField", children: [_jsx("label", { className: "mimotts-selectLabel", htmlFor: "mimotts-voice-select", children: t('voice') }), _jsxs("select", { id: "mimotts-voice-select", className: "mimotts-select", disabled: disabled, value: voiceDraft, onChange: (event) => { edit('voice', event.target.value); }, children: [PRESET_VOICES.map(voice => (_jsx("option", { value: voice.id, children: voice.id === DEFAULT_VOICE ? `${voice.name}（默认）` : voice.name }, voice.id))), customVoice !== null ? _jsx("option", { value: customVoice, children: customVoice }) : null] }), _jsx("p", { className: "mimotts-auditionHint", children: t('voiceHint') })] }));
    const styleField = (_jsx(SettingsValueField, { id: "mimotts-style", label: t('style'), hint: t('styleHint'), overriddenLabel: t('overridden'), resetLabel: t('reset'), invalidLabel: t('invalidNumber'), disabled: disabled, ...state.style, onEdit: (text) => { edit('style', text); }, onReset: () => { resetField('style'); } }));
    const presetFields = (_jsxs(_Fragment, { children: [voiceField, styleField] }));
    // 克隆模式：样本下拉（显示名字而非 id）+ 管理入口。风格字段由高级区提供，
    // 这里不再重复一份，避免同一个配置出现两个输入框。
    const selectedSampleId = state.cloneSampleId.text.trim();
    const selectedKnown = samples?.entries.some(entry => entry.id === selectedSampleId) ?? false;
    const cloneFields = (_jsxs("div", { className: "mimotts-selectField", children: [_jsx("label", { className: "mimotts-selectLabel", htmlFor: "mimotts-clone-sample", children: t('cloneSample') }), _jsxs("div", { className: "mimotts-voiceButtons", children: [_jsxs("select", { id: "mimotts-clone-sample", className: "mimotts-select", disabled: disabled, value: selectedSampleId, onChange: (event) => { edit('cloneSampleId', event.target.value); }, children: [_jsx("option", { value: "", children: t('cloneNoSample') }), (samples?.entries ?? []).map(entry => (_jsx("option", { value: entry.id, children: entry.name }, entry.id))), selectedSampleId !== '' && !selectedKnown
                                ? _jsx("option", { value: selectedSampleId, children: t('cloneMissing') })
                                : null] }), _jsx("button", { type: "button", className: "mimotts-recButton", disabled: disabled, onClick: () => { setSampleOpen(true); }, children: t('cloneManage') })] }), _jsx("p", { className: "mimotts-auditionHint", children: t('cloneSampleHint') })] }));
    // 克隆模式下风格是主设置（决定克隆声音怎么说），放主区。
    const cloneFieldsWithStyle = (_jsxs(_Fragment, { children: [cloneFields, styleField] }));
    return (_jsxs(SettingsForm, { labels: {
            unavailable: t('unavailable'),
            readOnly: t('readOnly'),
            saveFailed: t('saveFailed'),
            save: t('save'),
            saving: t('saving'),
        }, state: state, onSave: save, onDiscard: discard, children: [_jsx(SettingsSecretField, { id: "mimotts-api-key", label: t('apiKey'), hint: t('apiKeyHint'), text: state.apiKey.text, disabled: disabled, configured: state.apiKeyConfigured, stateLabel: state.apiKeyConfigured ? t('apiKeySet') : t('apiKeyUnset'), onEdit: (text) => { edit('apiKey', text); } }), _jsxs("div", { className: "mimotts-selectField", children: [_jsx("label", { className: "mimotts-selectLabel", htmlFor: "mimotts-mode-select", children: t('mode') }), _jsxs("select", { id: "mimotts-mode-select", className: "mimotts-select", disabled: disabled, value: modeDraft, onChange: (event) => { edit('mode', event.target.value); }, children: [_jsx("option", { value: "voiceclone", children: t('modeClone') }), _jsx("option", { value: "voicedesign", children: t('modeDesign') }), _jsx("option", { value: "tts", children: t('modeTts') })] }), _jsx("p", { className: "mimotts-auditionHint", children: t('modeHint') })] }), designMode
                ? (_jsxs("div", { className: "mimotts-textareaField", children: [_jsx("label", { className: "mimotts-selectLabel", htmlFor: "mimotts-prompt", children: t('voiceDesignPrompt') }), _jsx("textarea", { id: "mimotts-prompt", className: "mimotts-textarea", disabled: disabled, rows: 5, value: promptDraft, onChange: (event) => { edit('voiceDesignPrompt', event.target.value); } }), _jsxs("div", { className: "mimotts-textareaFoot", children: [_jsx("p", { className: "mimotts-auditionHint", children: t('voiceDesignPromptHint') }), _jsxs("div", { className: "mimotts-voiceButtons", children: [_jsx("button", { type: "button", className: "mimotts-recButton", disabled: disabled, onClick: () => { resetField('voiceDesignPrompt'); }, children: t('resetDefault') }), _jsx("button", { type: "button", className: "mimotts-recButton", disabled: disabled, onClick: () => { setHistoryOpen(true); }, children: t('voiceHistory') })] })] })] }))
                : modeDraft === 'voiceclone' ? cloneFieldsWithStyle : presetFields, historyOpen && designMode
                ? (_jsx(VoiceHistoryModal, { currentPrompt: promptDraft, disabled: disabled, onPick: (prompt) => { edit('voiceDesignPrompt', prompt); }, onClose: () => { setHistoryOpen(false); }, t: t }))
                : null, sampleOpen && modeDraft === 'voiceclone'
                ? (_jsx(CloneSampleModal, { currentId: state.cloneSampleId.text, disabled: disabled, onPick: (id) => { edit('cloneSampleId', id); }, onDeleted: (id) => {
                        // 删掉的正是当前选用项：清空草稿，免得配置指向不存在的样本。
                        if (state.cloneSampleId.text.trim() === id)
                            edit('cloneSampleId', '');
                        reloadSamples();
                    }, onClose: () => { setSampleOpen(false); reloadSamples(); }, t: t }))
                : null, _jsxs("details", { className: "mimotts-advanced", children: [_jsx("summary", { className: "mimotts-advancedSummary", children: t('advanced') }), _jsx("p", { className: "mimotts-auditionHint", children: t('advancedHint') }), _jsx("p", { className: "mimotts-auditionHint", role: "status", children: state.apiKeyEnv !== undefined && state.apiKeyEnv.trim() !== ''
                            ? `${t('apiKeyRef')} ${state.apiKeyEnv}`
                            : t('apiKeyRefDefault') }), designMode ? presetFields : modeDraft === 'voiceclone' ? voiceField : null, _jsx(SettingsValueField, { id: "mimotts-max-chars", label: t('maxChars'), hint: t('maxCharsHint'), overriddenLabel: t('overridden'), resetLabel: t('reset'), invalidLabel: t('invalidNumber'), numeric: true, disabled: disabled, ...state.maxChars, onEdit: (text) => { edit('maxChars', text); }, onReset: () => { resetField('maxChars'); } }), _jsx(SettingsValueField, { id: "mimotts-timeout", label: t('timeoutMs'), hint: t('timeoutMsHint'), overriddenLabel: t('overridden'), resetLabel: t('reset'), invalidLabel: t('invalidNumber'), numeric: true, disabled: disabled, ...state.timeoutMs, onEdit: (text) => { edit('timeoutMs', text); }, onReset: () => { resetField('timeoutMs'); } })] }), _jsxs("div", { className: "mimotts-audition", children: [_jsx("p", { className: "mimotts-auditionHint", children: t('auditionHint') }), _jsxs("div", { className: "mimotts-auditionRow", children: [_jsx("button", { type: "button", className: "mimotts-auditionButton", disabled: busy, onClick: audition, children: busy ? t('auditioning') : t('audition') }), sampleUrl !== null
                                ? (_jsx(PlayerBar, { state: player.state, onToggle: player.toggle, onSeek: player.seek, labels: { play: t('play'), pause: t('pause'), progress: t('progress') } }))
                                : null] }), failureKey !== null ? _jsx("p", { className: "mimotts-fieldError", role: "status", children: t(failureKey) }) : null] })] }));
}
//# sourceMappingURL=BundleConfigCard.js.map