import en from "@/messages/en.json";

/**
 * Tiny typed message lookup. Every user-facing string lives in /messages/*.json.
 * Adding Hindi later means adding messages/hi.json with the same shape and
 * choosing the dictionary per request; call sites don't change.
 */
export type Messages = typeof en;

type Paths<T, Prefix extends string = ""> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : Paths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

export type MessageKey = Paths<Messages>;
export type MessageVars = Record<string, string | number>;

const dictionaries = { en } as const;
export type Locale = keyof typeof dictionaries;
export const defaultLocale: Locale = "en";

function lookup(dict: Messages, key: string): string {
  let node: unknown = dict;
  for (const part of key.split(".")) {
    if (node && typeof node === "object" && part in node) {
      node = (node as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof node === "string" ? node : key;
}

function interpolate(template: string, vars?: MessageVars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

export function t(key: MessageKey, vars?: MessageVars, locale: Locale = defaultLocale): string {
  return interpolate(lookup(dictionaries[locale], key), vars);
}
