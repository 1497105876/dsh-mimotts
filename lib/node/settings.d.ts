/**
 * Settings and route vocabulary shared by the Host and browser halves.
 *
 * Both bundles inline this file, so it must stay pure: constants and types
 * only, no Node or DOM APIs. The namespace is the profile entry id the bundle
 * patch inserts (`cordis.patch.yml`), and the route paths are the seam the two
 * halves meet on.
 * @module dsh-mimotts/settings
 */
/** Settings namespace: the profile entry id of this plugin's loader row. */
export declare const MIMOTTS_NAMESPACE = "mimotts";
/**
 * Key this plugin's configuration card registers under on the Plugins page's
 * `plugins.bundle.config` keyed slot: the bundle's npm package name, which is
 * the keying convention the Plugins page fixes for bundle-owned configuration
 * (the page dispatches with `entryKey: pkg.name`).
 */
export declare const MIMOTTS_PACKAGE_KEY = "@gw/dsh-mimotts";
/** Route prefix owned by this plugin on `ctx.webServer`. */
export declare const MIMOTTS_API_PREFIX = "/api/mimotts";
/** `GET` route reporting the resolved engine configuration without secrets. */
export declare const MIMOTTS_STATUS_PATH = "/api/mimotts/status";
/** `POST` route synthesizing one text into WAV audio. */
export declare const MIMOTTS_SYNTHESIZE_PATH = "/api/mimotts/synthesize";
/** MiMo platform endpoint base; fixed, not configurable. */
export declare const DEFAULT_BASE_URL = "https://api.xiaomimimo.com/v1";
/** MiMo preset-voice / fallback TTS model id; fixed, not configurable. */
export declare const DEFAULT_MODEL = "mimo-v2.5-tts";
/** MiMo voice-design model id; used whenever the design mode is active. */
export declare const VOICE_DESIGN_MODEL = "mimo-v2.5-tts-voicedesign";
/** MiMo voice-clone model id; used in clone mode. */
export declare const VOICE_CLONE_MODEL = "mimo-v2.5-tts-voiceclone";
/** Which synthesis path runs first; `tts` is the automatic fallback. */
export type TtsMode = 'voicedesign' | 'voiceclone' | 'tts';
/**
 * Fallback order, highest priority first. A manually chosen mode starts at its
 * own position in this chain and only ever falls further down.
 */
export declare const MODE_CHAIN: readonly TtsMode[];
/** Default synthesis mode: clone first, then design, then preset. */
export declare const DEFAULT_MODE: TtsMode;
/**
 * Default voice-design prompt. The user's fixed voice description; the card
 * can override it, but this is what every synthesis uses unless changed.
 */
export declare const DEFAULT_VOICE_DESIGN_PROMPT = "\u9AD8\u4E2D\u5973\u751F\uFF0C\u5E72\u51C0\u6E05\u751C\u771F\u4EBA\u5C11\u5973\u58F0\uFF0C\u6709\u6C14\u53E3\u547C\u5438\u5076\u5C14\u541E\u97F3\uFF0C\u4E0D\u662F\u64AD\u97F3\u8154\uFF0C\u50CF\u771F\u4EBA\u5728\u8033\u8FB9\u8BF4\u8BDD\uFF0C\u8F6F\u8F6F\u9F3B\u97F3\u54AC\u5B57\u5229\u843D\uFF0C\u8BED\u901F\u504F\u5FEB\u53E5\u5C3E\u81EA\u7136\u8F6F\u4E0B\u6765\uFF0C\u5143\u6C14\u5F39\u8DF3\u58F0\u97F3\u843D\u5730\u4E0D\u98D8\uFF0C\u60C5\u7EEA\u53D8\u5316\u7279\u522B\u660E\u663E\uFF1A\u8BB2\u559C\u6B22\u7684\u4E1C\u897F\u8D8A\u8BB2\u8D8A\u8D77\u52B2\uFF0C\u88AB\u5938\u4F1A\u53D8\u5C0F\u58F0\u97F3\u542B\u7B11\u9053\u561F\u56D4\uFF0C\u7B11\u8D77\u6765\u4E0D\u7BA1\u4E0D\u987E\u7B11\u5230\u5C94\u6C14\uFF0C\u5076\u5C14\u201C\u8BF6\u201D\u201C\u771F\u7684\u5047\u7684\u201D\u8131\u53E3\u800C\u51FA\uFF0C\u5BF9\u559C\u6B22\u7684\u4EBA\u4E0D\u81EA\u89C9\u653E\u8F6F\u5E26\u5BB3\u7F9E\uFF0C\u5634\u786C\u65F6\u5C0F\u58F0\u5600\u5495\uFF0C\u9F13\u8D77\u52C7\u6C14\u624D\u51D1\u8FD1\u8BF4\u6084\u6084\u8BDD\uFF0C\u6821\u56ED\u521D\u604B\u6E05\u65B0\u98CE\u683C\uFF0C\u590F\u65E5\u5348\u540E\u8D70\u5ECA\u548C\u98CE\u3002";
/** Preset voice used when no clone sample is configured. */
export declare const DEFAULT_VOICE = "mimo_default";
/**
 * Credential reference naming the MiMo API key inside the host credentials
 * store; the literal key itself never lands in a configuration file.
 */
