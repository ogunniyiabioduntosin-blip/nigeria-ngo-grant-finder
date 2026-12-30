import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return Response.json(
      { connected: false, error: "Supabase server configuration is incomplete." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    // This privileged client is created per request and is never sent to the browser.
    const supabase = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const [tableCheck, bucketCheck] = await Promise.all([
      supabase
        .schema("grant_finder")
        .from("funding_opportunities")
        .select("id", { head: true, count: "exact" }),
      supabase.storage.getBucket("grant-finder-private"),
    ]);

    if (tableCheck.error) throw tableCheck.error;
    if (bucketCheck.error) throw bucketCheck.error;

    return Response.json(
      {
        connected: true,
        database: "ready",
        privateStorage: bucketCheck.data?.public === false,
        schema: "grant_finder",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return Response.json(
      {
        connected: false,
        error: "Supabase could not verify the Grant Finder schema or private document storage. Check the server key and project configuration.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
