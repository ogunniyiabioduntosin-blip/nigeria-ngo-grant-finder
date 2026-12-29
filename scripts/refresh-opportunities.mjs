import fs from "node:fs";

const file = new URL("../data/opportunities.json", import.meta.url);
const items = JSON.parse(fs.readFileSync(file, "utf8"));
const checkedAt = new Date().toISOString();

const sources = {
  "nyff-yldf-2026": "https://nigeriayouthfund.org/yldf/",
  "tydf-discretionary": "https://tydanjumafoundation.org/grantmaking/discretionary-grants/",
  "sgp-nigeria-planning": "https://sgpnigeria.org/sgp-grants/",
  "eu-wasop3-west-africa-2026": "https://www.eeas.europa.eu/delegations/nigeria/call-proposals-support-initiatives-conservation-restoration-and-resilience-marine-and-coastal_en"
};

function plainText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
}

for (const item of items) {
  const url = sources[item.id];
  if (!url) continue;
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "NigeriaNGOGrantFinder/1.0 opportunity monitor" },
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const text = plainText(await response.text());
    item.sourceReachable = true;
    item.lastChecked = checkedAt;

    if (item.id === "nyff-yldf-2026") {
      if (/applications?\s+(are\s+)?closed|call\s+closed|deadline\s+has\s+passed/i.test(text)) {
        item.status = "closed";
      } else if (/APPLY NOW/i.test(text) && /2026/i.test(text)) {
        item.status = "open";
      } else {
        item.status = "watchlist";
      }
    } else if (item.id === "tydf-discretionary") {
      item.status = /click to apply for our discretionary grant/i.test(text) ? "rolling" : "watchlist";
    } else if (item.id === "eu-wasop3-west-africa-2026") {
      item.status = item.deadlineAt && new Date(item.deadlineAt).getTime() < Date.now() ? "closed" : "open";
    } else {
      // SGP Nigeria publishes programme rules but no dated open call on this page.
      item.status = "watchlist";
    }
  } catch (error) {
    item.sourceReachable = false;
    item.lastChecked = checkedAt;
    item.monitorNote = "Official source check failed: " + String(error);
    // Retain the last verified status; a fetch failure is not evidence that a call closed.
  }
}

fs.writeFileSync(file, JSON.stringify(items, null, 2) + "\n");
console.log("Updated " + items.length + " Nigeria-eligible opportunity records at " + checkedAt);
