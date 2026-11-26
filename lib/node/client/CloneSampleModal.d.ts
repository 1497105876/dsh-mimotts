/**
 * Modal for the voice-clone reference-audio library.
 *
 * Add copies a local mp3/wav into the plugin's data directory (the original
 * stays untouched). Picking a sample stages its id into the card's draft;
 * nothing is saved until the card is saved.
 * @module dsh-mimotts/client/CloneSampleModal
 */
import type { MimottsLocaleKey } from './locales.ts';
/** Props of the clone-sample modal. */
export interface CloneSampleModalProps {
    /** Currently selected sample id. */
    currentId: string;
    /** Whether the surrounding form is read-only. */
    disabled: boolean;
    /** Stage a sample id into the card's draft. */
    onPick: (id: string) => void;
    /** A sample was removed; the card can clear a stale selection. */
    onDeleted: (id: string) => void;
    /** Close the modal. */
    onClose: () => void;
    /** Localized copy. */
    t: (key: MimottsLocaleKey) => string;
}
/** Render the modal. */
export declare function CloneSampleModal({ currentId, disabled, onPick, onDeleted, onClose, t }: CloneSampleModalProps): import("react").ReactPortal;
