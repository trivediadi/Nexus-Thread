import { useEffect, useRef, useState } from 'react';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';

function ActionMenu({ onEdit, onDelete, ariaLabel = 'More options' }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleToggle = (event) => {
    event.stopPropagation();
    setIsOpen((prev) => !prev);
  };

  const handleEditClick = (event) => {
    event.stopPropagation();
    setIsOpen(false);
    onEdit?.();
  };

  const handleDeleteClick = (event) => {
    event.stopPropagation();
    setIsOpen(false);
    onDelete?.();
  };

  return (
    <div className="relative" ref={dropdownRef} onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        onClick={handleToggle}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-ink focus:outline-none focus:ring-2 focus:ring-highlight/30"
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          role="menu"
          onClick={(event) => event.stopPropagation()}
          className="absolute right-0 z-30 mt-1.5 w-36 rounded-xl border border-border bg-surface p-1 shadow-xl shadow-black/40"
        >
          {onEdit && (
            <button
              type="button"
              role="menuitem"
              onClick={handleEditClick}
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-ink transition-colors hover:bg-elevated hover:text-highlight"
            >
              <Pencil className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              <span>Edit</span>
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              role="menuitem"
              onClick={handleDeleteClick}
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-ink transition-colors hover:bg-elevated hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              <span>Delete</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default ActionMenu;
