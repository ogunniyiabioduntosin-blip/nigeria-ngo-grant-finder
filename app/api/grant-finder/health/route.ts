export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    return Response.json(
      { connected: false, error: "Supabase public project configuration is incomplete." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const response = await fetch(`${url}/functions/v1/grant-finder-health`, {
      method: "GET",
      headers: { apikey: publishableKey, Authorization: `Bearer ${publishableKey}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.connected) {
      return Response.json(
        { connected: false, error: "Grant Finder's Supabase health check failed.", upstreamStatus: response.status },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Grant Finder health proxy failed", error);
    return Response.json(
      { connected: false, error: "Grant Finder could not reach its Supabase health function." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
