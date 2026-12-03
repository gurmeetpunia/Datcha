"use client";

import * as React from "react";
import { Inbox } from "lucide-react";
import { ActionBar } from "@/components/ui/action-bar";
import { Button } from "@/components/ui/button";
import { ChatBubble } from "@/components/ui/chat-bubble";
import { Chip, ToggleChip } from "@/components/ui/chip";
import { ConversationRow } from "@/components/ui/conversation-row";
import { EditionCard } from "@/components/ui/edition-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MatchPostcard } from "@/components/ui/match-postcard";
import { PhotoCarousel } from "@/components/ui/photo-carousel";
import { PollBubble } from "@/components/ui/poll-bubble";
import { PostcardComposer, type PostcardSubject } from "@/components/ui/postcard-composer";
import { PromptCard } from "@/components/ui/prompt-card";
import { ReplyChips } from "@/components/ui/reply-chips";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { cityLabel, editionIssueLabel, editionThemeFor } from "@/lib/format";
import { t } from "@/lib/i18n";
import type { LikedItem } from "@/types/domain";
import { sampleConversations, sampleMatch, samplePoll, sampleProfile, sampleReplies } from "./sample-data";

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-6 border-t border-champagne py-10 dark:border-border">
      <h2 id={`${id}-title`} className="mb-6 font-display text-3xl font-semibold text-strong">
        {title}
      </h2>
      {children}
    </section>
  );
}

const demoInterests = ["Filter coffee", "Bouldering", "Old Hindi songs", "Street food", "Board games"];