export declare const DEFAULT_CREDENTIAL_REF = "MIMO_API_KEY";
/** Longest text one synthesis accepts, in characters. */
export declare const DEFAULT_MAX_CHARS = 2000;
/** Upper bound on one upstream round-trip, in milliseconds. */
export declare const DEFAULT_TIMEOUT_MS = 60000;
/**
 * Optional read-only directory of reference audio, organized as
 * `<root>/<character>/<character>N.wav`. Never written to by this plugin.
 */
export declare const DEFAULT_SAMPLE_ROOT = "Z:\\GenshinVoice\\sample";
/** Default character inside {@link DEFAULT_SAMPLE_ROOT} when none is given. */
export declare const DEFAULT_CHARACTER = "\u80E1\u6843";
/** Default sample file inside the character directory. */
export declare const DEFAULT_SAMPLE_FILE = "\u80E1\u68431.wav";
/**
 * The nine official preset voices accepted by the MiMo `tts` model. Single
 * source of truth for both the settings card (display names) and the Agent
 * tool's enum — keeping two copies drifting apart would let the card offer a
 * voice the tool then rejects.
 */
export declare const PRESET_VOICES: readonly {
    id: string;
    name: string;
}[];
/** Bare voice ids, for enum/includes checks. */
export declare const PRESET_VOICE_IDS: readonly string[];
/**
 * The resolved settings section, as the settings form projects it. The API
 * key is referenced, never stored: `apiKeyEnv` names a credential in the
 * host credentials store, and its presence is reported only through
 * {@link TtsStatusView}.
 */
