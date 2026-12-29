import { NextResponse } from "next/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

type Opportunity = {
 id:string; title:string; funder:string; countryEligibility:string; status:"open"|"rolling"|"forecast"|"closed"|"watchlist";
 publishedDate:string; openingDate:string; deadline:string|null; amount:string; currency:string; duration:string;
 themes:string[]; purpose:string; eligibleApplicants:string; earlyStageFit:string; nigeriaFit:"confirmed"|"conditional";
 requirements:string[]; applicationUrl:string; sourceUrl:string; contact:string; evidenceNote:string; lastChecked:string;
};

const seed: Opportunity[] = [
 {id:"nyff-yldf-2026",title:"Youth Leadership Development Fund — 2026",funder:"Nigeria Youth Futures Fund (NYFF)",countryEligibility:"Nigeria only",status:"open",publishedDate:"2026",openingDate:"2026 cycle — official programme page currently displays application links",deadline:null,amount:"Not published on the official programme page",currency:"NGN",duration:"Not stated",themes:["Youth leadership","Youth inclusion","Women-led organisations","Civic participation","Technology, media, arts and creativity"],purpose:"Supports youth ecosystem building and youth-focused organisations through small, development and catalyst grant categories. The programme page encourages women-led organisations, feminism projects and disability inclusion.",eligibleApplicants:"Qualified individuals and organisations in Nigeria. Catalyst category is for organisations serving as regional hubs. Small grants target grassroots, community-based, youth-focused organisations with limited financial, human and ICT resources.",earlyStageFit:"Potentially suitable for an early-stage Nigerian NGO if its work is genuinely youth-focused and it meets the selected category requirements. The official programme page does not state a minimum number of years in operation. Confirm the live portal's current cycle and detailed eligibility before preparing an application.",nigeriaFit:"confirmed",requirements:["Nigeria-based organisation or eligible individual under the relevant category","Clear youth-focused purpose and programme alignment","Select the correct Individual/Development or Catalyst application category","Check the live application portal for required documents, award range and submission deadline"],applicationUrl:"https://leapafrica.smapply.io/prog/nyff_development_and_individual_grant_application-_2026/",sourceUrl:"https://nigeriayouthfund.org/yldf/",contact:"Nigeria Youth Futures Fund / LEAP Africa — use the official programme contact page",evidenceNote:"The official NYFF programme page describes 2026 applications for organisations and individuals, including small grants for grassroots youth-focused organisations. Its page does not publish a deadline or grant amount in accessible text; those fields are deliberately marked unpublished rather than estimated.",lastChecked:""},
 {id:"tydf-discretionary",title:"Discretionary Grants — rapid health and education interventions",funder:"TY Danjuma Foundation",countryEligibility:"Nigeria only",status:"rolling",publishedDate:"Ongoing programme route",openingDate:"Year-round / between annual grant cycles",deadline:null,amount:"Project cost must be less than ₦1 million to ₦5 million (confirm the specific limit with the Foundation)",currency:"NGN",duration:"Rapid or short-term; specific duration not stated",themes:["Education","Health","Humanitarian response","Vulnerable communities"],purpose:"Rapid response to humanitarian emergencies and other interventions in the Foundation's health and education focus areas. Proposals must identify a problem, solution, target beneficiaries and measurable community impact.",eligibleApplicants:"Not-for-profit organisations registered and working in Nigeria with verifiable experience in health or education.",earlyStageFit:"Conditional, not a pure start-up seed grant. The published route has no stated minimum registration age, but verifiable experience in health or education is mandatory. PEACE Initiative should apply only if it can demonstrate relevant delivery experience and meet the Foundation's internal review requirements.",nigeriaFit:"confirmed",requirements:["Registered Nigerian not-for-profit organisation","Verifiable experience in health or education","Rapid or short-term project with measurable outcomes","Project cost within the Foundation's stated range","Compliance with internal review processes"],applicationUrl:"https://forms.gle/rKsb6Sjdag6cHiQy8",sourceUrl:"https://tydanjumafoundation.org/grantmaking/discretionary-grants/",contact:"contact@tydanjumafoundation.org | +234 906 544 7852",evidenceNote:"The Foundation's official page states that discretionary grants respond to needs between board meetings and before or after the annual call; it lists eligible applicants, project themes and cost range. Application form destination should be opened from the official page to ensure the current form link.",lastChecked:""},
 {id:"sgp-nigeria-planning",title:"GEF Small Grants Programme — Planning Grants (Nigeria)",funder:"UNDP / Global Environment Facility Small Grants Programme — Nigeria",countryEligibility:"Nigeria only; project must align with Nigeria Country Programme Strategy and eligible landscape / seascape",status:"watchlist",publishedDate:"Programme route; no current dated call verified",openingDate:"Not stated",deadline:null,amount:"US$2,000–US$5,000",currency:"USD",duration:"Not stated",themes:["Community development","Women and youth","Climate change","Biodiversity","Land degradation","International waters","Chemicals and waste"],purpose:"Planning support for organisations needing help to strengthen capacity and experience in project design and management, including stakeholder workshops, baseline assessments and proposal development. Regular grants are up to US$50,000, averaging US$25,000, but require demonstrated organisational capacity.",eligibleApplicants:"Locally registered NGOs, CBOs and civil-society organisations in Nigeria. Less experienced community organisations are encouraged to participate with a local or national NGO mentor.",earlyStageFit:"Potentially relevant as a planning-stage route for a newer Nigerian organisation, but only for environmental / climate / biodiversity projects that align with the Nigeria country strategy. It is not a general education, health or girls' empowerment grant.",nigeriaFit:"confirmed",requirements:["Locally registered Nigerian NGO, CBO or CSO","Project aligns with GEF SGP focal areas and Nigeria Country Programme Strategy","Community involvement and credible implementation capacity","Confirm with the Nigeria SGP team whether the planning-grant window is currently accepting submissions"],applicationUrl:"https://sgpnigeria.org/grant-application-process/",sourceUrl:"https://sgpnigeria.org/sgp-grants/",contact:"Use the official SGP Nigeria contact page",evidenceNote:"Official SGP Nigeria page publishes planning-grant amounts and explicitly encourages less experienced community organisations with mentoring support. No current deadline or open call was found, so this is shown as a watchlist item, not an open application.",lastChecked:""}
];

