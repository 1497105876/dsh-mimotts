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
export const MIMOTTS_NAMESPACE = 'mimotts'

/**
 * Key this plugin's configuration card registers under on the Plugins page's
 * `plugins.bundle.config` keyed slot: the bundle's npm package name, which is
 * the keying convention the Plugins page fixes for bundle-owned configuration
 * (the page dispatches with `entryKey: pkg.name`).
 */
export const MIMOTTS_PACKAGE_KEY = '@gw/dsh-mimotts'

/** Route prefix owned by this plugin on `ctx.webServer`. */
export const MIMOTTS_API_PREFIX = '/api/mimotts'

/** `GET` route reporting the resolved engine configuration without secrets. */
export const MIMOTTS_STATUS_PATH = `${MIMOTTS_API_PREFIX}/status`

/** `POST` route synthesizing one text into WAV audio. */
export const MIMOTTS_SYNTHESIZE_PATH = `${MIMOTTS_API_PREFIX}/synthesize`

/** MiMo platform endpoint base; fixed, not configurable. */
export const DEFAULT_BASE_URL = 'https://api.xiaomimimo.com/v1'

/** MiMo preset-voice / fallback TTS model id; fixed, not configurable. */
export const DEFAULT_MODEL = 'mimo-v2.5-tts'

/** MiMo voice-design model id; used whenever the design mode is active. */
export const VOICE_DESIGN_MODEL = 'mimo-v2.5-tts-voicedesign'

/** MiMo voice-clone model id; used in clone mode. */
export const VOICE_CLONE_MODEL = 'mimo-v2.5-tts-voiceclone'

/** Which synthesis path runs first; `tts` is the automatic fallback. */
export type TtsMode = 'voicedesign' | 'voiceclone' | 'tts'

/**
 * Fallback order, highest priority first. A manually chosen mode starts at its
 * own position in this chain and only ever falls further down.
 */
export const MODE_CHAIN: readonly TtsMode[] = ['voiceclone', 'voicedesign', 'tts']

/** Default synthesis mode: clone first, then design, then preset. */
export const DEFAULT_MODE: TtsMode = 'voiceclone'

/**
 * Default voice-design prompt. The user's fixed voice description; the card
 * can override it, but this is what every synthesis uses unless changed.
 */
export const DEFAULT_VOICE_DESIGN_PROMPT = '高中女生，干净清甜真人少女声，有气口呼吸偶尔吞音，不是播音腔，像真人在耳边说话，软软鼻音咬字利落，语速偏快句尾自然软下来，元气弹跳声音落地不飘，情绪变化特别明显：讲喜欢的东西越讲越起劲，被夸会变小声音含笑道嘟囔，笑起来不管不顾笑到岔气，偶尔“诶”“真的假的”脱口而出，对喜欢的人不自觉放软带害羞，嘴硬时小声嘀咕，鼓起勇气才凑近说悄悄话，校园初恋清新风格，夏日午后走廊和风。'

/** Preset voice used when no clone sample is configured. */
export const DEFAULT_VOICE = 'mimo_default'

/**
 * Credential reference naming the MiMo API key inside the host credentials
 * store; the literal key itself never lands in a configuration file.
 */
export const DEFAULT_CREDENTIAL_REF = 'MIMO_API_KEY'

/** Longest text one synthesis accepts, in characters. */
export const DEFAULT_MAX_CHARS = 2000

/** Upper bound on one upstream round-trip, in milliseconds. */
export const DEFAULT_TIMEOUT_MS = 60_000

/**
 * Optional read-only directory of reference audio, organized as
 * `<root>/<character>/<character>N.wav`. Never written to by this plugin.
 */
export const DEFAULT_SAMPLE_ROOT = 'Z:\\GenshinVoice\\sample'
/** Default character inside {@link DEFAULT_SAMPLE_ROOT} when none is given. */
export const DEFAULT_CHARACTER = '胡桃'
/** Default sample file inside the character directory. */
export const DEFAULT_SAMPLE_FILE = '胡桃1.wav'
/**
 * The nine official preset voices accepted by the MiMo `tts` model. Single
 * source of truth for both the settings card (display names) and the Agent
 * tool's enum — keeping two copies drifting apart would let the card offer a
 * voice the tool then rejects.
 */
export const PRESET_VOICES: readonly { id: string; name: string }[] = Object.freeze([
  { id: 'mimo_default', name: 'MiMo-默认' },
  { id: '冰糖', name: '冰糖' },
  { id: '茉莉', name: '茉莉' },
  { id: '苏打', name: '苏打' },
  { id: '白桦', name: '白桦' },
  { id: 'Mia', name: 'Mia' },
  { id: 'Chloe', name: 'Chloe' },
  { id: 'Milo', name: 'Milo' },
  { id: 'Dean', name: 'Dean' },
])

/** Bare voice ids, for enum/includes checks. */
export const PRESET_VOICE_IDS: readonly string[] = Object.freeze(PRESET_VOICES.map(voice => voice.id))

/**
 * The resolved settings section, as the settings form projects it. The API
 * key is referenced, never stored: `apiKeyEnv` names a credential in the
 * host credentials store, and its presence is reported only through
 * {@link TtsStatusView}.
 */
