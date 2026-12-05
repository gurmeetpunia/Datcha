import { createClient } from "@/lib/supabase/server";
import { todayInProductZone } from "@/lib/dates";
import { t } from "@/lib/i18n";

/**
 * "Download my data": everything you created, as a JSON file (export_my_data() in Postgres).
 * The proxy already sends signed-out visitors to /auth; this re-checks the session anyway.
 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response(null, { status: 401 });

  const { data, error } = await supabase.rpc("export_my_data");
  if (error || !data) return new Response(t("errors.exportFailed"), { status: 500 });

  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="datcha-data-${todayInProductZone()}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
