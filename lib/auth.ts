import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

/**
 * Data Access Layer for the current user. Every Server Component, Server Action
 * and Route Handler calls this instead of trusting the proxy or the client.
 * Deduplicated per request with React `cache`.
 */
export const getUser = cache(async (): Promise<User | null> => {
  if (!getPublicEnv()) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

export async function requireUser(next?: string): Promise<User> {
  const user = await getUser();
  if (!user) redirect(next ? `/auth?next=${encodeURIComponent(next)}` : "/auth");
  return user;
}

export function isOnboarded(user: User): boolean {
  return user.app_metadata?.onboarded === true;
}
