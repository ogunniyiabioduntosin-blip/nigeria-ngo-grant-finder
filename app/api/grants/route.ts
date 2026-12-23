import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const keyword = (searchParams.get("q") || "education").trim().slice(0,120);
  const rows = Math.min(Math.max(Number(searchParams.get("rows") || 25), 1), 50);
  const startRecordNum = Math.max(Number(searchParams.get("start") || 0), 0);
  try {
    const response = await fetch("https://api.grants.gov/v1/api/search2", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows, startRecordNum, keyword, oppStatuses: "forecasted|posted" }),
      next: { revalidate: 900 }
    });
    if (!response.ok) throw new Error("Grants.gov returned HTTP " + response.status);
    const payload = await response.json();
    if (payload?.errorcode !== 0 || !Array.isArray(payload?.data?.oppHits)) throw new Error(payload?.msg || "Unexpected Grants.gov response");
    const results = payload.data.oppHits.map((item: any) => ({
      id: String(item.id || item.number), title: item.title || "Untitled opportunity",
      agency: item.agencyName || item.agencyCode || "US federal agency",
      number: item.number || "", openDate: item.openDate || "", closeDate: item.closeDate || "",
      status: item.oppStatus || "", url: "https://www.grants.gov/search-results-detail/" + encodeURIComponent(String(item.id || ""))
    }));
    return NextResponse.json({ source: "Grants.gov", hitCount: payload.data.hitCount || results.length, results, disclaimer: "Grants.gov is a US federal funding portal. These opportunities are not presumed open to Nigerian NGOs. Check the full notice for foreign-entity eligibility and restrictions." });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to search Grants.gov" }, { status: 502 });
  }
}
