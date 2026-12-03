import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Eye } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { signOut } from "@/features/auth/actions";
import { MeEditor } from "@/features/profile/components/me-editor";
import { VisibilityToggle } from "@/features/profile/components/visibility-toggle";
import { getInterestCatalogue, getMyProfile, getPromptCatalogue, toPublicProfile } from "@/features/profile/queries";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("pages.me.title") };

export default function MePage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-8 px-5 py-8 lg:py-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-5xl font-semibold text-strong">{t("pages.me.title")}</h1>
        <div className="flex items-center gap-2">
          <Link href="/me/preview" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <Eye aria-hidden />
            {t("profile.preview")}
          </Link>
          <form action={signOut}>
            <Button type="submit" variant="ghost" size="sm">
              {t("auth.signOut")}
            </Button>
          </form>
        </div>
      </header>
      <Suspense fallback={<MeSkeleton />}>
        <MeContent />
      </Suspense>
    </div>
  );
}

function MeSkeleton() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label={t("shell.loading")}>
      <div className="grid gap-2 sm:grid-cols-2">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-11 w-28 rounded-full" />
        <Skeleton className="h-11 w-32 rounded-full" />
        <Skeleton className="h-11 w-24 rounded-full" />
      </div>
      <Skeleton className="aspect-[4/5] w-full rounded-[var(--radius-card)]" />
    </div>
  );
}

async function MeContent() {
  const [me, interestCatalogue, promptCatalogue] = await Promise.all([
    getMyProfile(),
    getInterestCatalogue(),
    getPromptCatalogue(),
  ]);
  const { profile } = me;
  return (
    <>
      <VisibilityToggle value={profile.visibility} />
      <MeEditor
        data={{
          userId: me.userId,
          publicProfile: toPublicProfile(me),
          photos: me.photos.map((p) => ({ id: p.id, url: p.url })),
          basics: { firstName: profile.first_name, birthDate: profile.birth_date },
          identity: { gender: profile.gender, pronouns: profile.pronouns, showMe: me.preferences?.genders ?? [] },
          place: { city: profile.city, intention: profile.intention },
          about: { job: profile.job, bio: profile.bio },
          interestIds: me.interests.map((i) => i.id),
          prompts: me.prompts,
          interestCatalogue,
          promptCatalogue,
        }}
      />
    </>
  );
}
