import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import './Dialog.css';

// One styled popup for the whole app (shop, admin, artist) instead of the browser's alert()/confirm().
//   const dialog = useDialog();
//   if (!(await dialog.confirm({ title: 'Delete art?', message: '...', confirmText: 'Delete' }))) return;
//   dialog.alert({ title: 'Saved', message: '...', variant: 'success' });
// variant: danger | success | warning | info | dark (colour + icon)

const VARIANTS = {
    danger: { color: '#dc3545', icon: 'bi-exclamation-triangle-fill' },
    success: { color: '#198754', icon: 'bi-check-circle-fill' },
    warning: { color: '#fd7e14', icon: 'bi-exclamation-circle-fill' },
    info: { color: '#0d6efd', icon: 'bi-info-circle-fill' },
    dark: { color: '#212529', icon: 'bi-question-circle-fill' }
};

const DialogContext = createContext(null);

export const DialogProvider = ({ children }) => {
    const [dialog, setDialog] = useState(null); // { kind, title, message, confirmText, cancelText, variant, icon, resolve }
    const confirmBtn = useRef(null);

    const open = useCallback((kind, opts) => new Promise((resolve) => {
        setDialog({ kind, variant: kind === 'confirm' ? 'danger' : 'info', ...opts, resolve });
    }), []);

    const confirm = useCallback((opts) => open('confirm', opts), [open]);
    const alert = useCallback((opts) => open('alert', typeof opts === 'string' ? { message: opts } : opts), [open]);

    const close = useCallback((result) => {
        setDialog((d) => { d?.resolve(result); return null; });
    }, []);

    // Esc = cancel, focus the main button when opened
    useEffect(() => {
        if (!dialog) return undefined;
        confirmBtn.current?.focus();
        const onKey = (e) => { if (e.key === 'Escape') close(false); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [dialog, close]);

    const v = dialog && (VARIANTS[dialog.variant] || VARIANTS.info);

    return (
        <DialogContext.Provider value={{ confirm, alert }}>
            {children}
            {dialog && (
                <div className="fd-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) close(false); }}>
                    <div className="fd-dialog" role="alertdialog" aria-modal="true" aria-labelledby="fd-title" aria-describedby="fd-message"
                        style={{ '--fd-color': v.color }}>
                        <button type="button" className="fd-close" aria-label="Close" onClick={() => close(false)}>
                            <i className="bi bi-x-lg"></i>
                        </button>
                        <div className="fd-icon"><i className={`bi ${dialog.icon || v.icon}`}></i></div>
                        <h5 className="fd-title" id="fd-title">
                            {dialog.title || (dialog.kind === 'confirm' ? 'Are you sure?' : 'Notice')}
                        </h5>
                        {dialog.message && <p className="fd-message" id="fd-message">{dialog.message}</p>}
                        <div className="fd-actions">
                            {dialog.kind === 'confirm' && (
                                <button type="button" className="fd-btn fd-btn-cancel" onClick={() => close(false)}>
                                    {dialog.cancelText || 'Cancel'}
                                </button>
                            )}
                            <button type="button" ref={confirmBtn} className="fd-btn fd-btn-confirm" onClick={() => close(true)}>
                                {dialog.confirmText || (dialog.kind === 'confirm' ? 'Confirm' : 'OK')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </DialogContext.Provider>
    );
};

export const useDialog = () => {
    const ctx = useContext(DialogContext);
    if (!ctx) throw new Error('useDialog must be used within DialogProvider');
    return ctx;
};
