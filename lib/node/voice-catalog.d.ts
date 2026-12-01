/**
 * Character-sample catalog: one uploaded library plus one read-only directory.
 *
 * The uploaded library (`clone-samples/`) stays authoritative: a sample the
 * user added by hand overrides an identically named character in the external
 * directory. Resolution "relays" across both — if the desired file name is
 * absent from the uploaded library we look for it in the external directory
 * instead of giving up.
 * @module dsh-mimotts/voice-catalog
 */
import type { CloneSample } from './settings.ts';
/** One character with the sample files available under it. */
export interface CharacterEntry {
    /** Character name (directory name, or the uploaded sample's display name). */
    name: string;
    /** Sample file names. */
    files: string[];
    /** Where this character came from. */
    source: 'uploaded' | 'directory';
}
/** A resolved reference sample, ready to feed the engine. */
export interface CatalogSample {
    /** Absolute path of the audio file. */
    path: string;
    /** MIME type for the `data:` URI. */
    mime: 'audio/mpeg' | 'audio/wav';
    /** Human-readable label for logs and tool output. */
    label: string;
    /** Which library supplied it. */
    source: 'uploaded' | 'directory';
    /** true when the requested character/file was not found and a default was used. */
    usedDefault: boolean;
}
/** Filesystem seam so tests can inject fake directories. */
export interface CatalogDeps {
    /** Audio file names directly under a directory; throws when missing. */
    listAudio(path: string): Promise<string[]>;
    /** Sub-directory names directly under a directory; throws when missing. */
    listDirs(path: string): Promise<string[]>;
    /** Uploaded library entries. */
    listUploaded(): Promise<CloneSample[]>;
}
/** Production filesystem seam. */
export declare const nodeCatalogDeps: CatalogDeps;
/**
 * List all characters from both libraries. Uploaded first, then directory.
 * @param root - external sample root; empty skips the directory scan.
 * @param deps - filesystem seam.
 */
export declare function listAllCharacters(root: string, deps?: CatalogDeps): Promise<CharacterEntry[]>;
/** Filter characters by a keyword matching the name or any file name. */
export declare function filterCharacters(entries: CharacterEntry[], query: string): CharacterEntry[];
/** Options for cross-library resolution. */
export interface ResolveOptions {
    /** External sample root. */
    root: string;
    /** Default character when none is requested. */
    defaultCharacter: string;
    /** Default file inside the default character directory. */
    defaultSample: string;
    /** Character requested by the caller. */
    character?: string;
    /** Sample file requested by the caller. */
    sample?: string;
}
/**
 * Resolve a reference sample across both libraries.
 *
 * Uploaded samples win on a name collision. If the requested file is missing
 * from the uploaded library we relay to the external directory; if the whole
 * character is missing we fall back to the configured default character.
 * @param options - requested character/file plus defaults.
 * @param deps - filesystem seam.
 */
export declare function resolveCatalogSample(options: ResolveOptions, deps?: CatalogDeps): Promise<CatalogSample | undefined>;
