"use client";

import * as React from "react";
import { ToggleChip } from "@/components/ui/chip";
import { Input, Textarea } from "@/components/ui/input";
import { CITIES, INTENTIONS, product } from "@/config/product";
import {
  saveAbout,
  saveBasics,
  saveIdentity,
  saveInterests,
  savePlace,
  savePrompts,
} from "@/features/profile/actions";
import { GENDERS } from "@/features/profile/schema";
import { initialActionState } from "@/lib/action-state";
import { todayInProductZone } from "@/lib/dates";
import { cityLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import {
  ChoiceCard,
  describedBy,
  Field,
  listOf,
  selectClass,
  SubmitRow,
  useSavedEffect,
  valueOf,
  type FormMode,
} from "./form-bits";

type CommonProps = { mode: FormMode; backHref?: string; onSaved?: () => void };

function ModeInput({ mode }: { mode: FormMode }) {
  return <input type="hidden" name="mode" value={mode} />;
}

/** Latest birth date that is still 18+ today, for the date picker's max. */
function maxBirthDate() {
  const [y, m, d] = todayInProductZone().split("-");
  return `${Number(y) - product.minAge}-${m}-${d}`;
}

export function BasicsForm({
  defaults,
  ...common
}: CommonProps & { defaults: { firstName: string | null; birthDate: string | null } }) {
  const [state, action] = React.useActionState(saveBasics, initialActionState);
  useSavedEffect(state, common.mode, common.onSaved);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <ModeInput mode={common.mode} />
      <Field name="firstName" label={t("onboarding.name.firstName")} hint={t("onboarding.name.firstNameHint")} errors={e.firstName}>
        <Input
          id="firstName"
          name="firstName"
          autoComplete="given-name"
          required
          maxLength={40}
          defaultValue={valueOf(state, "firstName", defaults.firstName)}
          aria-invalid={e.firstName ? true : undefined}
          aria-describedby={describedBy("firstName", true, e.firstName)}
        />
      </Field>
      <Field name="birthDate" label={t("onboarding.name.birthDate")} hint={t("onboarding.name.birthDateHint")} errors={e.birthDate}>
        <Input
          id="birthDate"
          name="birthDate"
          type="date"
          autoComplete="bday"
          required
          min="1926-01-01"
          max={maxBirthDate()}
          defaultValue={valueOf(state, "birthDate", defaults.birthDate)}
          aria-invalid={e.birthDate ? true : undefined}
          aria-describedby={describedBy("birthDate", true, e.birthDate)}
        />
      </Field>
      <SubmitRow mode={common.mode} backHref={common.backHref} state={state} />
    </form>
  );
}

export function IdentityForm({
  defaults,
  ...common
}: CommonProps & { defaults: { gender: string | null; pronouns: string | null; showMe: string[] } }) {
  const [state, action] = React.useActionState(saveIdentity, initialActionState);
  useSavedEffect(state, common.mode, common.onSaved);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <ModeInput mode={common.mode} />
      <Field as="fieldset" name="gender" label={t("onboarding.identity.gender")} errors={e.gender}>
        <div className="grid gap-2 sm:grid-cols-3">
          {GENDERS.map((g) => (
            <ChoiceCard key={g} name="gender" value={g} label={t(`gender.${g}`)} defaultChecked={valueOf(state, "gender", defaults.gender) === g} />
          ))}
        </div>
      </Field>
      <Field name="pronouns" label={t("onboarding.identity.pronouns")} errors={e.pronouns}>
        <Input
          id="pronouns"
          name="pronouns"
          maxLength={30}
          placeholder={t("onboarding.identity.pronounsPlaceholder")}
          defaultValue={valueOf(state, "pronouns", defaults.pronouns)}
          aria-describedby={describedBy("pronouns", false, e.pronouns)}
        />
      </Field>
      <Field as="fieldset" name="showMe" label={t("onboarding.identity.showMe")} hint={t("onboarding.identity.showMeHint")} errors={e.showMe}>
        <div className="grid gap-2 sm:grid-cols-3">
          {GENDERS.map((g) => (
            <ChoiceCard
              key={g}
              type="checkbox"
              name="showMe"
              value={g}
              label={t(`genderPlural.${g}`)}
              defaultChecked={listOf(state, "showMe", defaults.showMe).includes(g)}
            />
          ))}
        </div>
      </Field>
      <SubmitRow mode={common.mode} backHref={common.backHref} state={state} />
    </form>
  );
}

export function PlaceForm({
  defaults,
  ...common
}: CommonProps & { defaults: { city: string | null; intention: string | null } }) {
  const [state, action] = React.useActionState(savePlace, initialActionState);
  useSavedEffect(state, common.mode, common.onSaved);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <ModeInput mode={common.mode} />
      <Field name="city" label={t("onboarding.place.city")} errors={e.city}>
        <select
          key={valueOf(state, "city", defaults.city)}
          id="city"
          name="city"
          required
          defaultValue={valueOf(state, "city", defaults.city)}
          className={selectClass}
          aria-invalid={e.city ? true : undefined}
          aria-describedby={describedBy("city", false, e.city)}
        >
          <option value="" disabled>
            {t("onboarding.place.cityPlaceholder")}
          </option>
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {cityLabel(c)}
            </option>
          ))}
        </select>
      </Field>
      <Field as="fieldset" name="intention" label={t("onboarding.place.intention")} errors={e.intention}>
        <div className="grid gap-2">
          {INTENTIONS.map((i) => (
            <ChoiceCard key={i} name="intention" value={i} label={t(`intentions.${i}`)} defaultChecked={valueOf(state, "intention", defaults.intention) === i} />
          ))}
        </div>
      </Field>
      <SubmitRow mode={common.mode} backHref={common.backHref} state={state} />
    </form>
  );
}

