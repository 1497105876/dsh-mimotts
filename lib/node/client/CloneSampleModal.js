import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * Modal for the voice-clone reference-audio library.
 *
 * Add copies a local mp3/wav into the plugin's data directory (the original
 * stays untouched). Picking a sample stages its id into the card's draft;
 * nothing is saved until the card is saved.
 * @module dsh-mimotts/client/CloneSampleModal
 */
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { deleteCloneSample, fetchCloneSamples, saveCloneSample } from "./api.js";
import { ConfirmDeleteButton } from "./ConfirmDeleteButton.js";
/** Render the modal. */
export function CloneSampleModal({ currentId, disabled, onPick, onDeleted, onClose, t }) {
    const [index, setIndex] = useState(null);
    const [path, setPath] = useState('');
    const [name, setName] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const load = useCallback(() => {
        setError(null);
        fetchCloneSamples()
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
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = previousOverflow;
        };
    }, [onClose]);
    const onSave = useCallback(() => {
        if (busy || path.trim() === '' || name.trim() === '')
            return;
        setBusy(true);
        setError(null);
        saveCloneSample(path.trim(), name.trim())
            .then((entry) => {
            setPath('');
            setName('');
            // 新加的样本直接选中，省得用户再点一次「用这个」。
            onPick(entry.id);
            load();
        })
            .catch((failure) => setError(failure instanceof Error ? failure.message : String(failure)))
            .finally(() => { setBusy(false); });
    }, [busy, path, name, onPick, load]);
    const onDelete = useCallback((id) => {
        setError(null);
        deleteCloneSample(id)
            .then(() => { onDeleted(id); load(); })
            .catch((failure) => setError(failure instanceof Error ? failure.message : String(failure)));
    }, [load, onDeleted]);
    return createPortal(_jsx("div", { className: "mimotts-modalBackdrop", onMouseDown: (event) => { if (event.target === event.currentTarget)
            onClose(); }, children: _jsxs("div", { className: "mimotts-modal", role: "dialog", "aria-modal": "true", "aria-label": t('cloneSampleTitle'), children: [_jsxs("div", { className: "mimotts-modalHead", children: [_jsx("h3", { className: "mimotts-modalTitle", children: t('cloneSampleTitle') }), _jsx("button", { type: "button", className: "mimotts-barButton", onClick: onClose, "aria-label": t('close'), children: "\u00D7" })] }), _jsx("p", { className: "mimotts-auditionHint", children: t('cloneSampleHint') }), error !== null ? _jsx("p", { className: "mimotts-fieldError", role: "status", children: error }) : null, _jsx("div", { className: "mimotts-modalBody", children: index === null || index.entries.length === 0
                        ? _jsx("p", { className: "mimotts-recButtonEmpty", children: t('cloneSampleEmpty') })
                        : (_jsx("ul", { className: "mimotts-voiceList", children: index.entries.map(entry => (_jsxs("li", { className: "mimotts-voiceItem", children: [_jsxs("div", { className: "mimotts-voiceItemHead", children: [_jsxs("strong", { className: "mimotts-voiceName", children: [entry.name, entry.id === currentId ? ` · ${t('cloneCurrent')}` : ''] }), _jsxs("span", { className: "mimotts-voiceDate", children: [new Date(entry.createdAt).toLocaleString(), " \u00B7 ", Math.round(entry.bytes / 1024), " KB"] })] }), _jsxs("div", { className: "mimotts-voiceActions", children: [_jsx("button", { type: "button", className: "mimotts-recButton", disabled: disabled, onClick: () => { onPick(entry.id); onClose(); }, children: t('voiceUse') }), _jsx(ConfirmDeleteButton, { label: t('deleteVersion'), confirmLabel: t('confirmDelete'), onConfirm: () => { onDelete(entry.id); } })] })] }, entry.id))) })) }), _jsxs("div", { className: "mimotts-sampleSave", children: [_jsx("input", { className: "mimotts-voiceNameInput", disabled: disabled || busy, value: path, placeholder: t('clonePathPlaceholder'), onChange: (event) => { setPath(event.target.value); } }), _jsx("input", { className: "mimotts-voiceNameInput", disabled: disabled || busy, value: name, placeholder: t('cloneNamePlaceholder'), maxLength: 50, onChange: (event) => { setName(event.target.value); } }), _jsx("button", { type: "button", className: "mimotts-recButton", disabled: disabled || busy || path.trim() === '' || name.trim() === '', onClick: onSave, children: busy ? t('voiceSaving') : t('cloneAdd') })] }), _jsx("p", { className: "mimotts-auditionHint", children: t('cloneSaveHint') })] }) }), document.body);
}
//# sourceMappingURL=CloneSampleModal.js.map