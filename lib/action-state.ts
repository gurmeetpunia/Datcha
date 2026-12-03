import type { z } from "zod";

/** Result shape every form Server Action returns to `useActionState`. */
export type ActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Submitted values echoed back so fields keep their input after React resets the form. */
  values?: Record<string, string | string[]>;
};

export const initialActionState: ActionState = { ok: false };

export function fromZodError(error: z.ZodError, values?: ActionState["values"]): ActionState {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "form";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return { ok: false, fieldErrors, message: fieldErrors.form?.[0], values };
}

/** Plain string/string[] snapshot of a FormData, for echoing back. */
export function formValues(formData: FormData): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {};
  for (const key of new Set(formData.keys())) {
    if (key.startsWith("$ACTION")) continue;
    const all = formData.getAll(key).filter((v): v is string => typeof v === "string");
    out[key] = all.length > 1 || key === "showMe" || key === "interestIds" ? all : (all[0] ?? "");
  }
  return out;
}
