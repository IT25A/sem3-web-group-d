'use client';

import { useEffect } from 'react';

type ModalProps = {
    isOpen: boolean;
    onCloseAction: () => void;
    title?: string;
    children: React.ReactNode;
};

export default function Modal({ isOpen, onCloseAction, title, children }: ModalProps) {
    useEffect(() => {
        if (!isOpen) return;
        const handleKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseAction();
        document.addEventListener('keydown', handleKey);
        return () => document.removeEventListener('keydown', handleKey);
    }, [isOpen, onCloseAction]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            aria-modal="true"
            role="dialog"
            aria-labelledby={title ? 'modal-title' : undefined}
        >
            <div
                className="absolute inset-0 bg-black/50 dark:bg-black/70"
                onClick={onCloseAction}
            />
            <div className="relative z-10 w-full sm:w-fit min-w-0 sm:min-w-72 max-w-full sm:max-w-[90vw] max-h-[95dvh] sm:max-h-[90vh] mx-2 sm:mx-0 rounded-2xl bg-white dark:bg-gray-800 shadow-xl flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-4 sm:px-6 pt-4 sm:pt-5 pb-3 border-b border-gray-100 dark:border-gray-700 shrink-0">
                    {title && (
                        <h2 id="modal-title" className="text-lg font-semibold text-gray-900 dark:text-white">
                            {title}
                        </h2>
                    )}
                    <button
                        onClick={onCloseAction}
                        className="btn-close"
                        aria-label="Close modal"
                    >
                        <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                        </svg>
                    </button>
                </div>
                <div className="px-4 sm:px-6 py-4 sm:py-5 text-gray-700 dark:text-gray-300 overflow-y-auto">
                    {children}
                </div>
            </div>
        </div>
    );
}