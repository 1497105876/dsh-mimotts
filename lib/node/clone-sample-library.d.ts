/**
 * Host-side library of reference audio for voice cloning.
 *
 * Files live in `<profile data root>/clone-samples/` and are copied in from a
 * user-chosen local path, so deleting the original never breaks a saved voice.
 * The index stores metadata only; the audio itself is named by uuid to avoid
 * path tricks. Nothing is written unless the user asks to add a sample.
 * @module dsh-mimotts/clone-sample-library
 */
import type { CloneSample, CloneSamplesIndex } from './settings.ts';
/** Name of the subfolder holding reference audio. */
export declare const CLONE_SAMPLES_SUBDIR = "clone-samples";
/** Accepted sample extensions, lowercased. */
export declare const ALLOWED_SAMPLE_EXTENSIONS: readonly [".mp3", ".wav"];
/**
 * Raw sample budget. MiMo limits the base64 string to 10 MB, which is about
 * 7.5 MB of raw audio; we stay under that with a round 7 MB.
 */
export declare const MAX_SAMPLE_BYTES: number;
/** Longest accepted display name, in characters. */
export declare const MAX_SAMPLE_NAME_CHARS = 50;
/** Where the library lives; production uses the profile-scoped data root. */
export interface SampleLibraryRoot {
    /** Empty means the plugin's profile-scoped data root; tests pass a temp dir. */
    root: string;
}
/** List saved samples, newest first. */
export declare function listCloneSamples(io?: SampleLibraryRoot): Promise<CloneSamplesIndex>;
/**
 * Copy one local audio file into the library and register it.
 * @param sourcePath - absolute path of the user's local sample.
 * @param name - user-supplied display name.
 * @param io - library root; production uses the profile data root.
 * @returns the registered entry.
 * @throws {Error} when the file is missing, the format/size is wrong, or the name is blank.
 */
export declare function saveCloneSample(sourcePath: string, name: string, io?: SampleLibraryRoot): Promise<CloneSample>;
/** Absolute path of one stored sample file. */
export declare function cloneSampleFilePath(id: string, fileName: string, io?: SampleLibraryRoot): string;
/** Delete one sample: remove its file and index entry. */
export declare function deleteCloneSample(id: string, io?: SampleLibraryRoot): Promise<boolean>;
