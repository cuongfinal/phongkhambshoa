"use client";

import { Loader2, X } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type ComponentProps,
  type ReactNode,
} from "react";
import { createPortal, useFormStatus } from "react-dom";
import { Button, buttonClass, cn } from "./index";

export function SubmitButton({
  children,
  pendingText = "Đang lưu…",
  ...props
}: ComponentProps<typeof Button> & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || props.disabled} aria-busy={pending} {...props}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {pending ? pendingText : children}
    </Button>
  );
}

/* ---------------------------------- Modal --------------------------------- */

const noopSubscribe = () => () => {};

/**
 * Native <dialog> modal: focus trap, Esc to close and backdrop come from the browser.
 * `trigger` renders the opener; `children` may be a render function receiving `close`.
 */
export function Modal({
  title,
  description,
  trigger,
  children,
  open: controlledOpen,
  onOpenChange,
  size = "md",
}: {
  title: string;
  description?: string;
  trigger?: (open: () => void) => ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  size?: "sm" | "md" | "lg";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const titleId = useId();

  const setOpen = (value: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(value);
    onOpenChange?.(value);
  };

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Land on the first form field (or the primary action) instead of the close button.
      const target =
        dialog.querySelector<HTMLElement>("input:not([type=hidden]), select, textarea") ??
        dialog.querySelector<HTMLElement>("[data-autofocus]");
      target?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const close = () => setOpen(false);
  const width = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl" }[size];
  // Portal to <body> so a modal's form is never nested inside a page form.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  const dialog = (
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onClose={() => open && setOpen(false)}
        onClick={(e) => {
          if (e.target === ref.current) close();
        }}
        className={cn(
          "m-auto w-[calc(100%-1.5rem)] max-w-[calc(100%-1.5rem)] rounded-xl border border-border bg-surface p-0 text-foreground shadow-xl",
          width,
        )}
      >
        {open && (
          <div className="flex max-h-[85dvh] flex-col">
            <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
              <div>
                <h2 id={titleId} className="text-lg font-semibold">
                  {title}
                </h2>
                {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
              </div>
              <button
                type="button"
                onClick={close}
                className={buttonClass("ghost", "sm", "-mr-2 h-9 w-9 px-0")}
                aria-label="Đóng"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-4">
              {typeof children === "function" ? children(close) : children}
            </div>
          </div>
        )}
      </dialog>
  );

  return (
    <>
      {trigger?.(() => setOpen(true))}
      {mounted && createPortal(dialog, document.body)}
    </>
  );
}

/* ----------------------------- Confirm action ----------------------------- */

/** Button that asks for confirmation in a modal, then runs a server action. */
export function ConfirmAction({
  action,
  title,
  description,
  confirmLabel = "Xác nhận",
  tone = "danger",
  children,
  triggerClassName,
  triggerLabel,
}: {
  action: () => Promise<unknown>;
  title: string;
  description?: string;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  children: ReactNode;
  triggerClassName?: string;
  triggerLabel?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <Modal
      title={title}
      size="sm"
      trigger={(open) => (
        <button
          type="button"
          onClick={() => {
            setMessage(null);
            open();
          }}
          className={triggerClassName ?? buttonClass("ghost", "sm")}
          aria-label={triggerLabel}
        >
          {children}
        </button>
      )}
    >
      {(close) => (
        <div className="space-y-4">
          {description && <p className="text-[15px] text-muted-foreground">{description}</p>}
          {message && <p className="text-sm text-danger" role="alert">{message}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={close} disabled={pending}>
              Hủy
            </Button>
            <Button
              type="button"
              data-autofocus
              variant={tone === "danger" ? "danger" : "primary"}
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = (await action()) as { ok?: boolean; message?: string } | undefined;
                  if (result && result.ok === false) setMessage(result.message ?? "Có lỗi xảy ra.");
                  else close();
                })
              }
            >
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {confirmLabel}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/** Runs a server action immediately (no confirmation) with a pending state. */
export function ActionButton({
  action,
  children,
  className,
  label,
}: {
  action: () => Promise<unknown>;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-busy={pending}
      aria-label={label}
      onClick={() => startTransition(async () => void (await action()))}
      className={className ?? buttonClass("secondary", "sm")}
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
}

/** Dismissible success line shown after a form action succeeds. */
export function FormMessage({ state }: { state: { ok?: boolean; message?: string } }) {
  if (!state.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={cn(
        "rounded-lg px-3 py-2 text-sm",
        state.ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger",
      )}
    >
      {state.message}
    </p>
  );
}
