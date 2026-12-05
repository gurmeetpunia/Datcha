"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { chatDay, chatDayLabel } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { unblockUser } from "../actions";
import type { BlockedPerson } from "../queries";

/** Your blocked people, each with Unblock. */
export function BlockedList({ people }: { people: BlockedPerson[] }) {
  const [items, setItems] = React.useState(people);
  const [busy, setBusy] = React.useState<string | null>(null);

  async function unblock(person: BlockedPerson) {
    setBusy(person.id);
    const result = await unblockUser(person.id);
    setBusy(null);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setItems((list) => list.filter((p) => p.id !== person.id));
    toast(t("settings.unblocked", { name: person.name }));
  }

  if (items.length === 0) return <p className="text-muted-foreground">{t("settings.blockedEmpty")}</p>;

  const labels = { today: t("chat.today"), yesterday: t("chat.yesterday") };
  return (
    <ul className="flex flex-col divide-y divide-champagne dark:divide-border">
      {items.map((person) => (
        <li key={person.id} className="flex items-center justify-between gap-3 py-3">
          <span className="min-w-0">
            <span className="block truncate font-medium">{person.name}</span>
            <span className="block text-sm text-muted-foreground">
              {t("settings.blockedOn", { date: chatDayLabel(chatDay(person.blockedAt), labels) })}
            </span>
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={busy === person.id}
            onClick={() => void unblock(person)}
            aria-label={t("settings.unblockLabel", { name: person.name })}
          >
            {t("settings.unblock")}
          </Button>
        </li>
      ))}
    </ul>
  );
}
