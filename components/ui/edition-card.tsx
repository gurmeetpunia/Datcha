"use client";

import { shouldSkipOptimization } from "@/lib/images";
import * as React from "react";
import Image from "next/image";
import { BadgeCheck, Briefcase, MapPin } from "lucide-react";
import { Chip } from "@/components/ui/chip";
import { LikeTarget } from "@/components/ui/like-target";
import { PromptCard } from "@/components/ui/prompt-card";
import { cityLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { LikedItem, ProfilePhoto, ProfilePrompt, PublicProfile } from "@/types/domain";

type EditionCardProps = {
  profile: PublicProfile;
  /** e.g. "No. 01 · The Romantic" */
  issueLabel?: string;
  /** Called when a photo or prompt "like this" target is pressed. Omit for read-only previews. */
  onLike?: (item: LikedItem) => void;
  className?: string;
};

type Block = { kind: "photo"; photo: ProfilePhoto } | { kind: "prompt"; prompt: ProfilePrompt };

/** Prompts and remaining photos, interleaved: prompt, photo, prompt, photo… */
function interleave(photos: ProfilePhoto[], prompts: ProfilePrompt[]): Block[] {
  const blocks: Block[] = [];
  const rest = photos.slice(1);
  const length = Math.max(rest.length, prompts.length);
  for (let i = 0; i < length; i++) {
    const prompt = prompts[i];
    const photo = rest[i];
    if (prompt) blocks.push({ kind: "prompt", prompt });
    if (photo) blocks.push({ kind: "photo", photo });
  }
  return blocks;
}

function PhotoFrame({
  photo,
  name,
  onLike,
  priority,
}: {
  photo: ProfilePhoto;
  name: string;
  onLike?: () => void;
  priority?: boolean;
}) {
  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-champagne/40">
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        sizes="(min-width: 1024px) 520px, 100vw"
        priority={priority}
        unoptimized={shouldSkipOptimization(photo.src)}
        className="object-cover"
      />
      {onLike ? (
        <LikeTarget
          label={t("edition.likeThisPhoto", { name })}
          onLike={onLike}
          className="absolute right-4 bottom-4"
        />
      ) : null}
    </div>
  );
}

/**
 * The discover card, laid out like a magazine profile spread. Scrolls
 * vertically; every photo and prompt is its own like target.
 */
function EditionCard({ profile, issueLabel, onLike, className }: EditionCardProps) {
  const hero = profile.photos[0];
  const blocks = interleave(profile.photos, profile.prompts);
  const nameId = React.useId();

  return (
    <article
      aria-labelledby={nameId}
      data-slot="edition-card"
      className={cn(
        "flex flex-col gap-4 rounded-[calc(var(--radius-card)+6px)] border border-champagne bg-card p-3 shadow-warm dark:border-border",
        className,
      )}
    >
      {issueLabel || profile.isSeed ? (
        <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-1">
          {issueLabel ? (
            <p className="text-xs font-semibold tracking-[0.18em] text-terracotta-700 uppercase dark:text-terracotta-300">
              {issueLabel}
            </p>
          ) : (
            <span />
          )}
          {profile.isSeed ? (
            <span className="rounded-full border border-dashed border-olive/50 px-3 py-1 text-xs font-semibold text-olive-700 dark:border-champagne/40 dark:text-champagne">
              {t("edition.sample")}
            </span>
          ) : null}
        </div>
      ) : null}

      {hero ? (
        <PhotoFrame
          photo={hero}
          name={profile.firstName}
          priority
          onLike={onLike ? () => onLike({ type: "photo", id: hero.id }) : undefined}
        />
      ) : null}

      <header className="px-2">
        <h2 id={nameId} className="flex items-center gap-2 font-display text-5xl leading-none font-semibold text-strong">
          {profile.firstName}
          <span className="font-medium text-foreground/80">{profile.age}</span>
          {profile.isVerified ? (
            <BadgeCheck className="size-6 text-olive dark:text-champagne" aria-label={t("edition.verified")} />
          ) : null}
        </h2>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[15px] text-muted-foreground">
          {profile.pronouns ? <li>{profile.pronouns}</li> : null}
          <li className="inline-flex items-center gap-1.5">
            <MapPin className="size-4" aria-hidden />
            {cityLabel(profile.city)}
          </li>
          {profile.job ? (
            <li className="inline-flex items-center gap-1.5">
              <Briefcase className="size-4" aria-hidden />
              <span className="sr-only">{t("edition.job")}</span>
              {profile.job}
            </li>
          ) : null}
        </ul>
      </header>

      <div className="flex flex-wrap gap-2 px-2" aria-label={t("edition.interests")} role="list">
        <span role="listitem">
          <Chip className="border-olive/30 bg-olive/10 dark:bg-night-raised">{t(`intentions.${profile.intention}`)}</Chip>
        </span>
        {profile.interests.map((interest) => (
          <span role="listitem" key={interest}>
            <Chip>{interest}</Chip>
          </span>
        ))}
      </div>

      {profile.bio ? (
        <p className="px-2 text-[17px] leading-relaxed text-foreground">
          <span className="sr-only">{t("edition.about")}: </span>
          {profile.bio}
        </p>
      ) : null}

      {blocks.map((block) =>
        block.kind === "prompt" ? (
          <PromptCard
            key={block.prompt.id}
            question={block.prompt.question}
            answer={block.prompt.answer}
            like={
              onLike
                ? {
                    label: t("edition.likeThisPrompt", { name: profile.firstName, prompt: block.prompt.question }),
                    onLike: () => onLike({ type: "prompt", id: block.prompt.id }),
                  }
                : undefined
            }
          />
        ) : (
          <PhotoFrame
            key={block.photo.id}
            photo={block.photo}
            name={profile.firstName}
            onLike={onLike ? () => onLike({ type: "photo", id: block.photo.id }) : undefined}
          />
        ),
      )}
    </article>
  );
}

export { EditionCard };
