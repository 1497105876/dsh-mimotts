/**
 * MiMo TTS engine client.
 *
 * Speaks text through the MiMo platform's OpenAI-shaped `/chat/completions`
 * endpoint with an `audio` output block: the request carries the text as an
 * assistant message (optionally prefixed with a `<style>…</style>` phrase), and
 * the response carries base64 audio in `choices[0].message.audio.data`. Voice
 * cloning swaps the preset `audio.voice` for an `audio.voice_audio` reference
 * clip. Raw PCM responses are wrapped as WAV so the browser can seek.
 * @module dsh-mimotts/tts
 */

import { readFile } from 'node:fs/promises'
import { clampText, toSpeakableText } from './normalize.ts'
import { isRiffWav, wrapPcmAsWav } from './wav.ts'
import {
  DEFAULT_BASE_URL, DEFAULT_MAX_CHARS, DEFAULT_MODE, DEFAULT_MODEL, DEFAULT_TIMEOUT_MS,
  DEFAULT_VOICE, DEFAULT_VOICE_DESIGN_PROMPT, MODE_CHAIN, VOICE_CLONE_MODEL, VOICE_DESIGN_MODEL,
} from './settings.ts'
import type { TtsErrorCode, TtsMode } from './settings.ts'

/** A synthesis failure carrying a stable, UI-mappable code. */
export class TtsError extends Error {
  /**
   * @param code - stable failure code returned to the browser.
   * @param message - human-readable detail; never contains secrets.
   * @param cause - upstream failure, when one raised this error.
   */
  constructor(
    readonly code: TtsErrorCode,
    message: string,
    readonly cause?: unknown,
  ) {
    super(message)
    this.name = 'TtsError'
  }
}

/** Engine configuration resolved from the plugin's settings section. */
export interface TtsEngineConfig {
  /** Literal MiMo API key; the request authenticates with `api-key` header. */
  apiKey: string
  /** Endpoint base; `/chat/completions` is appended. */
  baseUrl: string
  /** Which path to try first; `tts` is the automatic fallback. */
  mode: TtsMode
  /** Voice-design prompt sent as the `user` message in design mode. */
  voiceDesignPrompt: string
  /** Fallback model id, used in TTS mode. */
  model: string
  /** Preset voice used outside clone mode. */
  voice: string
  /** Absolute path of the selected reference audio; set only in clone mode. */
  cloneSamplePath: string
  /** MIME type of the selected reference audio. */
  cloneSampleMime: string
  /** Default style phrase prepended as `<style>…</style>`; empty speaks neutrally. */
  style: string
  /** Longest accepted text, in characters. */
  maxChars: number
  /** Upper bound on one upstream round-trip, in milliseconds. */
  timeoutMs: number
}

/** One synthesis request as the route accepts it. */
export interface TtsSynthesis {
  /** Raw text; normalized to speakable text before synthesis. */
  text: string
  /** Explicit path for one call; falls back to the engine's configured mode. */
  mode?: TtsMode | undefined
  /** Explicit design prompt for one call; falls back to the engine's prompt. */
  voiceDesignPrompt?: string | undefined
  /** Style override; falls back to the configured default. */
  style?: string | undefined
  /** Preset-voice override; falls back to the configured default. */
  voice?: string | undefined
}

/** Result of a synthesis attempt, including the path that actually produced it. */
export interface SynthesisResult {
  /** Complete WAV file. */
  wav: Uint8Array
  /** Model id that produced the audio. */
  model: string
  /** Path that produced the audio. */
  mode: TtsMode
  /** True when design mode failed and the fallback TTS path succeeded. */
  fallback: boolean
}

/** Injection seam for tests: transport and voice-sample loading. */
export interface TtsEngineDeps {
  /** `fetch` compatible transport. */
  fetch: typeof fetch
  /** Reads the voice-clone reference clip from the Host filesystem. */
  readVoiceSample: (path: string) => Promise<Uint8Array>
}

const nodeDeps: TtsEngineDeps = {
  fetch: (...args) => globalThis.fetch(...args),
  readVoiceSample: async path => new Uint8Array(await readFile(path)),
}

/**
 * Resolve a settings section into the engine configuration a synthesis runs
 * with. Defaults live here rather than at the use site, so every caller sees
 * fully defaulted values (the schema defaults are for the settings form).
 * @param section - the resolved settings section (fields may be blank).
 * @returns the engine configuration for one synthesis.
 */