export function InterestsForm({
  catalogue,
  selectedIds,
  ...common
}: CommonProps & { catalogue: { id: number; label: string }[]; selectedIds: number[] }) {
  const [state, action] = React.useActionState(saveInterests, initialActionState);
  useSavedEffect(state, common.mode, common.onSaved);
  const [selected, setSelected] = React.useState<number[]>(selectedIds);
  const { min, max } = product.profile.interests;
  const e = state.fieldErrors ?? {};

  const toggle = (id: number) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= max ? prev : [...prev, id]));

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <ModeInput mode={common.mode} />
      {selected.map((id) => (
        <input key={id} type="hidden" name="interestIds" value={id} />
      ))}
      <div role="group" aria-labelledby="interests-count" className="flex flex-wrap gap-2">
        {catalogue.map((interest) => {
          const isOn = selected.includes(interest.id);
          return (
            <ToggleChip
              key={interest.id}
              selected={isOn}
              disabled={!isOn && selected.length >= max}
              onClick={() => toggle(interest.id)}
            >
              {interest.label}
            </ToggleChip>
          );
        })}
      </div>
      <p id="interests-count" aria-live="polite" className="text-sm text-muted-foreground">
        {t("onboarding.interests.count", { count: selected.length })} · {min}–{max}
      </p>
      {e.interestIds ? (
        <p role="alert" className="text-sm text-destructive">
          {e.interestIds[0]}
        </p>
      ) : null}
      <SubmitRow mode={common.mode} backHref={common.backHref} state={state} />
    </form>
  );
}

export function PromptsForm({
  catalogue,
  current,
  ...common
}: CommonProps & {
  catalogue: { id: number; text: string }[];
  current: { promptId: number; answer: string; position: number }[];
}) {
  const [state, action] = React.useActionState(savePrompts, initialActionState);
  useSavedEffect(state, common.mode, common.onSaved);
  const [chosen, setChosen] = React.useState<(number | "")[]>(() =>
    [0, 1, 2].map((i) => current.find((p) => p.position === i)?.promptId ?? ""),
  );
  const e = state.fieldErrors ?? {};
  const max = product.profile.promptAnswerMaxLength;

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <ModeInput mode={common.mode} />
      {[0, 1, 2].map((i) => {
        const promptErr = e[`prompts.${i}.promptId`];
        const answerErr = e[`prompts.${i}.answer`];
        return (
          <fieldset
            key={i}
            className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-champagne bg-card p-4 dark:border-border"
          >
            <legend className="px-1 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              {t("onboarding.prompts.prompt", { index: i + 1 })}
            </legend>
            <Field name={`promptId-${i}`} label={t("onboarding.prompts.choose")} errors={promptErr}>
              <select
                id={`promptId-${i}`}
                name={`promptId-${i}`}
                value={chosen[i]}
                onChange={(ev) => {
                  const value = ev.target.value === "" ? "" : Number(ev.target.value);
                  setChosen((prev) => prev.map((p, idx) => (idx === i ? value : p)));
                }}
                className={selectClass}
                aria-invalid={promptErr ? true : undefined}
                aria-describedby={describedBy(`promptId-${i}`, false, promptErr)}
              >
                <option value="">{t("onboarding.prompts.choose")}</option>
                {catalogue.map((p) => (
                  <option key={p.id} value={p.id} disabled={chosen.includes(p.id) && chosen[i] !== p.id}>
                    {p.text}
                  </option>
                ))}
              </select>
            </Field>
            <Field name={`answer-${i}`} label={t("onboarding.prompts.answer")} errors={answerErr}>
              <Textarea
                id={`answer-${i}`}
                name={`answer-${i}`}
                rows={3}
                maxLength={max}
                placeholder={t("onboarding.prompts.answerPlaceholder")}
                defaultValue={valueOf(state, `answer-${i}`, current.find((p) => p.position === i)?.answer)}
                aria-invalid={answerErr ? true : undefined}
                aria-describedby={describedBy(`answer-${i}`, false, answerErr)}
              />
            </Field>
          </fieldset>
        );
      })}
      {e.prompts ? (
        <p role="alert" className="text-sm text-destructive">
          {e.prompts[0]}
        </p>
      ) : null}
      <SubmitRow mode={common.mode} backHref={common.backHref} state={state} />
    </form>
  );
}

export function AboutForm({
  defaults,
  ...common
}: CommonProps & { defaults: { job: string | null; bio: string | null } }) {
  const [state, action] = React.useActionState(saveAbout, initialActionState);
  useSavedEffect(state, "edit", common.onSaved);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <Field name="job" label={t("profile.about.job")} errors={e.job}>
        <Input
          id="job"
          name="job"
          maxLength={60}
          autoComplete="organization-title"
          placeholder={t("profile.about.jobPlaceholder")}
          defaultValue={valueOf(state, "job", defaults.job)}
          aria-describedby={describedBy("job", false, e.job)}
        />
      </Field>
      <Field name="bio" label={t("profile.about.bio")} errors={e.bio}>
        <Textarea
          id="bio"
          name="bio"
          rows={4}
          maxLength={product.profile.bioMaxLength}
          placeholder={t("profile.about.bioPlaceholder")}
          defaultValue={valueOf(state, "bio", defaults.bio)}
          aria-describedby={describedBy("bio", false, e.bio)}
        />
      </Field>
      <SubmitRow mode="edit" state={state} />
    </form>
  );
}
