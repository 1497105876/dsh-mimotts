/**
 * Small modal over the Plugins-page card: hand-saved voice descriptions.
 *
 * The list loads on open only, and nothing is written unless the user presses
 * Save. Picking an entry stages its prompt into the card's draft (it does not
 * save by itself), so the user still reviews and saves the form as usual.
 * @module dsh-mimotts/client/VoiceHistoryModal
 */
import type { MimottsLocaleKey } from './locales.ts';
/** Props of the saved-voices modal. */
export interface VoiceHistoryModalProps {
    /** The prompt currently staged on the card, offered as the save default. */
    currentPrompt: string;
    /** Whether the surrounding form is read-only. */
    disabled: boolean;
    /** Stage a saved prompt into the card's draft. */
    onPick: (prompt: string) => void;
    /** Close the modal. */
    onClose: () => void;
    /** Localized copy. */
    t: (key: MimottsLocaleKey) => string;
}
/** Render the modal, or null when it is not mounted. */
export declare function VoiceHistoryModal({ currentPrompt, disabled, onPick, onClose, t }: VoiceHistoryModalProps): import("react").ReactPortal;
