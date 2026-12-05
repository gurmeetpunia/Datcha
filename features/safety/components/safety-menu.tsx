"use client";

import * as React from "react";
import { DropdownMenu } from "radix-ui";
import { Ban, EllipsisVertical, Flag, HeartOff } from "lucide-react";
import { toast } from "@/components/ui/toast";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { blockUser, unmatch } from "../actions";
import { ConfirmDialog } from "./confirm-dialog";
import { ReportDialog, type ReportTarget } from "./report-dialog";

export type SafetyOutcome = "reported" | "blocked" | "unmatched";

type SafetyMenuProps = {
  target: ReportTarget;
  /** Offer "Unmatch" (chat only) */
  matchId?: string;
  /** After a block, unmatch, or a report that also blocked: the caller hides this person. */
  onDone?: (outcome: SafetyOutcome) => void;
  className?: string;
};

const itemClass =
  "flex min-h-11 cursor-default items-center gap-3 rounded-xl px-3 text-[15px] outline-none select-none data-[highlighted]:bg-muted";

/** Report, block and unmatch for one person. */
export function SafetyMenu({ target, matchId, onDone, className }: SafetyMenuProps) {
  const [dialog, setDialog] = React.useState<"report" | "block" | "unmatch" | null>(null);

  async function confirmBlock() {
    const result = await blockUser(target.id);
    if (!result.ok) {
      toast.error(result.message);
      return false;
    }
    toast(t("safety.blocked", { name: target.name }));
    onDone?.("blocked");
    return true;
  }

  async function confirmUnmatch() {
    if (!matchId) return false;
    const result = await unmatch(matchId);
    if (!result.ok) {
      toast.error(result.message);
      return false;
    }
    toast(t("safety.unmatched", { name: target.name }));
    onDone?.("unmatched");
    return true;
  }

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          aria-label={t("safety.moreFor", { name: target.name })}
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 data-[state=open]:bg-muted",
            className,
          )}
        >
          <EllipsisVertical className="size-5" aria-hidden />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={6}
            collisionPadding={12}
            className="z-50 min-w-52 rounded-2xl border border-champagne bg-popover p-1.5 text-popover-foreground shadow-warm dark:border-border"
          >
            <DropdownMenu.Item className={itemClass} onSelect={() => setDialog("report")}>
              <Flag className="size-5" aria-hidden />
              {t("safety.report")}
            </DropdownMenu.Item>
            <DropdownMenu.Item className={cn(itemClass, "text-destructive")} onSelect={() => setDialog("block")}>
              <Ban className="size-5" aria-hidden />
              {t("safety.block")}
            </DropdownMenu.Item>
            {matchId ? (
              <DropdownMenu.Item className={cn(itemClass, "text-destructive")} onSelect={() => setDialog("unmatch")}>
                <HeartOff className="size-5" aria-hidden />
                {t("safety.unmatch")}
              </DropdownMenu.Item>
            ) : null}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <ReportDialog
        open={dialog === "report"}
        onOpenChange={(open) => setDialog(open ? "report" : null)}
        target={target}
        onReported={(blocked) => onDone?.(blocked ? "blocked" : "reported")}
      />
      <ConfirmDialog
        open={dialog === "block"}
        onOpenChange={(open) => setDialog(open ? "block" : null)}
        title={t("safety.blockTitle", { name: target.name })}
        body={t("safety.blockBody")}
        confirmLabel={t("safety.blockConfirm")}
        onConfirm={confirmBlock}
      />
      <ConfirmDialog
        open={dialog === "unmatch"}
        onOpenChange={(open) => setDialog(open ? "unmatch" : null)}
        title={t("safety.unmatchTitle", { name: target.name })}
        body={t("safety.unmatchBody")}
        confirmLabel={t("safety.unmatchConfirm")}
        onConfirm={confirmUnmatch}
      />
    </>
  );
}
