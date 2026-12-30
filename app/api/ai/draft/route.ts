import { createHash } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type RequestBody = {
  mode?: "draft" | "answers";
  documentType?: string;
  target?: string;
  location?: string;
  instructions?: string;
  sourceText?: string;
  questions?: string;
};

const MAX_INPUT = 80000;
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const requestWindows = new Map<string, { start: number; count: number }>();
function digest(value: string) { return createHash("sha256").update(value).digest(); }

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  const configuredAccessCode = process.env.AI_ACCESS_CODE;
  if (!configuredAccessCode) {
    return Response.json({ error: "AI access is not protected yet. Add a private AI_ACCESS_CODE in Vercel Environment Variables before enabling this endpoint." }, { status: 503 });
  }
  const submittedAccessCode = request.headers.get("x-ai-access-code") || "";
  if (!submittedAccessCode || !digest(submittedAccessCode).equals(digest(configuredAccessCode))) {
    return Response.json({ error: "The AI access code is incorrect. Enter the private code configured by the app owner." }, { status: 401 });
  }
  const forwarded = request.headers.get("x-forwarded-for") || "unknown";
  const clientKey = forwarded.split(",")[0].trim().slice(0, 80);
  const now = Date.now();
  const window = requestWindows.get(clientKey);
  if (!window || now - window.start >= 60 * 60 * 1000) {
    requestWindows.set(clientKey, { start: now, count: 1 });
  } else if (window.count >= 10) {
    return Response.json({ error: "The hourly AI request limit has been reached for this connection. Please wait before trying again." }, { status: 429 });
  } else {
    window.count += 1;
  }
  if (!apiKey) {
    return Response.json(
      { error: "AI writing is not configured yet. Add GEMINI_API_KEY in the Vercel project environment variables, then redeploy." },
      { status: 503 }
    );
  }

  let body: RequestBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }

  const mode = body.mode === "answers" ? "answers" : "draft";
  const sourceText = String(body.sourceText || "");
  const instructions = String(body.instructions || "");
  const questions = String(body.questions || "");
  if (!sourceText.trim()) {
    return Response.json({ error: "There is no draft or source-document text to work from. Prepare a draft and select readable source documents first." }, { status: 400 });
  }
  if (sourceText.length + instructions.length + questions.length > MAX_INPUT) {
    return Response.json({ error: "The selected text is too long for one request. Reduce the number of source documents or shorten the pasted instructions." }, { status: 413 });
  }
  if (mode === "answers" && !questions.trim()) {
    return Response.json({ error: "Paste the application form questions before generating answers." }, { status: 400 });
  }

  const system = [
    "You are a careful professional application-writing assistant.",
    "Use only factual claims explicitly supported by the supplied source material or clearly identified by the user.",
    "Never invent qualifications, employment, achievements, beneficiaries, partnerships, budgets, dates, statistics, registrations, references or outcomes.",
    "If evidence is missing, insert a clear [USER TO CONFIRM: ...] placeholder rather than guessing.",
    "Keep names, dates, amounts and qualifications exactly as provided. Flag contradictions instead of silently resolving them.",
    "Follow the opportunity instructions and any word limits. Use clear, natural professional English, not inflated or generic AI language.",
    "Do not reproduce private source documents wholesale. Use only the relevant evidence.",
    "Do not claim that eligibility, facts, links or deadlines have been independently verified.",
    "Recommendation letters must remain drafts for the real referee to verify, edit and issue."
  ].join(" ");

  const task = mode === "answers"
    ? `Prepare concise, form-ready answers to each application question below. Number each answer to match the question. Respect stated word limits. Where the evidence does not support an answer, write [USER TO CONFIRM] and explain what evidence is needed. Do not submit anything.

DOCUMENT TYPE: ${body.documentType || "Application"}
OPPORTUNITY / ORGANISATION: ${body.target || "Not supplied"}
APPLICANT LOCATION: ${body.location || "Not supplied"}
ADDITIONAL INSTRUCTIONS: ${instructions || "None"}
APPLICATION QUESTIONS:
${questions}

SOURCE MATERIAL AND CURRENT DRAFT:
${sourceText}`
    : `Develop the supplied structured draft into a complete, polished, opportunity-specific first draft. Preserve the useful section structure, remove drafting instructions and raw source excerpts from the final prose, and replace unsupported claims with [USER TO CONFIRM] placeholders. Where a budget, baseline, target, statistic or deadline is missing, do not fabricate it; identify the missing information. Include a short final "Items to verify before submission" checklist.

DOCUMENT TYPE: ${body.documentType || "Application"}
OPPORTUNITY / ORGANISATION: ${body.target || "Not supplied"}
APPLICANT LOCATION: ${body.location || "Not supplied"}
OPPORTUNITY INSTRUCTIONS / CRITERIA: ${instructions || "None"}
CURRENT STRUCTURED DRAFT AND SELECTED SOURCE EXTRACTS:
${sourceText}`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: task }] }],
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 8192
        }
      }),
      signal: AbortSignal.timeout(55000)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const providerMessage = data?.error?.message || "The AI provider did not complete the request.";
      if (response.status === 429) {
        return Response.json({ error: "The free AI quota or rate limit has been reached. Wait for the quota to reset and try again. " + providerMessage }, { status: 429 });
      }
      if (response.status === 403) {
        return Response.json({ error: "Google has denied this API key or project access. Check the Gemini API project eligibility and key restrictions in Google AI Studio. " + providerMessage }, { status: 502 });
      }
      return Response.json({ error: "AI provider error (" + response.status + "): " + providerMessage }, { status: 502 });
    }

    const text = (data?.candidates?.[0]?.content?.parts || [])
      .map((part: { text?: string }) => part.text || "")
      .join("\n")
      .trim();

    if (!text) {
      return Response.json({ error: "The AI provider returned an empty response. Try again with fewer source documents." }, { status: 502 });
    }
    return Response.json({ text, model: MODEL });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return Response.json({
      error: timedOut
        ? "The AI request took too long. Try again with fewer source documents or shorter instructions."
        : "The AI service could not be reached. Check the server configuration and try again."
    }, { status: 504 });
  }
}
