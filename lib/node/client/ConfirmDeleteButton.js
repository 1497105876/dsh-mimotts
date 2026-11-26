import { jsx as _jsx } from "react/jsx-runtime";
/**
 * A delete button that asks once more before acting.
 *
 * First press arms it (the label turns into a confirmation question); a second
 * press within three seconds runs the delete. Any other interaction or the
 * timeout disarms it. Kept as an inline two-step instead of a modal so a
 * mis-click on a long history list costs one extra click, not a dialog.
 * @module dsh-mimotts/client/ConfirmDeleteButton
 */
import { useEffect, useRef, useState } from 'react';
/** How long the armed state survives without a second press. */
const ARM_TIMEOUT_MS = 3000;
/** Render the two-step delete button. */
export function ConfirmDeleteButton({ label, confirmLabel, onConfirm, className = 'mimotts-recButton', disabled = false, }) {
    const [armed, setArmed] = useState(false);
    const timer = useRef(null);
    useEffect(() => () => {
        if (timer.current !== null)
            clearTimeout(timer.current);
    }, []);
    const onClick = () => {
        if (!armed) {
            setArmed(true);
            if (timer.current !== null)
                clearTimeout(timer.current);
            timer.current = setTimeout(() => { setArmed(false); }, ARM_TIMEOUT_MS);
            return;
        }
        if (timer.current !== null)
            clearTimeout(timer.current);
        setArmed(false);
        onConfirm();
    };
    return (_jsx("button", { type: "button", className: armed ? `${className} mimotts-confirmArmed` : className, disabled: disabled, onClick: onClick, children: armed ? confirmLabel : label }));
}
//# sourceMappingURL=ConfirmDeleteButton.js.map