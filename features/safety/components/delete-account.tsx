"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { t } from "@/lib/i18n";
import { deleteAccount } from "../actions";
import { ConfirmDialog } from "./confirm-dialog";

/** "Delete my account", confirmed by typing DELETE. On success the server signs out and redirects. */
export function DeleteAccount() {
  const [open, setOpen] = React.useState(false);
  const [typed, setTyped] = React.useState("");
  const word = t("settings.deleteWord");
  const inputId = React.useId();

  async function confirm() {
    const result = await deleteAccount(typed);
    // On success deleteAccount redirects, so only failures come back here.
    if (result && !result.ok) {
      toast.error(result.message);
      return false;
    }
    return true;
  }

  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        {t("settings.deleteButton")}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setTyped("");
        }}
        title={t("settings.deleteDialogTitle")}
        body={t("settings.deleteBody")}
        confirmLabel={t("settings.deleteConfirm")}
        confirmDisabled={typed.trim() !== word}
        onConfirm={confirm}
      >
        <div className="flex flex-col gap-2">
          <label htmlFor={inputId} className="text-sm font-semibold">
            {t("settings.deleteConfirmLabel", { word })}
          </label>
          <Input
            id={inputId}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </div>
      </ConfirmDialog>
    </>
  );
}