export interface TtsSettings {
  /** Credential reference naming the MiMo API key in the credentials store. */
  apiKeyEnv?: string | undefined
  /** Synthesis mode; blank inherits {@link DEFAULT_MODE}. */
  mode?: string | undefined
  /** Voice-design prompt; blank inherits {@link DEFAULT_VOICE_DESIGN_PROMPT}. */
  voiceDesignPrompt?: string | undefined
  /** Preset voice name; blank inherits {@link DEFAULT_VOICE}. */
  voice?: string | undefined
  /** Id of the selected clone reference sample. */
  cloneSampleId?: string | undefined
  /** Optional read-only character-sample directory (not shown in the UI). */
  sampleRoot?: string | undefined
  /** Default character name inside `sampleRoot`. */
  defaultCharacter?: string | undefined
  /** Default sample file inside the character directory. */
  defaultSample?: string | undefined
  /** Default speaking-style phrase prepended as `<style>…</style>`. */
  style?: string | undefined
  /** Longest accepted text, in characters. */
  maxChars?: number | undefined
  /** Upper bound on one upstream round-trip, in milliseconds. */
  timeoutMs?: number | undefined
}

/** What `GET /api/mimotts/status` reports; safe to show in the UI verbatim. */
export interface TtsStatusView {
  /** Whether the Host resolves a non-empty API key. */
  configured: boolean
  /** Effective synthesis mode. */
  mode: TtsMode
  /** Effective model id: the design model in design mode, else `model`. */
  model: string
  /** Effective preset voice (meaningful on the fallback path). */
  voice: string
  /** Whether the configured voice-clone sample is present on the Host. */
  hasVoiceSample: boolean
  /** Effective endpoint base. */
  baseUrl: string
}

/** Failure codes the synthesize route returns; the browser maps them to copy. */
export type TtsErrorCode =
  | 'bad-request'
  | 'not-configured'
  | 'text-too-long'
  | 'voice-sample-unreadable'
  | 'timeout'
  | 'upstream-error'
  | 'invalid-audio'

/** JSON error body returned by this plugin's routes. */
export interface TtsErrorBody {
  error: {
    code: TtsErrorCode
    /** Provider- or host-supplied detail; safe to show, never contains secrets. */
    message: string
  }
}

/** JSON body accepted by `POST /api/mimotts/synthesize`. */
export interface TtsSynthesizeRequest {
  /** Text to speak. Markdown is normalized Host-side before synthesis. */
  text: string
  /** Mode override for auditioning unsaved edits; blank inherits the configured mode. */
  mode?: string | undefined
  /** Voice-design prompt override for auditioning unsaved edits. */
  voiceDesignPrompt?: string | undefined
  /** Clone-sample id override for auditioning unsaved edits. */
  cloneSampleId?: string | undefined
  /** Clone character override (uploaded library or external directory). */
  character?: string | undefined
  /** Sample file name override inside the character directory. */
  sample?: string | undefined
  /** Style override (e.g. `开心`, `语速慢`); blank inherits the configured default. */
  style?: string | undefined
  /** Preset-voice override; blank inherits the configured default. */
  voice?: string | undefined
}

/** Sample sentence the settings page's audition button speaks. */
export const AUDITION_TEXT = '你好，这是 MiMo 语音合成的试听效果。'

/** Route prefix for persisted speech history (list / create / file). */
export const MIMOTTS_RECORDINGS_PATH = `${MIMOTTS_API_PREFIX}/recordings`

/** Route for the hand-saved voice-description library (list / create / delete). */
export const MIMOTTS_VOICES_PATH = `${MIMOTTS_API_PREFIX}/voices`

/** Route for the voice-clone reference-audio library. */
export const MIMOTTS_CLONE_SAMPLES_PATH = `${MIMOTTS_API_PREFIX}/clone-samples`

/**
 * Response header carrying the new recording identity. Its value is the
 * base64 encoding of `JSON.stringify({ recId, verId })` so it survives the
 * `audio/wav` body that the synthesize route streams back.
 */
export const MIMOTTS_RECORDING_HEADER = 'x-mimotts-recording'

/** One synthesized version of a recorded text. */
export interface TtsRecordingVersion {
  /** Stable version id (uuid). */
  id: string
  /** ISO timestamp of when this version was synthesized. */
  createdAt: string
  /** Style phrase used for this version, or null when neutral. */
  style: string | null
  /** Preset voice used for this version, or null when default. */
  voice: string | null
  /** Model id used for this version. */
  model: string
}

/** One recorded text and all its synthesized versions. */
export interface TtsRecording {
  /** Stable recording-node id (uuid). */
  id: string
  /** The spoken text; also the grouping key for versions. */
  text: string
  /** ISO timestamp of the first version. */
  createdAt: string
  /** Newest version first. */
  versions: TtsRecordingVersion[]
}

/** The recordings index returned to the browser. */
export interface TtsRecordingsIndex {
  /** Recorded texts, newest first. */
  entries: TtsRecording[]
}

/** One hand-saved voice-design description. */
export interface SavedVoice {
  /** Stable id (uuid). */
  id: string
  /** User-supplied display name. */
  name: string
  /** The voice-design prompt. */
  prompt: string
  /** ISO timestamp of when it was saved. */
  createdAt: string
}

/** The saved-voices index returned to the browser. */
export interface SavedVoicesIndex {
  /** Saved voices, newest first. */
  entries: SavedVoice[]
}

/** One saved voice-clone reference sample (metadata; audio lives on disk). */
export interface CloneSample {
  /** Stable id (uuid). */
  id: string
  /** User-supplied display name. */
  name: string
  /** On-disk file name inside the sample directory. */
  fileName: string
  /** MIME type used in the `data:` URI sent to MiMo. */
  mime: 'audio/mpeg' | 'audio/wav'
  /** Raw file size in bytes. */
  bytes: number
  /** ISO timestamp of when it was added. */
  createdAt: string
}

/** The clone-sample index returned to the browser. */
export interface CloneSamplesIndex {
  /** Saved samples, newest first. */
  entries: CloneSample[]
}