export interface TtsSettings {
    /** Credential reference naming the MiMo API key in the credentials store. */
    apiKeyEnv?: string | undefined;
    /** Synthesis mode; blank inherits {@link DEFAULT_MODE}. */
    mode?: string | undefined;
    /** Voice-design prompt; blank inherits {@link DEFAULT_VOICE_DESIGN_PROMPT}. */
    voiceDesignPrompt?: string | undefined;
    /** Preset voice name; blank inherits {@link DEFAULT_VOICE}. */
    voice?: string | undefined;
    /** Id of the selected clone reference sample. */
    cloneSampleId?: string | undefined;
    /** Optional read-only character-sample directory (not shown in the UI). */
    sampleRoot?: string | undefined;
    /** Default character name inside `sampleRoot`. */
    defaultCharacter?: string | undefined;
    /** Default sample file inside the character directory. */
    defaultSample?: string | undefined;
    /** Default speaking-style phrase prepended as `<style>…</style>`. */
    style?: string | undefined;
    /** Longest accepted text, in characters. */
    maxChars?: number | undefined;
    /** Upper bound on one upstream round-trip, in milliseconds. */
    timeoutMs?: number | undefined;
}
/** What `GET /api/mimotts/status` reports; safe to show in the UI verbatim. */
export interface TtsStatusView {
    /** Whether the Host resolves a non-empty API key. */
    configured: boolean;
    /** Effective synthesis mode. */
    mode: TtsMode;
    /** Effective model id: the design model in design mode, else `model`. */
    model: string;
    /** Effective preset voice (meaningful on the fallback path). */
    voice: string;
    /** Whether the configured voice-clone sample is present on the Host. */
    hasVoiceSample: boolean;
    /** Effective endpoint base. */
    baseUrl: string;
}
/** Failure codes the synthesize route returns; the browser maps them to copy. */
export type TtsErrorCode = 'bad-request' | 'not-configured' | 'text-too-long' | 'voice-sample-unreadable' | 'timeout' | 'upstream-error' | 'invalid-audio';
/** JSON error body returned by this plugin's routes. */
export interface TtsErrorBody {
    error: {
        code: TtsErrorCode;
        /** Provider- or host-supplied detail; safe to show, never contains secrets. */
        message: string;
    };
}
/** JSON body accepted by `POST /api/mimotts/synthesize`. */
export interface TtsSynthesizeRequest {
    /** Text to speak. Markdown is normalized Host-side before synthesis. */
    text: string;
    /** Mode override for auditioning unsaved edits; blank inherits the configured mode. */
    mode?: string | undefined;
    /** Voice-design prompt override for auditioning unsaved edits. */
    voiceDesignPrompt?: string | undefined;
    /** Clone-sample id override for auditioning unsaved edits. */
    cloneSampleId?: string | undefined;
    /** Clone character override (uploaded library or external directory). */
    character?: string | undefined;
    /** Sample file name override inside the character directory. */
    sample?: string | undefined;
    /** Style override (e.g. `开心`, `语速慢`); blank inherits the configured default. */
    style?: string | undefined;
    /** Preset-voice override; blank inherits the configured default. */
    voice?: string | undefined;
}
/** Sample sentence the settings page's audition button speaks. */
export declare const AUDITION_TEXT = "\u4F60\u597D\uFF0C\u8FD9\u662F MiMo \u8BED\u97F3\u5408\u6210\u7684\u8BD5\u542C\u6548\u679C\u3002";
/** Route prefix for persisted speech history (list / create / file). */
export declare const MIMOTTS_RECORDINGS_PATH = "/api/mimotts/recordings";
/** Route for the hand-saved voice-description library (list / create / delete). */
export declare const MIMOTTS_VOICES_PATH = "/api/mimotts/voices";
/** Route for the voice-clone reference-audio library. */
export declare const MIMOTTS_CLONE_SAMPLES_PATH = "/api/mimotts/clone-samples";
/**
 * Response header carrying the new recording identity. Its value is the
 * base64 encoding of `JSON.stringify({ recId, verId })` so it survives the
 * `audio/wav` body that the synthesize route streams back.
 */
export declare const MIMOTTS_RECORDING_HEADER = "x-mimotts-recording";
/** One synthesized version of a recorded text. */
export interface TtsRecordingVersion {
    /** Stable version id (uuid). */
    id: string;
    /** ISO timestamp of when this version was synthesized. */
    createdAt: string;
    /** Style phrase used for this version, or null when neutral. */
    style: string | null;
    /** Preset voice used for this version, or null when default. */
    voice: string | null;
    /** Model id used for this version. */
    model: string;
}
/** One recorded text and all its synthesized versions. */
export interface TtsRecording {
    /** Stable recording-node id (uuid). */
    id: string;
    /** The spoken text; also the grouping key for versions. */
    text: string;
    /** ISO timestamp of the first version. */
    createdAt: string;
    /** Newest version first. */
    versions: TtsRecordingVersion[];
}
/** The recordings index returned to the browser. */
export interface TtsRecordingsIndex {
    /** Recorded texts, newest first. */
    entries: TtsRecording[];
}
/** One hand-saved voice-design description. */
export interface SavedVoice {
    /** Stable id (uuid). */
    id: string;
    /** User-supplied display name. */
    name: string;
    /** The voice-design prompt. */
    prompt: string;
    /** ISO timestamp of when it was saved. */
    createdAt: string;
}
/** The saved-voices index returned to the browser. */
export interface SavedVoicesIndex {
    /** Saved voices, newest first. */
    entries: SavedVoice[];
}
/** One saved voice-clone reference sample (metadata; audio lives on disk). */
export interface CloneSample {
    /** Stable id (uuid). */
    id: string;
    /** User-supplied display name. */
    name: string;
    /** On-disk file name inside the sample directory. */
    fileName: string;
    /** MIME type used in the `data:` URI sent to MiMo. */
    mime: 'audio/mpeg' | 'audio/wav';
    /** Raw file size in bytes. */
    bytes: number;
    /** ISO timestamp of when it was added. */
    createdAt: string;
}
/** The clone-sample index returned to the browser. */
export interface CloneSamplesIndex {
    /** Saved samples, newest first. */
    entries: CloneSample[];
}
