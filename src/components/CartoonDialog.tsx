import { X } from 'lucide-react';
import { type ReactNode, useEffect, useId, useRef } from 'react';

interface CartoonDialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  maxWidth?: number;
  allowLightDismiss?: boolean;
}

/**
 * Accessible native <dialog> modal following Modern Web Guidance:
 * - Opens via showModal() for native top-layer, inert background, focus containment, and Esc support
 * - Declarative closedby="any" with pointer-bounds fallback for browsers lacking closedBy support
 * - Avoids redundant role="dialog" / aria-modal
 */
export function CartoonDialog({
  open,
  onClose,
  title,
  children,
  maxWidth = 880,
  allowLightDismiss = true,
}: CartoonDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Fallback light-dismiss for browsers without native closedby support
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !allowLightDismiss) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [allowLightDismiss]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    onClose();
  };

  const closedByProps = allowLightDismiss
    ? ({ closedby: 'any' } as Record<string, string>)
    : ({ closedby: 'closerequest' } as Record<string, string>);

  return (
    <dialog
      ref={dialogRef}
      className="cartoon-dialog anim-pop"
      aria-labelledby={titleId}
      style={{ maxWidth: `min(${maxWidth}px, 94vw)` }}
      onClose={handleClose}
      {...closedByProps}
    >
      <div className="dialog-header">
        <h1 id={titleId} className="dialog-title">
          {title}
        </h1>
        <button
          type="button"
          className="btn-cartoon btn-cream btn-sm"
          onClick={() => dialogRef.current?.close()}
          aria-label="关闭窗口"
        >
          <X size={18} />
        </button>
      </div>
      <div className="dialog-body">{children}</div>
    </dialog>
  );
}
