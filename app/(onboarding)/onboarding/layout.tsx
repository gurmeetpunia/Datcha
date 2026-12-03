import { Wordmark } from "@/components/brand/wordmark";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import { OnboardingProgress } from "@/features/onboarding/components/onboarding-progress";
import { t } from "@/lib/i18n";

export default function OnboardingLayout({ children }: LayoutProps<"/onboarding">) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-5 pt-5 pb-10">
      <header className="flex items-center justify-between gap-3">
        <Wordmark />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <form action={signOut}>
            <Button type="submit" variant="ghost" size="sm">
              {t("auth.signOut")}
            </Button>
          </form>
        </div>
      </header>
      <OnboardingProgress />
      <main id="main" className="flex-1">
        {children}
      </main>
    </div>
  );
}
