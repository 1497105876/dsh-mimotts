/**
 * Host-side persistence for hand-saved voice-design prompts.
 *
 * Entries live in `<profile data root>/mimotts-recordings/voices/` — next to
 * the speech takes, so both kinds of user data stay under one profile-scoped
 * directory and outside version control. Saving is explicit: nothing here
 * writes unless the user presses the card's save button.
 * @module dsh-mimotts/voice-library
 */
import type { SavedVoice, SavedVoicesIndex } from './settings.ts';
/** Name of the subfolder holding saved voice descriptions. */
export declare const VOICES_SUBDIR = "voices";
/** Longest accepted display name, in characters. */
export declare const MAX_VOICE_NAME_CHARS = 50;
/** Longest accepted prompt, in characters. */
export declare const MAX_VOICE_PROMPT_CHARS = 4000;
/** Where the library lives; production uses the profile-scoped data root. */
export interface LibraryRoot {
    /** Empty means the plugin's profile-scoped data root; tests pass a temp dir. */
    root: string;
}
/**
 * List saved voices, newest first.
 * @returns the library index (empty when nothing was saved yet).
 */
export declare function listVoices(io?: LibraryRoot): Promise<SavedVoicesIndex>;
/**
 * Save one named voice description.
 * @param name - user-supplied display name; trimmed, non-empty.
 * @param prompt - the voice-design description; trimmed, non-empty.
 * @returns the saved entry.
 * @throws {Error} when the name or prompt is blank or over budget.
 */
export declare function saveVoice(name: string, prompt: string, io?: LibraryRoot): Promise<SavedVoice>;
/**
 * Delete one saved voice by id.
 * @param id - the entry id.
 * @returns true when an entry was removed.
 */
export declare function deleteVoice(id: string, io?: LibraryRoot): Promise<boolean>;
