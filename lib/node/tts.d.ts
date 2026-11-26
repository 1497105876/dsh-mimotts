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
import type { TtsErrorCode, TtsMode } from './settings.ts';
/** A synthesis failure carrying a stable, UI-mappable code. */
export declare class TtsError extends Error {
    readonly code: TtsErrorCode;
    readonly cause?: unknown | undefined;
    /**
     * @param code - stable failure code returned to the browser.
     * @param message - human-readable detail; never contains secrets.
     * @param cause - upstream failure, when one raised this error.
     */
    constructor(code: TtsErrorCode, message: string, cause?: unknown | undefined);
}
/** Engine configuration resolved from the plugin's settings section. */
export interface TtsEngineConfig {
    /** Literal MiMo API key; the request authenticates with `api-key` header. */
    apiKey: string;
    /** Endpoint base; `/chat/completions` is appended. */
    baseUrl: string;
    /** Which path to try first; `tts` is the automatic fallback. */
    mode: TtsMode;
    /** Voice-design prompt sent as the `user` message in design mode. */
    voiceDesignPrompt: string;
    /** Fallback model id, used in TTS mode. */
    model: string;
    /** Preset voice used outside clone mode. */
    voice: string;
    /** Absolute path of the selected reference audio; set only in clone mode. */
    cloneSamplePath: string;
    /** MIME type of the selected reference audio. */
    cloneSampleMime: string;
    /** Default style phrase prepended as `<style>…</style>`; empty speaks neutrally. */
    style: string;
    /** Longest accepted text, in characters. */
    maxChars: number;
    /** Upper bound on one upstream round-trip, in milliseconds. */
    timeoutMs: number;
}
/** One synthesis request as the route accepts it. */
export interface TtsSynthesis {
    /** Raw text; normalized to speakable text before synthesis. */
    text: string;
    /** Explicit path for one call; falls back to the engine's configured mode. */
    mode?: TtsMode | undefined;
    /** Explicit design prompt for one call; falls back to the engine's prompt. */
    voiceDesignPrompt?: string | undefined;
    /** Style override; falls back to the configured default. */
    style?: string | undefined;
    /** Preset-voice override; falls back to the configured default. */
    voice?: string | undefined;
}
/** Result of a synthesis attempt, including the path that actually produced it. */
export interface SynthesisResult {
    /** Complete WAV file. */
    wav: Uint8Array;
    /** Model id that produced the audio. */
    model: string;
    /** Path that produced the audio. */
    mode: TtsMode;
    /** True when design mode failed and the fallback TTS path succeeded. */
    fallback: boolean;
}
/** Injection seam for tests: transport and voice-sample loading. */
export interface TtsEngineDeps {
    /** `fetch` compatible transport. */
    fetch: typeof fetch;
    /** Reads the voice-clone reference clip from the Host filesystem. */
    readVoiceSample: (path: string) => Promise<Uint8Array>;
}
/**
 * Resolve a settings section into the engine configuration a synthesis runs
 * with. Defaults live here rather than at the use site, so every caller sees
 * fully defaulted values (the schema defaults are for the settings form).
 * @param section - the resolved settings section (fields may be blank).
 * @returns the engine configuration for one synthesis.
 */
export declare function resolveEngineConfig(section: {
    apiKey?: string | undefined;
    mode?: string | undefined;
    voiceDesignPrompt?: string | undefined;
    voice?: string | undefined;
    cloneSamplePath?: string | undefined;
    cloneSampleMime?: string | undefined;
    style?: string | undefined;
    maxChars?: number | undefined;
    timeoutMs?: number | undefined;
}): TtsEngineConfig;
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
export declare function synthesizeSpeech(config: TtsEngineConfig, request: TtsSynthesis, deps?: TtsEngineDeps): Promise<Uint8Array>;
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
export declare function synthesizeWithFallback(config: TtsEngineConfig, request: TtsSynthesis, deps?: TtsEngineDeps): Promise<SynthesisResult>;
