import { useEffect, useId, useLayoutEffect, useRef } from "react";

export function Page({ title, action, children, narrow }) {
  useEffect(() => {
    document.title = title ? `${title} · RVS Events` : "RVS Events";
  }, [title]);
  return (
    <main className={`mx-auto w-full flex-1 px-5 py-10 sm:py-14 ${narrow ? "max-w-xl" : "max-w-6xl"}`}>
      {title && (
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-5xl sm:text-6xl">{title}</h1>
          {action}
        </div>
      )}
      {children}
    </main>
  );
}

/** A labelled input. `as` switches it to a select or textarea. */
export function Field({ label, error, hint, as: Tag = "input", className = "", ...props }) {
  const id = useId();
  const note = error || hint;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <Tag id={id} className="field" aria-invalid={!!error} aria-describedby={note ? `${id}-note` : undefined} {...props} />
      {note && (
        <p id={`${id}-note`} className={`mt-1 text-sm ${error ? "font-semibold text-crest" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}

export const FormError = ({ children }) =>
  children ? (
    <p role="alert" className="rounded-md bg-crest/10 px-4 py-3 font-semibold text-crest">
      {children}
    </p>
  ) : null;

export const Loading = () => (
  <p role="status" className="py-16 text-center text-muted">
    Loading…
  </p>
);

export function LoadError({ error, retry }) {
  return (
    <div className="panel p-8 text-center">
      <p className="mb-4 font-semibold">{error.message}</p>
      {retry && (
        <button className="btn-quiet" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Empty({ title, children, action }) {
  return (
    <div className="rounded-lg border-2 border-dashed border-ink/20 px-6 py-14 text-center">
      <h2 className="text-3xl">{title}</h2>
      <p className="mx-auto mt-3 mb-6 max-w-md text-muted">{children}</p>
      {action}
    </div>
  );
}

/**
 * A pop-up over the page. It is open for as long as it is rendered: `onClose`
 * must stop rendering it. That is called directly on Escape and backdrop
 * clicks, because browsers can hold back the native "close" event.
 */
export function Modal({ onClose, closeOnBackdrop = true, className = "", children, ...props }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    // Closing before removal returns focus to the button that opened it.
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        onClose();
      }}
      onClose={() => !ref.current?.open && onClose()}
      onMouseDown={(e) => closeOnBackdrop && e.target === ref.current && onClose()}
      className={`modal m-auto overscroll-contain w-[calc(100%-2rem)] rounded-lg bg-white text-ink backdrop:bg-ink/70 ${className}`}
      {...props}
    >
      {children}
    </dialog>
  );
}

export function Confirm({ title, children, confirmLabel, cancelLabel = "Keep it", busy, onConfirm, onClose }) {
  return (
    <Modal onClose={onClose} className="max-w-md" aria-label={title}>
      <div className="p-6">
        <h2 className="text-3xl">{title}</h2>
        <p className="mt-3 mb-6 text-muted">{children}</p>
        <div className="flex justify-end gap-3">
          <button className="btn-quiet" onClick={onClose}>
            {cancelLabel}
          </button>
          <button className="btn" disabled={busy} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
