import { NextResponse } from "next/server";
import seedData from "../../../data/opportunities.json";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

type Opportunity = {
 id:string; title:string; funder:string; countryEligibility:string; status:"open"|"rolling"|"forecast"|"closed"|"watchlist";
 publishedDate:string; openingDate:string; deadline:string|null; deadlineAt?:string; amount:string; currency:string; duration:string;
 themes:string[]; purpose:string; eligibleApplicants:string; earlyStageFit:string; nigeriaFit:"confirmed"|"conditional";
 requirements:string[]; applicationUrl:string; sourceUrl:string; contact:string; evidenceNote:string; lastChecked:string; sourceReachable?:boolean|null;
};

async function loadSeed(): Promise<Opportunity[]> {
 try {
  const response = await fetch("https://raw.githubusercontent.com/ogunniyiabioduntosin-blip/nigeria-ngo-grant-finder/main/data/opportunities.json", { cache: "no-store", signal: AbortSignal.timeout(7000) });
  if (response.ok) {
   const latest = await response.json();
   if (Array.isArray(latest)) return latest as Opportunity[];
  }
 } catch { /* use the build-time registry if GitHub is temporarily unavailable */ }
 return seedData as Opportunity[];
}

const sources = [
 {id:"nyff",url:"https://nigeriayouthfund.org/yldf/",match:"Nigeria Youth Futures Fund"},
 {id:"tydf",url:"https://tydanjumafoundation.org/grantmaking/discretionary-grants/",match:"TY Danjuma Foundation"},
 {id:"sgp",url:"https://sgpnigeria.org/sgp-grants/",match:"GEF Small Grants Programme Nigeria"},
 {id:"eu-wasop3",url:"https://www.eeas.europa.eu/delegations/nigeria/call-proposals-support-initiatives-conservation-restoration-and-resilience-marine-and-coastal_en",match:"EU WASOP3 West Africa"}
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
 const seed=await loadSeed();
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
   if(item.id==="eu-wasop3-west-africa-2026" && item.deadlineAt) status=new Date(item.deadlineAt).getTime()<Date.now()?"closed":"open";
  }
  return {...item,status,lastChecked:checkedAt,sourceReachable:check?.ok??false,evidenceNote:check?.ok?evidenceNote:evidenceNote+" The source could not be reached during this refresh; the previous verified status is retained and should be checked manually."};
 });
 const active=items.filter(x=>x.status==="open"||x.status==="rolling");
 return NextResponse.json({items,summary:{total:items.length,open:items.filter(x=>x.status==="open").length,rolling:items.filter(x=>x.status==="rolling").length,watchlist:items.filter(x=>x.status==="watchlist").length,closed:items.filter(x=>x.status==="closed").length},lastRefreshed:checkedAt,sourceChecks:sources.map((s,i)=>({name:s.match,url:s.url,reachable:checks[i].ok,httpStatus:checks[i].status})),policy:"Only Nigeria-based applicants / locally registered Nigerian organisations are included. Opportunities with minimum operating periods incompatible with a newly registered NGO, non-Nigerian-only eligibility, or unclear direct eligibility are excluded from recommended results.",activeCount:active.length});
}
