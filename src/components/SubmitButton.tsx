"use client";

import { useEffect, useId, useRef, type ComponentProps } from "react";
import { useFormStatus } from "react-dom";

type Confirm = { title: string; text?: string; /** Beschriftung des Bestätigungsknopfs */ yes: string; no: string };

/**
 * Absenden-Knopf für Formulare mit Server Action: zeigt, dass gearbeitet wird, und lässt sich nicht doppelt drücken.
 * Mit `confirm` fragt er vorher in einem Dialog nach. Ohne JavaScript sendet er wie ein gewöhnlicher Knopf.
 */
export function SubmitButton({ confirm, children, ...props }: Omit<ComponentProps<"button">, "type"> & { confirm?: Confirm }) {
  const { pending } = useFormStatus();
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  // Nach dem Absenden bleibt die Seite oft dieselbe (Rückmeldung oben): Dialog schließen, sobald die Antwort da ist
  useEffect(() => {
    if (!pending) dialog.current?.close();
  }, [pending]);

  if (!confirm) return <button {...props} type="submit" disabled={pending || props.disabled} aria-busy={pending}>{children}</button>;
  return (
    <>
      <button
        {...props}
        type="submit"
        disabled={pending || props.disabled}
        aria-busy={pending}
        aria-haspopup="dialog"
        onClick={(e) => {
          e.preventDefault();
          if (e.currentTarget.form?.reportValidity()) dialog.current?.showModal();
        }}
      >
        {children}
      </button>
      <dialog
        ref={dialog}
        className="confirm"
        aria-labelledby={`${id}-t`}
        aria-describedby={confirm.text ? `${id}-d` : undefined}
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      >
        <div className="confirm-body">
          <h2 id={`${id}-t`}>{confirm.title}</h2>
          {confirm.text && <p id={`${id}-d`}>{confirm.text}</p>}
          <div className="confirm-actions">
            <button type="button" className="secondary" autoFocus onClick={() => dialog.current?.close()}>{confirm.no}</button>
            <button type="submit" formAction={props.formAction} className={props.className?.includes("danger") || props.className === "link" ? "danger solid" : "accent"} disabled={pending} aria-busy={pending}>{confirm.yes}</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
