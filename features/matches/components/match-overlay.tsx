"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Dialog } from "radix-ui";
import { buttonVariants } from "@/components/ui/button";
import { MatchPostcard } from "@/components/ui/match-postcard";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ProfilePhoto } from "@/types/domain";

export type MatchMoment = {
  matchId: string;
  other: { name: string; photo: ProfilePhoto | null };
  me: { name: string; photo: ProfilePhoto | null };
  /** City label for "Greetings from {city}" */
  city: string;
};

const placeholder = (name: string): ProfilePhoto => ({ id: name, src: "/icon.svg", alt: name });

/**
 * The match moment: full-screen burgundy, a tilted postcard with both main photos, and two ways
 * out. A real dialog, so focus is trapped and Escape means "keep discovering".
 */
export function MatchOverlay({ moment, onClose }: { moment: MatchMoment | null; onClose: () => void }) {
  return (
    <Dialog.Root open={moment !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-burgundy" />
        <Dialog.Content
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 overflow-y-auto px-6 py-10 text-cream outline-none"
          aria-describedby={undefined}
        >
          {moment ? (
            <>
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="text-center"
              >
                <Dialog.Title className="font-display text-6xl font-semibold italic">{t("match.title")}</Dialog.Title>
                <p className="mt-3 max-w-sm text-[17px] text-cream/85">{t("match.body", { name: moment.other.name })}</p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.85, rotate: -10 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ duration: 0.35, ease: "easeOut", delay: 0.05 }}
                className="flex w-full justify-center"
              >
                <MatchPostcard
                  a={{ name: moment.me.name, photo: moment.me.photo ?? placeholder(moment.me.name) }}
                  b={{ name: moment.other.name, photo: moment.other.photo ?? placeholder(moment.other.name) }}
                  city={moment.city}
                />
              </motion.div>

              <div className="flex w-full max-w-sm flex-col gap-3">
                <Link
                  href={`/chats/${moment.matchId}`}
                  autoFocus
                  className={cn(buttonVariants({ size: "lg" }), "w-full bg-cream text-burgundy hover:bg-ivory")}
                >
                  {t("match.sendMessage")}
                </Link>
                <Dialog.Close
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "lg" }),
                    "w-full text-cream hover:bg-cream/10 hover:text-cream",
                  )}
                >
                  {t("match.keepDiscovering")}
                </Dialog.Close>
              </div>
            </>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
