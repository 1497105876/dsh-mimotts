/**
 * A delete button that asks once more before acting.
 *
 * First press arms it (the label turns into a confirmation question); a second
 * press within three seconds runs the delete. Any other interaction or the
 * timeout disarms it. Kept as an inline two-step instead of a modal so a
 * mis-click on a long history list costs one extra click, not a dialog.
 * @module dsh-mimotts/client/ConfirmDeleteButton
 */
/** Props of the two-step delete button. */
export interface ConfirmDeleteButtonProps {
    /** Idle label (e.g. 删除). */
    label: string;
    /** Armed label (e.g. 确认删除？). */
    confirmLabel: string;
    /** Runs only on the second press. */
    onConfirm: () => void;
    /** Extra class names; defaults to the plugin's small button. */
    className?: string;
    /** Disables the button entirely. */
    disabled?: boolean;
}
/** Render the two-step delete button. */
export declare function ConfirmDeleteButton({ label, confirmLabel, onConfirm, className, disabled, }: ConfirmDeleteButtonProps): import("react").JSX.Element;
