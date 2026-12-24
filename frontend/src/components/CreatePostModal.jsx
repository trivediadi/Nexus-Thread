import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, PenSquare, Sparkles, X } from 'lucide-react';
import { createPost } from '../api/posts';
import { getApiErrorMessage } from '../api/client';

const MAX_TITLE_LENGTH = 255;

function CreatePostModal({ isOpen, onClose, onPostCreated }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const titleInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      titleInputRef.current?.focus();
    }, 30);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const trimmedTitle = title.trim();
  const trimmedContent = content.trim();
  const isSummaryEligible = trimmedContent.length >= 100;

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget && !isSubmitting) {
      onClose();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (!trimmedTitle) {
      setError('Please enter a title for your post.');
      return;
    }
    if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      setError(`Title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
      return;
    }
    if (!trimmedContent) {
      setError('Please write some content for your post.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createPost({
        title: trimmedTitle,
        content: trimmedContent,
      });
      setTitle('');
      setContent('');
      setError(null);
      if (onPostCreated) {
        onPostCreated(created);
      } else {
        onClose();
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to publish post. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/75 p-4 backdrop-blur-xs"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-post-modal-title"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl shadow-black/60">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/20 text-highlight">
              <PenSquare className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id="create-post-modal-title" className="text-base font-semibold text-ink">
                Create a Discussion
              </h2>
              <p className="text-xs text-muted">
                Posts are automatically indexed for Nexus AI semantic search.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="post-title" className="text-xs font-medium text-ink/90">
                Title
              </label>
              <span
                className={`text-[11px] tabular-nums ${
                  title.length > MAX_TITLE_LENGTH ? 'text-rose-400' : 'text-muted'
                }`}
              >
                {title.length}/{MAX_TITLE_LENGTH}
              </span>
            </div>
            <input
              ref={titleInputRef}
              id="post-title"
              type="text"
              maxLength={MAX_TITLE_LENGTH}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Write a clear, descriptive title..."
              disabled={isSubmitting}
              className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 disabled:opacity-60"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="post-content" className="text-xs font-medium text-ink/90">
                Body
              </label>
              <span
                className={`inline-flex items-center gap-1 text-[11px] ${
                  isSummaryEligible ? 'text-ai' : 'text-muted'
                }`}
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {isSummaryEligible
                  ? 'Summary eligible'
                  : `${trimmedContent.length}/100 chars for AI Summary`}
              </span>
            </div>
            <textarea
              id="post-content"
              rows={7}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Share your thoughts, code snippets, questions, or insights..."
              disabled={isSubmitting}
              className="w-full resize-y rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-muted/70 transition-colors focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 disabled:opacity-60"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="cursor-pointer rounded-full border border-border bg-canvas px-4 py-2 text-sm font-medium text-muted transition-colors hover:bg-elevated hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !trimmedTitle || !trimmedContent}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-highlight/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{isSubmitting ? 'Publishing...' : 'Publish Post'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreatePostModal;