export function resolveEngineConfig(section: {
  apiKey?: string | undefined
  mode?: string | undefined
  voiceDesignPrompt?: string | undefined
  voice?: string | undefined
  cloneSamplePath?: string | undefined
  cloneSampleMime?: string | undefined
  style?: string | undefined
  maxChars?: number | undefined
  timeoutMs?: number | undefined
}): TtsEngineConfig {
  const mode = (section.mode ?? '').trim()
  return {
    apiKey: (section.apiKey ?? '').trim(),
    // Endpoint and model are fixed to MiMo; no configuration surface exists.
    baseUrl: DEFAULT_BASE_URL,
    mode: mode === 'tts' || mode === 'voicedesign' || mode === 'voiceclone' ? mode : DEFAULT_MODE,
    voiceDesignPrompt: (section.voiceDesignPrompt ?? '').trim() || DEFAULT_VOICE_DESIGN_PROMPT,
    model: DEFAULT_MODEL,
    voice: (section.voice ?? '').trim() || DEFAULT_VOICE,
    cloneSamplePath: (section.cloneSamplePath ?? '').trim(),
    cloneSampleMime: (section.cloneSampleMime ?? '').trim() || 'audio/mpeg',
    style: (section.style ?? '').trim(),
    maxChars: typeof section.maxChars === 'number' && section.maxChars > 0
      ? Math.floor(section.maxChars)
      : DEFAULT_MAX_CHARS,
    timeoutMs: typeof section.timeoutMs === 'number' && section.timeoutMs > 0
      ? Math.floor(section.timeoutMs)
      : DEFAULT_TIMEOUT_MS,
  }
}

/**
 * Synthesize one text into WAV audio through a single provider call.
 *
 * In `voicedesign` mode the prompt is the `user` message and the normalized
 * text is the `assistant` message, with no `audio.voice` field — the shape
 * MiMo's voice-design model requires. In `tts` mode the original preset/clone
 * request shape is kept, so the fallback path stays byte-for-byte compatible
 * with the previously tested engine.
 * @param config - resolved engine configuration; `mode` selects the payload.
 * @param request - text and optional overrides.
 * @param deps - transport and filesystem seam; defaults to real `fetch`/`fs`.
 * @returns a complete WAV file.
 * @throws {TtsError} when the request is unusable or the provider fails.
 */
export async function synthesizeSpeech(
  config: TtsEngineConfig,
  request: TtsSynthesis,
  deps: TtsEngineDeps = nodeDeps,
): Promise<Uint8Array> {
  if (config.apiKey === '') {
    throw new TtsError('not-configured', 'No MiMo API key is configured; add the credential in the credentials store and reference it in Settings → 语音合成.')
  }
  const speakable = clampText(toSpeakableText(request.text ?? ''), config.maxChars)
  if (speakable === '') {
    throw new TtsError('bad-request', 'The message carries no speakable text.')
  }

  let payload: {
    model: string
    audio: Record<string, unknown>
    messages: { role: string; content: string }[]
  }
  const style = (request.style ?? '').trim() || config.style
  if (config.mode === 'voicedesign') {
    // 音色描述在 user，正文在 assistant，audio 里不带 voice。
    payload = {
      model: VOICE_DESIGN_MODEL,
      audio: { format: 'wav' },
      messages: [
        { role: 'user', content: (request.voiceDesignPrompt ?? '').trim() || config.voiceDesignPrompt },
        { role: 'assistant', content: speakable },
      ],
    }
  } else if (config.mode === 'voiceclone') {
    // 官方现行协议：audio.voice = data:{mime};base64,...（旧的 voice_audio 已弃用）。
    // user 消息可放风格指令，正文仍在 assistant。
    if (config.cloneSamplePath === '') {
      throw new TtsError('voice-sample-unreadable', 'No reference sample is selected for voice cloning.')
    }
    let sample: Uint8Array
    try {
      sample = await deps.readVoiceSample(config.cloneSamplePath)
    } catch (cause) {
      throw new TtsError(
        'voice-sample-unreadable',
        `The voice-clone sample at ${config.cloneSamplePath} could not be read.`,
        cause,
      )
    }
    const dataUri = `data:${config.cloneSampleMime};base64,${Buffer.from(sample).toString('base64')}`
    payload = {
      model: VOICE_CLONE_MODEL,
      audio: { format: 'wav', voice: dataUri },
      messages: [
        { role: 'user', content: style },
        { role: 'assistant', content: speakable },
      ],
    }
  } else {
    const content = style === '' ? speakable : `<style>${style}</style>${speakable}`
    payload = {
      model: config.model,
      audio: { format: 'wav', voice: (request.voice ?? '').trim() || config.voice },
      messages: [{ role: 'assistant', content }],
    }
  }

  const endpoint = `${config.baseUrl.replace(/\/+$/, '')}/chat/completions`
  let response: Response
  try {
    response = await deps.fetch(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'api-key': config.apiKey,
        'user-agent': 'dsh-mimotts/0.1.0',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(config.timeoutMs),
    })
  } catch (cause) {
    const timedOut = cause instanceof Error && cause.name === 'TimeoutError'
    throw new TtsError(
      timedOut ? 'timeout' : 'upstream-error',
      timedOut
        ? `MiMo TTS did not answer within ${config.timeoutMs} ms.`
        : `MiMo TTS could not be reached: ${cause instanceof Error ? cause.message : String(cause)}`,
      cause,
    )
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new TtsError(
      'upstream-error',
      `MiMo TTS returned HTTP ${response.status}${detail === '' ? '' : `: ${detail.slice(0, 300)}`}`,
    )
  }

  let body: unknown
  try {
    body = await response.json()
  } catch (cause) {
    throw new TtsError('invalid-audio', 'MiMo TTS returned a response that is not JSON.', cause)
  }
  const data = decodeAudioData(body)
  if (isRiffWav(data)) return data
  return wrapPcmAsWav(data)
}