export function StyleguideDemos() {
  const [selected, setSelected] = React.useState<string[]>(["Filter coffee"]);
  const [composerOpen, setComposerOpen] = React.useState(false);
  const [subject, setSubject] = React.useState<PostcardSubject | null>(null);
  const [vote, setVote] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState("");

  const openComposer = (item: LikedItem) => {
    if (item.type === "photo") {
      const photo = sampleProfile.photos.find((p) => p.id === item.id);
      if (photo) setSubject({ type: "photo", src: photo.src, alt: photo.alt });
    } else {
      const prompt = sampleProfile.prompts.find((p) => p.id === item.id);
      if (prompt) setSubject({ type: "prompt", question: prompt.question, answer: prompt.answer });
    }
    setComposerOpen(true);
  };

  const demoToast = () => toast(t("styleguide.demoNotice"));
  const poll = {
    ...samplePoll,
    options: samplePoll.options.map((o) => ({ ...o, votes: o.votes + (o.id === vote ? 1 : 0) })),
  };
  const issue = editionIssueLabel(1, editionThemeFor(1));

  return (
    <>
      <Section id="buttons" title={t("styleguide.buttons")}>
        <div className="flex flex-wrap items-center gap-3">
          <Button>{t("postcard.sendWithNote")}</Button>
          <Button variant="strong">{t("match.sendMessage")}</Button>
          <Button variant="secondary">{t("actions.continue")}</Button>
          <Button variant="outline">{t("actions.cancel")}</Button>
          <Button variant="ghost">{t("postcard.sendPlain")}</Button>
          <Button variant="link">{t("shell.backHome")}</Button>
          <Button disabled>{t("actions.save")}</Button>
          <Button size="sm" variant="outline">
            {t("actions.save")}
          </Button>
          <Button size="lg">{t("landing.join")}</Button>
        </div>
      </Section>

      <Section id="inputs" title={t("styleguide.inputs")}>
        <div className="flex max-w-sm flex-col gap-2">
          <Label htmlFor="sg-name">{t("styleguide.inputLabel")}</Label>
          <Input id="sg-name" placeholder={t("styleguide.inputPlaceholder")} aria-describedby="sg-name-hint" />
          <p id="sg-name-hint" className="text-sm text-muted-foreground">
            {t("styleguide.inputHint")}
          </p>
        </div>
      </Section>

      <Section id="chips" title={t("styleguide.chips")}>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <Chip>{cityLabel("mumbai")}</Chip>
            <Chip>{t("intentions.long_term")}</Chip>
          </div>
          <div className="flex flex-wrap gap-2">
            {demoInterests.map((interest) => (
              <ToggleChip
                key={interest}
                selected={selected.includes(interest)}
                onClick={() =>
                  setSelected((prev) =>
                    prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest],
                  )
                }
              >
                {interest}
              </ToggleChip>
            ))}
          </div>
        </div>
      </Section>

      <Section id="prompts" title={t("styleguide.prompts")}>
        <div className="grid max-w-lg gap-4">
          <PromptCard
            question={sampleProfile.prompts[0]?.question ?? ""}
            answer={sampleProfile.prompts[0]?.answer ?? ""}
            like={{ label: t("actions.like"), onLike: () => openComposer({ type: "prompt", id: sampleProfile.prompts[0]?.id ?? "" }) }}
          />
          <PromptCard question={sampleProfile.prompts[1]?.question ?? ""} answer={sampleProfile.prompts[1]?.answer ?? ""} />
        </div>
      </Section>

      <Section id="carousel" title={t("styleguide.carousel")}>
        <PhotoCarousel
          className="max-w-sm"
          photos={sampleProfile.photos}
          name={sampleProfile.firstName}
          onLikePhoto={(photo) => openComposer({ type: "photo", id: photo.id })}
        />
      </Section>

      <Section id="edition-card" title={t("styleguide.editionCard")}>
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,520px)_1fr]">
          <EditionCard profile={sampleProfile} issueLabel={issue} onLike={openComposer} />
          <div className="flex flex-col gap-10 lg:sticky lg:top-6">
            <div>
              <h3 className="mb-4 text-sm font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                {t("styleguide.actionBar")}
              </h3>
              <ActionBar onPass={demoToast} onSuper={demoToast} onLike={demoToast} onUndo={demoToast} />
            </div>
            <div>
              <h3 className="mb-4 text-sm font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                {t("styleguide.composer")}
              </h3>
              <Button
                variant="outline"
                onClick={() => openComposer({ type: "prompt", id: sampleProfile.prompts[1]?.id ?? "" })}
              >
                {t("postcard.title")}
              </Button>
            </div>
          </div>
        </div>
        <PostcardComposer
          open={composerOpen}
          onOpenChange={setComposerOpen}
          name={sampleProfile.firstName}
          subject={subject}
          onSend={() => {
            demoToast();
          }}
        />
      </Section>

      <Section id="match" title={t("styleguide.matchPostcard")}>
        <div className="grid place-items-center rounded-[var(--radius-card)] bg-burgundy px-6 py-14">
          <p className="mb-8 font-display text-5xl font-semibold text-cream italic">{t("match.title")}</p>
          <MatchPostcard
            a={{ name: sampleProfile.firstName, photo: sampleProfile.photos[0]! }}
            b={sampleMatch}
            city={cityLabel(sampleProfile.city)}
          />
          <div className="mt-10 flex w-full max-w-sm flex-col gap-3">
            <Button size="lg" className="bg-cream text-burgundy hover:bg-cream/90 dark:bg-cream dark:text-burgundy">
              {t("match.sendMessage")}
            </Button>
            <Button size="lg" variant="ghost" className="text-cream hover:bg-cream/10">
              {t("match.keepDiscovering")}
            </Button>
          </div>
        </div>
      </Section>

      <Section id="chat" title={t("styleguide.chat")}>
        <div className="flex max-w-lg flex-col gap-3 rounded-[var(--radius-card)] bg-background p-4 ring-1 ring-champagne dark:ring-border">
          <PollBubble question={poll.question} options={poll.options} votedOptionId={vote} onVote={setVote} />
          <ChatBubble mine={false} body="Okay I have to know. Which chutney?" time="9:38 pm" />
          <ChatBubble
            mine
            body="Coconut, obviously. Anything else is a crime."
            time="9:41 pm"
            status="read"
            replyTo={{ name: "Meera", body: "Okay I have to know. Which chutney?" }}
            reactions={[{ emoji: "😂", count: 1 }]}
          />
          <ChatBubble mine={false} body={null} deleted time="9:42 pm" />
          <ChatBubble mine body={draft || "…"} time="9:43 pm" status="sent" />
          <ReplyChips replies={sampleReplies} onPick={setDraft} />
        </div>
      </Section>

      <Section id="conversations" title={t("styleguide.conversations")}>
        <ul className="flex max-w-md flex-col gap-1">
          {sampleConversations.map((c, index) => (
            <li key={c.name}>
              <ConversationRow {...c} active={index === 0} />
            </li>
          ))}
        </ul>
      </Section>

      <Section id="overlays" title={t("styleguide.overlays")}>
        <div className="flex flex-wrap gap-3">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline">{t("styleguide.openSheet")}</Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="mx-auto max-w-lg">
              <SheetHeader>
                <SheetTitle>{t("styleguide.sheetTitle")}</SheetTitle>
                <SheetDescription>{t("styleguide.sheetBody")}</SheetDescription>
              </SheetHeader>
              <div className="px-5 pb-6">
                <Button className="w-full">{t("actions.continue")}</Button>
              </div>
            </SheetContent>
          </Sheet>
          <Button variant="outline" onClick={() => toast.success(t("styleguide.toastMessage"))}>
            {t("styleguide.showToast")}
          </Button>
        </div>
      </Section>

      <Section id="skeletons" title={t("styleguide.skeletons")}>
        <div className="flex max-w-sm flex-col gap-3" role="status" aria-label={t("styleguide.skeletons")}>
          <Skeleton className="aspect-[4/5] w-full rounded-[var(--radius-card)]" />
          <Skeleton className="h-10 w-1/2" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-20 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-full" />
            <Skeleton className="h-8 w-16 rounded-full" />
          </div>
        </div>
      </Section>

      <Section id="empty" title={t("styleguide.emptyState")}>
        <EmptyState
          icon={Inbox}
          title={t("empty.likesTitle")}
          body={t("empty.likesBody")}
          aside={t("styleguide.handSample")}
        />
      </Section>
    </>
  );
}
