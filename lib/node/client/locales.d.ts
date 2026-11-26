/**
 * Locale bundles for the MiMo TTS plugin: the speak entry under each finalized
 * assistant message, its player, the Plugins-page configuration card, and the
 * speech-history settings page.
 * @module dsh-mimotts/client/locales
 */
/** Dictionary namespace owned by this plugin. */
export declare const NS = "settings.mimotts";
/** Locale keys this plugin renders. */
export type MimottsLocaleKey = 'nav' | 'speak' | 'synthesize' | 'playing' | 'paused' | 'play' | 'pause' | 'progress' | 'notConfigured' | 'emptyText' | 'truncated' | 'error.notConfigured' | 'error.badRequest' | 'error.timeout' | 'error.upstream' | 'error.invalidAudio' | 'error.voiceSample' | 'error.generic' | 'audition' | 'auditioning' | 'auditionHint' | 'apiKey' | 'apiKeyHint' | 'apiKeySet' | 'apiKeyUnset' | 'apiKeyRef' | 'apiKeyRefDefault' | 'baseUrl' | 'baseUrlHint' | 'mode' | 'modeHint' | 'modeDesign' | 'modeClone' | 'modeTts' | 'voiceDesignPrompt' | 'voiceDesignPromptHint' | 'labelDesign' | 'labelClone' | 'labelTts' | 'cloneSample' | 'cloneNoSample' | 'cloneManage' | 'cloneMissing' | 'cloneSampleTitle' | 'cloneSampleHint' | 'cloneSampleEmpty' | 'cloneCurrent' | 'clonePathPlaceholder' | 'cloneNamePlaceholder' | 'cloneAdd' | 'cloneSaveHint' | 'cloneStyleHint' | 'model' | 'modelHint' | 'voice' | 'voiceHint' | 'voiceSamplePath' | 'voiceSamplePathHint' | 'style' | 'styleHint' | 'maxChars' | 'maxCharsHint' | 'timeoutMs' | 'timeoutMsHint' | 'advanced' | 'advancedHint' | 'resetDefault' | 'voiceHistory' | 'voiceHistoryTitle' | 'voiceHistoryHint' | 'voiceHistoryEmpty' | 'voiceUse' | 'voiceSaveCurrent' | 'voiceSaving' | 'voiceNamePlaceholder' | 'voiceSaveHint' | 'close' | 'overridden' | 'reset' | 'invalidNumber' | 'readOnly' | 'unavailable' | 'save' | 'saving' | 'saveFailed' | 'recordings' | 'recordingsEmpty' | 'recordingsHint' | 'reSynthesize' | 'reSynthesizing' | 'reSynthesizeHint' | 'deleteVersion' | 'confirmDelete';
/** English copy. */
export declare const en: Record<MimottsLocaleKey, string>;
/** Simplified Chinese copy. */
export declare const zh: Record<MimottsLocaleKey, string>;
declare module '@deepseek-ai/dsh-client-ui-slots' {
    interface LocaleNamespaceMap {
        /** MiMo TTS speak entry, player, Plugins-page card, and history page copy. */
        'settings.mimotts': MimottsLocaleKey;
    }
}
