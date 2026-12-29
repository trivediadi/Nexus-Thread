import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Loader2, Trash2, X } from 'lucide-react';

function ConfirmDeleteModal({
  isOpen,
  title = 'Delete item?',
  message = 'This action cannot be undone.',
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  isDeleting = false,
  error = null,
  onConfirm,
  onCancel,
}) {
  const titleId = useId();
  const messageId = useId();
  const cancelButtonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      cancelButtonRef.current?.focus();
    }, 20);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isDeleting) {
        onCancel?.();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isDeleting, onCancel]);

  if (!isOpen) return null;

  const handleBackdropClick = (event) => {
    event.stopPropagation();
    if (event.target === event.currentTarget && !isDeleting) {
      onCancel?.();
    }
  };

  const handleDialogClick = (event) => {
    event.stopPropagation();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/75 p-4 backdrop-blur-xs"
      onClick={handleBackdropClick}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={messageId}
    >
      <div
        onClick={handleDialogClick}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl shadow-black/60"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
              <Trash2 className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <h2 id={titleId} className="text-base font-semibold text-ink">
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onCancel?.()}
            disabled={isDeleting}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-5 pb-5">
          <p id={messageId} className="text-sm leading-relaxed text-muted">
            {message}
          </p>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              ref={cancelButtonRef}
              type="button"
              onClick={() => onCancel?.()}
              disabled={isDeleting}
              className="cursor-pointer rounded-full border border-border bg-canvas px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-elevated focus:outline-none focus:ring-2 focus:ring-highlight/30 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {cancelLabel}
            </button>

            <button
              type="button"
              onClick={() => onConfirm?.()}
              disabled={isDeleting}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-rose-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-400/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isDeleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{isDeleting ? 'Deleting...' : confirmLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default ConfirmDeleteModal;
