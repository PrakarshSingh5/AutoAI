import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

const DeleteAccountDialog = ({ isOpen, onClose, onConfirm, isLoading }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-md bg-[var(--bg-panel)] rounded-xl shadow-2xl border border-[var(--border-subtle)] overflow-hidden scale-100 animate-[scaleIn_0.2s_ease-out]">

                {/* Header */}
                <div className="p-6 pb-0 flex items-start justify-between">
                    <div className="p-3 rounded-full bg-red-100 text-red-600 mb-4">
                        <AlertTriangle size={24} />
                    </div>
                    <button
                        onClick={onClose}
                        className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors p-1"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="px-6 pb-6">
                    <h2 className="text-xl font-bold text-[var(--text-primary)] mb-2">Delete Account?</h2>
                    <p className="text-[var(--text-secondary)] text-sm leading-relaxed mb-6">
                        Are you sure you want to delete your account? This action is permanent and cannot be undone. All your workflows and data will be lost immediately.
                    </p>

                    <div className="flex gap-3">
                        <button
                            onClick={onClose}
                            className="flex-1 py-2.5 rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] font-medium hover:bg-[var(--bg-tertiary)] transition-colors"
                            disabled={isLoading}
                        >
                            Cancel
                        </button>
                        <button
                            onClick={onConfirm}
                            className="flex-1 py-2.5 rounded-lg bg-[var(--accent-red)] text-white font-medium hover:bg-opacity-90 transition-all shadow-lg shadow-red-500/20 flex items-center justify-center gap-2"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <>
                                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Deleting...
                                </>
                            ) : (
                                'Delete Account'
                            )}
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default DeleteAccountDialog;