const sources = [
 {id:"nyff",url:"https://nigeriayouthfund.org/yldf/",match:"Nigeria Youth Futures Fund"},
 {id:"tydf",url:"https://tydanjumafoundation.org/grantmaking/discretionary-grants/",match:"TY Danjuma Foundation"},
 {id:"sgp",url:"https://sgpnigeria.org/sgp-grants/",match:"GEF Small Grants Programme Nigeria"}
];
async function checkSource(url:string) {
 try {
  const r=await fetch(url,{headers:{"User-Agent":"NigeriaNGOGrantFinder/1.0 (+official public opportunity monitoring)"},signal:AbortSignal.timeout(9000),cache:"no-store"});
  if(!r.ok) return {ok:false,status:r.status,text:""};
  const html=await r.text();
  const text=html.replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/\s+/g," ");
  return {ok:true,status:r.status,text};
 } catch { return {ok:false,status:0,text:""}; }
}
export async function GET() {
 const checks=await Promise.all(sources.map(s=>checkSource(s.url)));
 const checkedAt=new Date().toISOString();
 const items=seed.map((item)=>{
  const idx=sources.findIndex(s=>item.id.startsWith(s.id));
  const check=checks[idx];
  let status=item.status;
  let evidenceNote=item.evidenceNote;
  if(check?.ok){
   if(item.id==="nyff-yldf-2026"){
    const closed=/applications?\s+(are\s+)?closed|call\s+closed|deadline\s+has\s+passed/i.test(check.text);
    const hasApply=/APPLY NOW|APPLY NOW/i.test(check.text);
    if(closed) status="closed";
    else if(hasApply) status="open";
    else status="watchlist";
   }
   if(item.id==="tydf-discretionary" && /click to apply for our discretionary grant/i.test(check.text)) status="rolling";
   if(item.id==="sgp-nigeria-planning") status="watchlist";
  }
  return {...item,status,lastChecked:checkedAt,evidenceNote:check?.ok?evidenceNote:evidenceNote+" The source could not be reached during this refresh; the previous verified status is retained and should be checked manually."};
 });
 const active=items.filter(x=>x.status==="open"||x.status==="rolling");
 return NextResponse.json({items,summary:{total:items.length,open:items.filter(x=>x.status==="open").length,rolling:items.filter(x=>x.status==="rolling").length,watchlist:items.filter(x=>x.status==="watchlist").length,closed:items.filter(x=>x.status==="closed").length},lastRefreshed:checkedAt,sourceChecks:sources.map((s,i)=>({name:s.match,url:s.url,reachable:checks[i].ok,httpStatus:checks[i].status})),policy:"Only Nigeria-based applicants / locally registered Nigerian organisations are included. Opportunities with minimum operating periods incompatible with a newly registered NGO, non-Nigerian-only eligibility, or unclear direct eligibility are excluded from recommended results.",activeCount:active.length});
}
