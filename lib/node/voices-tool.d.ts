/**
 * Agent tool: list clone characters from both the uploaded library and the
 * read-only external directory, with keyword search.
 * @module dsh-mimotts/voices-tool
 */
import type { CharacterEntry } from './voice-catalog.ts';
/** Tool name, sharing the mimo-tts-gw prefix with the say tool. */
export declare const VOICES_TOOL = "mimo-tts-gw-voices";
/** Dependencies of the voices tool. */
export interface VoicesToolDeps {
    /** External read-only sample root. */
    sampleRoot(): string;
    /** Query both libraries; injectable in tests. */
    list(root: string): Promise<CharacterEntry[]>;
}
/** Tool shape returned by the factory. */
export interface VoicesTool {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
    output: Record<string, unknown>;
    execute(args: unknown): Promise<Record<string, unknown>>;
}
/** Build the character-lookup tool. */
export declare function createVoicesTool(deps: VoicesToolDeps): VoicesTool;
