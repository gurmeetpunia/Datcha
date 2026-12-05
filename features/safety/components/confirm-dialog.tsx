"use client";

import * as React from "react";
import { AlertDialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body: string;
  confirmLabel: string;
  /** Return false to keep the dialog open (for example when the action failed). */
  onConfirm: () => Promise<boolean> | boolean;
  /** Extra content between the body and the buttons, e.g. a "type DELETE" field */
  children?: React.ReactNode;
  confirmDisabled?: boolean;
};

/** A blocking yes/no for actions that can't be taken back (block, unmatch, delete account). */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  body,
  confirmLabel,
  onConfirm,
  children,
  confirmDisabled,
}: ConfirmDialogProps) {
  const [busy, setBusy] = React.useState(false);

  async function confirm(event: React.MouseEvent) {
    event.preventDefault();
    setBusy(true);
    const close = await onConfirm();
    setBusy(false);
    if (close) onOpenChange(false);
  }

  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => (busy ? undefined : onOpenChange(next))}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-espresso/50 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-[var(--radius-card)] border border-champagne bg-popover p-6 text-popover-foreground shadow-warm outline-none dark:border-border">
          <AlertDialog.Title className="font-display text-3xl leading-tight font-semibold text-strong">{title}</AlertDialog.Title>
          <AlertDialog.Description className="text-[15px] leading-relaxed text-muted-foreground">{body}</AlertDialog.Description>
          {children}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialog.Cancel asChild>
              <Button variant="ghost" disabled={busy}>
                {t("actions.cancel")}
              </Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button variant="destructive" onClick={(e) => void confirm(e)} disabled={busy || confirmDisabled}>
                {confirmLabel}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
