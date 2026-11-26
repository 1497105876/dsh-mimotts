import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * Small modal over the Plugins-page card: hand-saved voice descriptions.
 *
 * The list loads on open only, and nothing is written unless the user presses
 * Save. Picking an entry stages its prompt into the card's draft (it does not
 * save by itself), so the user still reviews and saves the form as usual.
 * @module dsh-mimotts/client/VoiceHistoryModal
 */
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { deleteVoice, fetchVoices, saveVoice } from "./api.js";
import { ConfirmDeleteButton } from "./ConfirmDeleteButton.js";
/** Render the modal, or null when it is not mounted. */
export function VoiceHistoryModal({ currentPrompt, disabled, onPick, onClose, t }) {
    const [index, setIndex] = useState(null);
    const [name, setName] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const load = useCallback(() => {
        setError(null);
        fetchVoices()
            .then(setIndex)
            .catch((failure) => setError(failure instanceof Error ? failure.message : String(failure)));
    }, []);
    useEffect(() => { load(); }, [load]);
    useEffect(() => {
        const onKey = (event) => {
            if (event.key === 'Escape')
                onClose();
        };
        window.addEventListener('keydown', onKey);
        // 弹窗开着时别让背景跟着滚。
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = previousOverflow;
        };
    }, [onClose]);
    const onSave = useCallback(() => {
        if (busy || name.trim() === '' || currentPrompt.trim() === '')
            return;
        setBusy(true);
        setError(null);
        saveVoice(name, currentPrompt)
            .then(() => { setName(''); load(); })
            .catch((failure) => setError(failure instanceof Error ? failure.message : String(failure)))
            .finally(() => { setBusy(false); });
    }, [busy, name, currentPrompt, load]);
    const onDelete = useCallback((id) => {
        setError(null);
        deleteVoice(id)
            .then(load)
            .catch((failure) => setError(failure instanceof Error ? failure.message : String(failure)));
    }, [load]);
    return createPortal(_jsx("div", { className: "mimotts-modalBackdrop", onMouseDown: (event) => { if (event.target === event.currentTarget)
            onClose(); }, children: _jsxs("div", { className: "mimotts-modal", role: "dialog", "aria-modal": "true", "aria-label": t('voiceHistoryTitle'), children: [_jsxs("div", { className: "mimotts-modalHead", children: [_jsx("h3", { className: "mimotts-modalTitle", children: t('voiceHistoryTitle') }), _jsx("button", { type: "button", className: "mimotts-barButton", onClick: onClose, "aria-label": t('close'), children: "\u00D7" })] }), _jsx("p", { className: "mimotts-auditionHint", children: t('voiceHistoryHint') }), error !== null ? _jsx("p", { className: "mimotts-fieldError", role: "status", children: error }) : null, _jsx("div", { className: "mimotts-modalBody", children: index === null || index.entries.length === 0
                        ? _jsx("p", { className: "mimotts-recButtonEmpty", children: t('voiceHistoryEmpty') })
                        : (_jsx("ul", { className: "mimotts-voiceList", children: index.entries.map(entry => (_jsxs("li", { className: "mimotts-voiceItem", children: [_jsxs("div", { className: "mimotts-voiceItemHead", children: [_jsx("strong", { className: "mimotts-voiceName", children: entry.name }), _jsx("span", { className: "mimotts-voiceDate", children: new Date(entry.createdAt).toLocaleString() })] }), _jsx("p", { className: "mimotts-voicePrompt", title: entry.prompt, children: entry.prompt }), _jsxs("div", { className: "mimotts-voiceActions", children: [_jsx("button", { type: "button", className: "mimotts-recButton", disabled: disabled, onClick: () => { onPick(entry.prompt); onClose(); }, children: t('voiceUse') }), _jsx(ConfirmDeleteButton, { label: t('deleteVersion'), confirmLabel: t('confirmDelete'), onConfirm: () => { onDelete(entry.id); } })] })] }, entry.id))) })) }), _jsxs("div", { className: "mimotts-voiceSaveRow", children: [_jsx("input", { className: "mimotts-voiceNameInput", disabled: disabled || busy, value: name, placeholder: t('voiceNamePlaceholder'), maxLength: 50, onChange: (event) => { setName(event.target.value); } }), _jsx("button", { type: "button", className: "mimotts-recButton", disabled: disabled || busy || name.trim() === '' || currentPrompt.trim() === '', onClick: onSave, children: busy ? t('voiceSaving') : t('voiceSaveCurrent') })] }), _jsx("p", { className: "mimotts-auditionHint", children: t('voiceSaveHint') })] }) }), document.body);
}
//# sourceMappingURL=VoiceHistoryModal.js.map