/** Model id behind one mode. */
function modelFor(mode: TtsMode, config: TtsEngineConfig): string {
  if (mode === 'voiceclone') return VOICE_CLONE_MODEL
  if (mode === 'voicedesign') return VOICE_DESIGN_MODEL
  return config.model
}

/**
 * Synthesize along the priority chain `clone → design → preset`, starting at
 * the requested (or configured) mode. A local failure (no key, empty text)
 * stops the chain — retrying cannot fix it. Two soft skips exist: clone with
 * no sample, and design with no prompt, both fall through to the next mode
 * because the fallback exists precisely to keep speech working.
 * @param config - resolved engine configuration.
 * @param request - text and overrides; `mode` may override the configured one.
 * @param deps - transport and filesystem seam.
 * @returns the WAV bytes plus the mode that actually produced them.
 * @throws {TtsError} when the chain is exhausted or a local error occurs.
 */
export async function synthesizeWithFallback(
  config: TtsEngineConfig,
  request: TtsSynthesis,
  deps: TtsEngineDeps = nodeDeps,
): Promise<SynthesisResult> {
  const requested = request.mode ?? config.mode
  const start = MODE_CHAIN.indexOf(requested)
  const chain = MODE_CHAIN.slice(start === -1 ? 0 : start)
  let lastFailure: TtsError | undefined

  for (const [index, mode] of chain.entries()) {
    // 缺样本/缺描述不算上游失败，直接落到下一级，别让整条链死在这里。
    if (mode === 'voiceclone' && config.cloneSamplePath === '') {
      lastFailure = new TtsError('voice-sample-unreadable', 'No reference sample is selected for voice cloning.')
      continue
    }
    try {
      const wav = await synthesizeSpeech({ ...config, mode }, request, deps)
      return { wav, model: modelFor(mode, config), mode, fallback: index > 0 }
    } catch (error) {
      if (!(error instanceof TtsError)) throw error
      lastFailure = error
      if (!isRetryable(error.code)) throw error
    }
  }
  throw lastFailure ?? new TtsError('upstream-error', 'No synthesis path succeeded.')
}

/** Provider/transport failures worth one retry through the other path. */
function isRetryable(code: TtsErrorCode): boolean {
  return code === 'upstream-error' || code === 'timeout' || code === 'invalid-audio'
}

/**
 * Pull the base64 audio block out of the provider response.
 * @param body - parsed `chat.completion` response.
 * @returns decoded audio bytes (WAV or raw PCM).
 * @throws {TtsError} when the response carries an error or no audio block.
 */
function decodeAudioData(body: unknown): Uint8Array {
  const root = body as {
    error?: unknown
    choices?: { message?: { audio?: { data?: unknown } } }[]
  } | null
  if (root === null || typeof root !== 'object') {
    throw new TtsError('invalid-audio', 'MiMo TTS returned an empty response.')
  }
  if (root.error !== undefined && root.error !== null) {
    const detail = typeof root.error === 'object' && 'message' in root.error
      ? String((root.error as { message: unknown }).message)
      : JSON.stringify(root.error)
    throw new TtsError('upstream-error', `MiMo TTS reported an error: ${detail.slice(0, 300)}`)
  }
  const encoded = root.choices?.[0]?.message?.audio?.data
  if (typeof encoded !== 'string' || encoded === '') {
    throw new TtsError('invalid-audio', 'MiMo TTS returned no audio block in choices[0].message.audio.data.')
  }
  const data = new Uint8Array(Buffer.from(encoded, 'base64'))
  if (data.length === 0) throw new TtsError('invalid-audio', 'MiMo TTS returned an empty audio block.')
  return data
}
