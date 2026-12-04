"use client";

import * as React from "react";
import { Pencil } from "lucide-react";
import { EditionCard } from "@/components/ui/edition-card";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { t, type MessageKey } from "@/lib/i18n";
import type { PublicProfile } from "@/types/domain";
import { PhotoManager, type ManagedPhoto } from "./photo-manager";
import { AboutForm, BasicsForm, IdentityForm, InterestsForm, PlaceForm, PromptsForm } from "./profile-forms";

type Section = "basics" | "identity" | "place" | "about" | "interests" | "photos" | "prompts";

const SECTIONS: { id: Section; key: MessageKey }[] = [
  { id: "photos", key: "profile.sections.photos" },
  { id: "basics", key: "profile.sections.basics" },
  { id: "about", key: "profile.sections.about" },
  { id: "place", key: "profile.sections.place" },
  { id: "interests", key: "profile.sections.interests" },
  { id: "prompts", key: "profile.sections.prompts" },
  { id: "identity", key: "profile.sections.identity" },
];

export type MeEditorData = {
  userId: string;
  publicProfile: PublicProfile | null;
  photos: ManagedPhoto[];
  basics: { firstName: string | null; birthDate: string | null };
  identity: { gender: string | null; pronouns: string | null; showMe: string[] };
  place: { city: string | null; intention: string | null };
  about: { job: string | null; bio: string | null };
  interestIds: number[];
  prompts: { promptId: number; answer: string; position: number }[];
  interestCatalogue: { id: number; label: string }[];
  promptCatalogue: { id: number; text: string }[];
};

/**
 * /me: the profile in the same magazine layout others see, with an Edit
 * button per section that opens the form in a sheet.
 */
export function MeEditor({ data }: { data: MeEditorData }) {
  const [open, setOpen] = React.useState<Section | null>(null);
  const close = React.useCallback(() => setOpen(null), []);
  const title = open ? t(SECTIONS.find((s) => s.id === open)?.key ?? "profile.edit") : "";

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label={t("profile.edit")} className="scrollbar-none relative -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {SECTIONS.map((section) => (
          <button
            key={section.id}
            type="button"
            onClick={() => setOpen(section.id)}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-champagne bg-card px-4 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40 dark:border-border"
          >
            <Pencil className="size-4" aria-hidden />
            <span className="sr-only">{t("profile.edit")}: </span>
            {t(section.key)}
          </button>
        ))}
      </nav>

      {data.publicProfile ? (
        <EditionCard profile={data.publicProfile} />
      ) : (
        <p className="text-destructive">{t("profile.incomplete")}</p>
      )}

      <Sheet open={open !== null} onOpenChange={(next) => !next && close()}>
        <SheetContent side="bottom" className="mx-auto w-full max-w-xl lg:bottom-6 lg:rounded-[var(--radius-card)] lg:border">
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription className="sr-only">{t("profile.editSection", { section: title })}</SheetDescription>
          </SheetHeader>
          <div className="overflow-y-auto px-5 pb-6">
            {open === "basics" ? <BasicsForm mode="edit" defaults={data.basics} onSaved={close} /> : null}
            {open === "identity" ? <IdentityForm mode="edit" defaults={data.identity} onSaved={close} /> : null}
            {open === "place" ? <PlaceForm mode="edit" defaults={data.place} onSaved={close} /> : null}
            {open === "about" ? <AboutForm mode="edit" defaults={data.about} onSaved={close} /> : null}
            {open === "interests" ? (
              <InterestsForm
                mode="edit"
                catalogue={data.interestCatalogue}
                selectedIds={data.interestIds}
                onSaved={close}
              />
            ) : null}
            {open === "prompts" ? (
              <PromptsForm mode="edit" catalogue={data.promptCatalogue} current={data.prompts} onSaved={close} />
            ) : null}
            {open === "photos" ? <PhotoManager userId={data.userId} photos={data.photos} /> : null}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
