"use client";

import * as React from "react";
import { DropdownMenu } from "radix-ui";
import { Ellipsis, Flag, Reply, Trash2 } from "lucide-react";
import { product } from "@/config/product";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type MessageMenuProps = {
  myReaction: string | null;
  canDelete: boolean;
  onReact: (emoji: string | null) => void;
  onReply: () => void;
  onDelete: () => void;
  /** Their messages only */
  onReport?: () => void;
};

const itemClass =
  "flex min-h-11 cursor-default items-center gap-3 rounded-xl px-3 text-[15px] outline-none select-none data-[highlighted]:bg-muted";

/** Reply, react and delete for one message. Always reachable by keyboard; faint until hovered. */
export function MessageMenu({ myReaction, canDelete, onReact, onReply, onDelete, onReport }: MessageMenuProps) {
  // After "Reply", focus belongs in the message box, not back on this button.
  const keepFocusAway = React.useRef(false);
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={t("chat.actions")}
        className="grid size-9 place-items-center rounded-full text-muted-foreground opacity-60 outline-none group-hover:opacity-100 hover:bg-muted focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/40 data-[state=open]:bg-muted data-[state=open]:opacity-100"
      >
        <Ellipsis className="size-5" aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          sideOffset={6}
          collisionPadding={12}
          onCloseAutoFocus={(event) => {
            if (keepFocusAway.current) {
              event.preventDefault();
              keepFocusAway.current = false;
            }
          }}
          className="z-50 min-w-56 rounded-2xl border border-champagne bg-popover p-1.5 text-popover-foreground shadow-warm dark:border-border"
        >
          <div role="group" aria-label={t("chat.actions")} className="flex justify-between gap-0.5 px-1 pb-1">
            {product.chat.reactions.map((emoji) => {
              const chosen = myReaction === emoji;
              return (
                <DropdownMenu.Item
                  key={emoji}
                  onSelect={() => onReact(chosen ? null : emoji)}
                  aria-label={chosen ? t("chat.removeReaction", { emoji }) : t("chat.reactWith", { emoji })}
                  className={cn(
                    "grid size-10 cursor-default place-items-center rounded-full text-xl outline-none data-[highlighted]:bg-muted",
                    chosen && "bg-peach/50 dark:bg-terracotta/30",
                  )}
                >
                  {emoji}
                </DropdownMenu.Item>
              );
            })}
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item
            onSelect={() => {
              keepFocusAway.current = true;
              onReply();
            }}
            className={itemClass}
          >
            <Reply className="size-5" aria-hidden />
            {t("chat.reply")}
          </DropdownMenu.Item>
          {onReport ? (
            <DropdownMenu.Item onSelect={onReport} className={cn(itemClass, "text-destructive")}>
              <Flag className="size-5" aria-hidden />
              {t("safety.reportMessage")}
            </DropdownMenu.Item>
          ) : null}
          {canDelete ? (
            <DropdownMenu.Item onSelect={onDelete} className={cn(itemClass, "text-destructive")}>
              <Trash2 className="size-5" aria-hidden />
              {t("chat.delete")}
            </DropdownMenu.Item>
          ) : null}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
