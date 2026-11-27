/**
 * MiMo TTS speech synthesis, Host half.
 *
 * This plugin answers two questions the browser asks of the Host: what the
 * engine is configured to do (`GET /api/mimotts/status`) and what one text
 * sounds like (`POST /api/mimotts/synthesize`). The API key never leaves the
 * Host — the browser sends text and receives WAV bytes.
 *
 * Settings are ordinary volatile Config fields, so the settings service
 * projects them into the configuration form the browser half renders on its
 * `语音合成` settings page. The automatic Plugins-page card is turned off:
 * this plugin owns its own settings page instead.
 * @module dsh-mimotts
 */
import type { Context, Volatile } from '@deepseek-ai/cordis';
import z from '@deepseek-ai/schemastery';
/** Cordis plugin name used by loader diagnostics. */
export declare const name = "mimotts";
/** Runtime settings projected into the configuration form. */
export interface Config {
    /** Credential reference naming the MiMo API key in the credentials store. */
    apiKeyEnv: Volatile<string | undefined>;
    /** Synthesis mode: voice design first, or preset TTS directly. */
    mode: Volatile<string | undefined>;
    /** Voice-design prompt sent as the `user` message. */
    voiceDesignPrompt: Volatile<string | undefined>;
    /** Preset voice name used outside clone mode. */
    voice: Volatile<string | undefined>;
    /** Id of the selected reference sample in the clone-sample library. */
    cloneSampleId: Volatile<string | undefined>;
    /** Optional read-only character-sample directory. */
    sampleRoot: Volatile<string | undefined>;
    /** Default character name inside `sampleRoot`. */
    defaultCharacter: Volatile<string | undefined>;
    /** Default sample file inside the character directory. */
    defaultSample: Volatile<string | undefined>;
    /** Default speaking-style phrase (e.g. `开心`, `语速慢`, `东北话`). */
    style: Volatile<string | undefined>;
    /** Longest text one synthesis accepts, in characters. */
    maxChars: Volatile<number>;
    /** Upper bound on one upstream round-trip, in milliseconds. */
    timeoutMs: Volatile<number>;
}
export declare const Config: z<Schemastery.ObjectS<NoInfer<{
    apiKeyEnv: z<string, string, "volatile-defined">;
    mode: z<"voicedesign" | "voiceclone" | "tts", "voicedesign" | "voiceclone" | "tts", "volatile-defined">;
    voiceDesignPrompt: z<string, string, "volatile-defined">;
    voice: z<string, string, "volatile-defined">;
    cloneSampleId: z<string, string, "volatile">;
    sampleRoot: z<string, string, "volatile-defined">;
    defaultCharacter: z<string, string, "volatile-defined">;
    defaultSample: z<string, string, "volatile-defined">;
    style: z<string, string, "volatile">;
    maxChars: z<number, number, "volatile-defined">;
    timeoutMs: z<number, number, "volatile-defined">;
}>>, Schemastery.ObjectT<NoInfer<{
    apiKeyEnv: z<string, string, "volatile-defined">;
    mode: z<"voicedesign" | "voiceclone" | "tts", "voicedesign" | "voiceclone" | "tts", "volatile-defined">;
    voiceDesignPrompt: z<string, string, "volatile-defined">;
    voice: z<string, string, "volatile-defined">;
    cloneSampleId: z<string, string, "volatile">;
    sampleRoot: z<string, string, "volatile-defined">;
    defaultCharacter: z<string, string, "volatile-defined">;
    defaultSample: z<string, string, "volatile-defined">;
    style: z<string, string, "volatile">;
    maxChars: z<number, number, "volatile-defined">;
    timeoutMs: z<number, number, "volatile-defined">;
}>>, "plain">;
/**
 * Host registration: the settings presentation policy and the two Web routes.
 * @param ctx - plugin context; the routes appear when `webServer` and
 * `connection` exist (Web and Desktop GUI compositions).
 * @param config - live volatile settings.
 */
export declare function apply(ctx: Context, config: Config): void;
