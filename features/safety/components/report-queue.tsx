"use client";

import * as React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { chatDay, chatDayLabel, chatTime } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { reinstateUser, resolveReport } from "../actions";
import type { AdminReport } from "../queries";
import type { AdminAction } from "../schema";

/** Report cards with the decisions an admin can take. Resolved cards leave the open queue. */
export function ReportQueue({ reports, editable }: { reports: AdminReport[]; editable: boolean }) {
  const [items, setItems] = React.useState(reports);
  if (items.length === 0) return <p className="text-muted-foreground">{t("admin.empty")}</p>;
  return (
    <ul className="flex flex-col gap-4">
      {items.map((report) => (
        <li key={report.id}>
          <ReportCard
            report={report}
            editable={editable}
            onResolved={() => setItems((list) => list.filter((r) => r.id !== report.id))}
            onReinstated={() =>
              setItems((list) => list.map((r) => (r.target_id === report.target_id ? { ...r, target_suspended: false } : r)))
            }
          />
        </li>
      ))}
    </ul>
  );
}

function ReportCard({
  report: r,
  editable,
  onResolved,
  onReinstated,
}: {
  report: AdminReport;
  editable: boolean;
  onResolved: () => void;
  onReinstated: () => void;
}) {
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const noteId = React.useId();
  const labels = { today: t("chat.today"), yesterday: t("chat.yesterday") };

  async function act(action: AdminAction) {
    setBusy(true);
    const result = await resolveReport({ reportId: r.id, action, note });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast(t("admin.done"));
    onResolved();
  }

  async function reinstate() {
    if (!r.target_id) return;
    setBusy(true);
    const result = await reinstateUser(r.target_id);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast(t("admin.reinstated"));
    onReinstated();
  }

  return (
    <article className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-champagne bg-card p-5 dark:border-border">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl font-semibold text-strong">{t(`safety.reasons.${r.reason}`)}</h2>
        <time className="text-sm text-muted-foreground" dateTime={r.created_at}>
          {chatDayLabel(chatDay(r.created_at), labels)} · {chatTime(r.created_at)}
        </time>
      </header>

      <dl className="grid gap-1 text-sm sm:grid-cols-2">
        <div>
          <dt className="sr-only">{t("admin.against", { name: "" })}</dt>
          <dd className="font-medium">
            {t("admin.against", { name: r.target_name ?? t("admin.someone") })}
            {r.target_is_seed ? <span className="ml-2 rounded-full border border-dashed px-2 text-xs">{t("admin.sample")}</span> : null}
            {r.target_suspended ? (
              <span className="ml-2 rounded-full bg-destructive px-2 text-xs text-cream dark:text-night">{t("admin.suspended")}</span>
            ) : null}
          </dd>
        </div>
        <div className="text-muted-foreground sm:text-right">
          {t("admin.reportedBy", { name: r.reporter_name ?? t("admin.someone") })}
        </div>
        <div className="text-muted-foreground">
          {r.target_open_reports === 1 ? t("admin.openReportsOne") : t("admin.openReports", { count: r.target_open_reports })}
        </div>
      </dl>

      {r.details ? (
        <div>
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("admin.details")}</h3>
          <p className="mt-1 whitespace-pre-wrap">{r.details}</p>
        </div>
      ) : null}

      {r.message_id ? (
        <div>
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("admin.message")}</h3>
          {r.message_deleted ? (
            <p className="mt-1 text-muted-foreground italic">{t("admin.noContent")}</p>
          ) : r.mediaUrl ? (
            <Image src={r.mediaUrl} alt="" width={240} height={320} unoptimized className="mt-2 h-auto w-48 rounded-2xl" />
          ) : (
            <blockquote className="mt-1 rounded-2xl border-l-2 border-terracotta bg-muted px-3 py-2">{r.message_body}</blockquote>
          )}
        </div>
      ) : null}

      {r.photo_id ? (
        <div>
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("admin.photo")}</h3>
          {r.photo_status === "rejected" || !r.photoUrl ? (
            <p className="mt-1 text-muted-foreground italic">{t("admin.noContent")}</p>
          ) : (
            <Image src={r.photoUrl} alt="" width={240} height={300} unoptimized className="mt-2 h-auto w-48 rounded-2xl" />
          )}
        </div>
      ) : null}

      {editable ? (
        <div className="flex flex-col gap-3 border-t border-champagne pt-4 dark:border-border">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={noteId} className="text-sm font-semibold">
              {t("admin.note")}
            </label>
            <Input id={noteId} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" disabled={busy} onClick={() => void act("dismiss")}>
              {t("admin.dismiss")}
            </Button>
            {r.message_id && !r.message_deleted ? (
              <Button variant="secondary" size="sm" disabled={busy} onClick={() => void act("remove_message")}>
                {t("admin.removeMessage")}
              </Button>
            ) : null}
            {r.photo_id && r.photo_status !== "rejected" ? (
              <Button variant="secondary" size="sm" disabled={busy} onClick={() => void act("remove_photo")}>
                {t("admin.removePhoto")}
              </Button>
            ) : null}
            {r.target_id && !r.target_suspended ? (
              <Button variant="destructive" size="sm" disabled={busy} onClick={() => void act("suspend")}>
                {t("admin.suspend")}
              </Button>
            ) : null}
          </div>
        </div>
      ) : r.target_suspended ? (
        <div className="border-t border-champagne pt-4 dark:border-border">
          <Button variant="outline" size="sm" disabled={busy} onClick={() => void reinstate()}>
            {t("admin.reinstate")}
          </Button>
        </div>
      ) : null}
    </article>
  );
}
