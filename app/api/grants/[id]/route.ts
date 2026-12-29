import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
function cleanText(value: unknown): string {
  return String(value ?? "").replace(/<br\s*\/?\s*>/gi, "\n").replace(/<\/(p|div|li|h[1-6])\s*>/gi, "\n").replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").replace(/\s+\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim();
}
export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: "Invalid opportunity ID" }, { status: 400 });
  try {
    const response = await fetch("https://api.grants.gov/v1/api/fetchOpportunity", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ opportunityId: Number(id) }), cache: "no-store"
    });
    if (!response.ok) throw new Error("Grants.gov returned HTTP " + response.status);
    const payload = await response.json();
    if (payload?.errorcode !== 0 || !payload?.data) throw new Error(payload?.msg || "Opportunity details are unavailable");
    const d = payload.data;
    const s = d.synopsis || {};
    const docs = Array.isArray(d.synopsisDocumentURLs) ? d.synopsisDocumentURLs.map((x: any) => ({ title: x.fileName || x.documentName || x.description || "Opportunity document", url: x.url || x.documentURL || x.href || "" })).filter((x: any) => x.url) : [];
    const attachments = Array.isArray(d.synopsisAttachmentFolders) ? d.synopsisAttachmentFolders.flatMap((folder: any) => (folder.synopsisAttachments || []).map((a: any) => ({ title: a.fileName || a.fileDescription || "Attachment", description: a.fileDescription || "", folder: folder.folderName || folder.folderType || "" }))) : [];
    const details = {
      id: String(d.id || id), title: d.opportunityTitle || "Untitled opportunity",
      number: d.opportunityNumber || "", agency: s.agencyName || d.topAgencyDetails?.agencyName || d.owningAgencyCode || "Not stated",
      agencyCode: d.owningAgencyCode || s.agencyCode || "", status: d.docType || d.listed || "Not stated",
      postedDate: s.postingDate || s.postingDateStr || "", deadline: s.responseDate || s.responseDateDesc || d.originalDueDateDesc || "",
      awardFloor: s.awardFloorFormatted || s.awardFloor || "", awardCeiling: s.awardCeilingFormatted || s.awardCeiling || "",
      expectedAwards: s.numberOfAwards || "", costSharing: typeof s.costSharing === "boolean" ? s.costSharing : null,
      summary: cleanText(s.synopsisDesc || s.description || ""),
      eligibility: cleanText(s.applicantEligibilityDesc || s.eligibilityDescription || ""),
      applicantTypes: (s.applicantTypes || []).map((x: any) => x.description).filter(Boolean),
      instruments: (s.fundingInstruments || []).map((x: any) => x.description).filter(Boolean),
      categories: (s.fundingActivityCategories || []).map((x: any) => x.description).filter(Boolean),
      assistanceListings: (d.alns || []).map((x: any) => ({ number: x.alnNumber || "", title: x.programTitle || "" })),
      contactName: s.agencyContactName || s.agencyContactDesc || "",
      contactEmail: s.agencyContactEmail || "", contactPhone: s.agencyContactPhone || s.agencyPhone || "",
      documents: docs, attachments,
      officialUrl: "https://www.grants.gov/search-results-detail/" + encodeURIComponent(String(d.id || id)),
      nigeriaNote: "This record comes from the United States federal Grants.gov database. It is not evidence that Nigerian or other African organisations are eligible. Check the applicant eligibility text and full notice for foreign-entity restrictions before proceeding."
    };
    return NextResponse.json(details);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load opportunity details" }, { status: 502 });
  }
}
