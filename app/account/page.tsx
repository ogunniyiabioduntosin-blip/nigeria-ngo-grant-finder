"use client";

import { useEffect, useState, type FormEvent, type CSSProperties } from "react";
import Link from "next/link";
import { supabaseBrowser } from "../../lib/supabase-browser";

type Dashboard = {
  profile: any;
  saved: any[];
  applications: any[];
  documents: any[];
};

export default function AccountPage() {
  const [session, setSession] = useState<any>(null);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [dashboard, setDashboard] = useState<Dashboard>({profile:null,saved:[],applications:[],documents:[]});
  const [orgName, setOrgName] = useState("");
  const [stateName, setStateName] = useState("");
  const [registration, setRegistration] = useState("");
  const [appTitle, setAppTitle] = useState("");
  const [appStatus, setAppStatus] = useState("planning");
  const [oppTitle, setOppTitle] = useState("");
  const [oppFunder, setOppFunder] = useState("");
  const [oppUrl, setOppUrl] = useState("");
  const [file, setFile] = useState<File|null>(null);

  useEffect(() => {
    supabaseBrowser.auth.getSession().then(({data}) => setSession(data.session));
    const {data:{subscription}} = supabaseBrowser.auth.onAuthStateChange((_event,next) => setSession(next));
    return () => subscription.unsubscribe();
  }, []);

  async function invoke(action: string, body: any = {}) {
    const {data,error} = await supabaseBrowser.functions.invoke("grant-finder-user", {body:{action,...body}});
    if(error) throw error;
    if(data?.error) throw new Error(data.error);
    return data;
  }
  async function load() {
    try {
      const data = await invoke("dashboard");
      setDashboard(data);
      setOrgName(data.profile?.name || "");
      setStateName(data.profile?.state || "");
      setRegistration(data.profile?.cac_registration_number || "");
    } catch(e:any) { setMessage(e.message || "Unable to load account data."); }
  }
  useEffect(() => { if(session) load(); }, [session]);

  async function authenticate(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/team-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Team sign-in failed.");
      const { error } = await supabaseBrowser.auth.setSession({
        access_token: result.session.access_token,
        refresh_token: result.session.refresh_token,
      });
      if (error) throw error;
      setPassword("");
      setMessage("You are signed in to the shared team workspace.");
    } catch(e:any) { setMessage(e.message || "Team sign-in failed."); }
    finally { setBusy(false); }
  }
  async function saveProfile(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try { await invoke("profile",{name:orgName,state:stateName,cac_registration_number:registration,country:"Nigeria"}); await load(); setMessage("Organisation profile saved."); }
    catch(e:any) { setMessage(e.message); } finally { setBusy(false); }
  }
  async function createApplication(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try { await invoke("application",{title:appTitle,status:appStatus}); setAppTitle(""); await load(); setMessage("Application tracker entry created."); }
    catch(e:any) { setMessage(e.message); } finally { setBusy(false); }
  }
  async function saveOpportunity(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      await invoke("save_opportunity", {title:oppTitle, funder_name:oppFunder, source_url:oppUrl});
      setOppTitle(""); setOppFunder(""); setOppUrl("");
      await load(); setMessage("Funding opportunity saved to your account.");
    } catch(e:any) { setMessage(e.message || "Unable to save opportunity."); }
    finally { setBusy(false); }
  }

  async function uploadDocument(e: React.FormEvent) {
    e.preventDefault(); if(!file) return;
    setBusy(true);
    try {
      const form = new FormData(); form.append("action","document"); form.append("file",file);
      const {data,error}=await supabaseBrowser.functions.invoke("grant-finder-user",{body:form});
      if(error) throw error; if(data?.error) throw new Error(data.error);
      setFile(null); await load(); setMessage("Document uploaded to your private account storage.");
    } catch(e:any) { setMessage(e.message || "Upload failed."); } finally { setBusy(false); }
  }
  async function removeSaved(id:string) {
    setBusy(true); try { await invoke("saved_opportunity",{id}); await load(); } catch(e:any) { setMessage(e.message); } finally { setBusy(false); }
  }
  async function removeApplication(id:string) {
    setBusy(true); try { await invoke("application_delete",{id}); await load(); } catch(e:any) { setMessage(e.message); } finally { setBusy(false); }
  }
  async function openDocument(id:string) {
    try { const data=await invoke("document_url",{id}); window.open(data.url,"_blank","noopener,noreferrer"); }
    catch(e:any) { setMessage(e.message); }
  }

  return <main style={{minHeight:"100vh",background:"#f4f7fb",padding:"36px 18px",color:"#17243a"}}>
    <div style={{maxWidth:1000,margin:"0 auto"}}>
      <Link href="/" style={{color:"#2456a6",textDecoration:"none"}}>← Back to Grant Finder</Link>
      <header style={{margin:"22px 0 26px"}}><div style={{fontSize:12,fontWeight:800,letterSpacing:2,color:"#3567ae"}}>NGO GRANT FINDER</div><h1 style={{fontSize:32,margin:"8px 0"}}>Your funding workspace</h1><p style={{color:"#65748a"}}>Securely manage your organisation profile, saved opportunities, applications and supporting documents.</p></header>
      {message && <div role="status" style={{padding:13,background:"#eaf1fc",borderRadius:9,marginBottom:18}}>{message}</div>}
      {!session ? <form onSubmit={authenticate} style={panel}>
        <h2>NGO Grant Finder team access</h2>
        <p style={{color:"#65748a",fontSize:14}}>Enter the shared password provided to your team to open the common funding workspace.</p>
        <label style={label}>Team password<input required minLength={12} autoComplete="current-password" type="password" value={password} onChange={e=>setPassword(e.target.value)} style={field} placeholder="Enter the shared team password"/></label>
        <button disabled={busy} style={button}>{busy?"Checking password…":"Open team workspace"}</button>
        <small style={{color:"#69778a",display:"block",marginTop:12}}>If you do not have the team password, contact the workspace administrator.</small>
      </form> : <div className="account-layout">
        <aside className="account-sidebar">
          <Link href="/" className="account-brand"><span className="account-brand-mark">N</span><span>NGO GRANT FINDER<small>TEAM WORKSPACE</small></span></Link>
          <div className="account-nav-label">WORKSPACE MENU</div>
          <nav className="account-nav" aria-label="Account navigation">
            <a className="active" href="#workspace-top"><span>⌂</span> Overview</a>
            <a href="#organisation-profile"><span>▣</span> Organisation profile</a>
            <a href="#save-opportunity"><span>☆</span> Save a grant</a>
            <a href="#saved-opportunities"><span>▤</span> Saved grants</a>
            <a href="#application-tracker"><span>↗</span> Applications tracker</a>
            <a href="#document-storage"><span>▧</span> Documents</a>
          </nav>
          <div className="account-nav-label account-explore-label">EXPLORE</div>
          <nav className="account-nav" aria-label="Grant Finder sections">
            <Link href="/"><span>⌕</span> Funding opportunities</Link>
            <Link href="/research"><span>⌘</span> Research funding</Link>
            <Link href="/jobs"><span>♧</span> NGO jobs</Link>
            <Link href="/remote-work"><span>⌁</span> Remote work</Link>
            <Link href="/writing-studio"><span>✎</span> Proposal studio</Link>
          </nav>
          <div className="account-sidebar-foot"><span className="account-secure-dot"/> Private team workspace<br/><small>Access shared by your team</small></div>
        </aside>
        <div className="account-main">
        <div id="workspace-top" style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",marginBottom:18}}>
          <div><b>NGO Grant Finder Team</b><div style={{fontSize:12,color:"#6c7a8f"}}>Shared team workspace</div></div>
          <button style={button} onClick={()=>supabaseBrowser.auth.signOut()}>Sign out</button>
        </div>
        <section style={{position:"relative",overflow:"hidden",borderRadius:24,padding:"clamp(26px,5vw,48px)",margin:"8px 0 24px",background:"linear-gradient(120deg,#071b38 0%,#123d72 58%,#176a86 100%)",color:"#fff",boxShadow:"0 22px 55px rgba(10,37,73,.18)"}}>
          <div style={{position:"absolute",width:300,height:300,borderRadius:"50%",border:"1px solid rgba(255,255,255,.13)",right:-90,top:-130,boxShadow:"0 0 0 35px rgba(255,255,255,.035),0 0 0 75px rgba(255,255,255,.025)"}}/>
          <div style={{position:"relative",maxWidth:690}}>
            <div style={{display:"inline-flex",alignItems:"center",gap:8,padding:"7px 12px",border:"1px solid rgba(255,255,255,.2)",borderRadius:99,background:"rgba(255,255,255,.08)",fontSize:11,fontWeight:800,letterSpacing:1.3}}> <span style={{width:7,height:7,borderRadius:99,background:"#69e0b2",display:"inline-block"}}/> YOUR NGO FUNDING COMMAND CENTRE</div>
            <h1 style={{fontSize:"clamp(30px,5vw,48px)",lineHeight:1.08,letterSpacing:-1.5,margin:"20px 0 12px",fontWeight:850}}>Good to have you here.<br/><span style={{color:"#8ee4d1"}}>Let’s move your mission forward.</span></h1>
            <p style={{maxWidth:590,color:"#d2e1f2",fontSize:15,lineHeight:1.75,margin:"0 0 23px"}}>Discover credible funding, assess your eligibility, track applications and keep your organisation’s essential documents in one secure workspace.</p>
            <div style={{display:"flex",gap:11,flexWrap:"wrap"}}>
              <Link href="/" style={{display:"inline-flex",alignItems:"center",gap:9,padding:"13px 18px",borderRadius:10,background:"#b8f1df",color:"#092b3b",fontSize:13,fontWeight:850,textDecoration:"none"}}>Explore funding opportunities <span aria-hidden>↗</span></Link>
              <Link href="/research" style={{display:"inline-flex",alignItems:"center",gap:9,padding:"13px 18px",borderRadius:10,border:"1px solid rgba(255,255,255,.3)",color:"#fff",fontSize:13,fontWeight:750,textDecoration:"none"}}>Research funding sources</Link>
            </div>
          </div>
        </section>
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:12,marginBottom:22}}>
          {[{n:dashboard.saved.length,l:"Saved opportunities",c:"#dcecff",i:"☆"},{n:dashboard.applications.length,l:"Applications tracked",c:"#e4f7ee",i:"↗"},{n:dashboard.documents.length,l:"Secure documents",c:"#f1eaff",i:"▤"},{n:dashboard.profile?.name?"Ready":"Setup",l:"Organisation profile",c:"#fff1dd",i:"◎"}].map((s,i)=><div key={s.l} style={{background:"#fff",border:"1px solid #e5ebf3",borderRadius:15,padding:"17px 18px",boxShadow:"0 5px 18px rgba(22,43,75,.035)"}}><div style={{width:34,height:34,borderRadius:10,background:s.c,display:"grid",placeItems:"center",fontSize:20,color:"#1c4777",marginBottom:13}}>{s.i}</div><div style={{fontSize:24,fontWeight:850,color:"#142d4d"}}>{s.n}</div><div style={{fontSize:11,color:"#718097",marginTop:4}}>{s.l}</div></div>)}
        </div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,margin:"26px 0 13px",flexWrap:"wrap"}}><div><div style={{fontSize:10,fontWeight:850,letterSpacing:1.5,color:"#53749c"}}>YOUR WORKSPACE</div><h2 style={{fontSize:21,margin:"5px 0 0",color:"#172d49"}}>What would you like to work on?</h2></div><span style={{fontSize:11,color:"#738198"}}>Select a workspace to get started</span></div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:12,marginBottom:24}}>
          {[{href:"/",title:"Live funding opportunities",desc:"Explore current calls and check Nigeria eligibility.",tag:"DISCOVER",icon:"⌕",color:"#e4efff"},{href:"/",title:"Funder profiles",desc:"Understand donor priorities, fit and application routes.",tag:"ASSESS",icon:"◈",color:"#e4f7ef"},{href:"/research",title:"Research funding finder",desc:"Find research grants, fellowships and academic support.",tag:"RESEARCH",icon:"⌘",color:"#f0eaff"},{href:"/jobs",title:"Southwest NGO jobs",desc:"Find relevant programme, M&E and research roles.",tag:"CAREERS",icon:"↗",color:"#fff1df"},{href:"/remote-work",title:"Remote & flexible work",desc:"Browse remote project, data and evaluation work.",tag:"WORK",icon:"⌁",color:"#e2f6f7"},{href:"/writing-studio",title:"Proposal & application studio",desc:"Prepare stronger concepts, proposals and applications.",tag:"CREATE",icon:"✎",color:"#fce9ee"}].map((x)=><Link key={x.title} href={x.href} style={{display:"block",textDecoration:"none",background:"#fff",border:"1px solid #e5ebf3",borderRadius:16,padding:18,boxShadow:"0 5px 18px rgba(22,43,75,.035)",transition:"transform .2s,box-shadow .2s"}}><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:17}}><span style={{width:39,height:39,borderRadius:12,background:x.color,display:"grid",placeItems:"center",fontSize:22,color:"#214c7c"}}>{x.icon}</span><span style={{fontSize:9,fontWeight:850,letterSpacing:1.2,color:"#8291a6"}}>{x.tag}</span></div><div style={{fontSize:14,fontWeight:850,color:"#1a3454",marginBottom:7}}>{x.title}</div><div style={{fontSize:11,lineHeight:1.65,color:"#718097"}}>{x.desc}</div><div style={{fontSize:11,fontWeight:800,color:"#245da8",marginTop:14}}>Open workspace <span>→</span></div></Link>)}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:16}}>
          <section id="organisation-profile" style={panel}><h2>Organisation profile</h2><form onSubmit={saveProfile}>
            <label style={label}>Organisation name<input required value={orgName} onChange={e=>setOrgName(e.target.value)} style={field}/></label>
            <label style={label}>State<input value={stateName} onChange={e=>setStateName(e.target.value)} style={field} placeholder="e.g. Kwara"/></label>
            <label style={label}>CAC registration number<input value={registration} onChange={e=>setRegistration(e.target.value)} style={field}/></label>
            <button disabled={busy} style={button}>Save profile</button>
          </form></section>
          <section id="application-tracker" style={panel}><h2>Application tracker</h2><form onSubmit={createApplication}>
            <label style={label}>Grant / application title<input required value={appTitle} onChange={e=>setAppTitle(e.target.value)} style={field}/></label>
            <label style={label}>Status<select value={appStatus} onChange={e=>setAppStatus(e.target.value)} style={field}><option value="planning">Planning</option><option value="drafting">Drafting</option><option value="submitted">Submitted</option><option value="under_review">Under review</option><option value="awarded">Awarded</option><option value="rejected">Rejected</option><option value="withdrawn">Withdrawn</option></select></label>
            <button disabled={busy} style={button}>Add application</button>
          </form></section>
          <section id="document-storage" style={panel}><h2>Private document storage</h2><p style={{fontSize:13,color:"#65748a"}}>PDF, DOC, DOCX, TXT, MD and CSV. Maximum 20 MB per file.</p><form onSubmit={uploadDocument}>
            <input required type="file" accept=".pdf,.doc,.docx,.txt,.md,.csv" onChange={e=>setFile(e.target.files?.[0]||null)} style={{...field,padding:9}}/>
            <button disabled={busy||!file} style={button}>Upload securely</button>
          </form></section>
        </div>
        <section id="save-opportunity" style={{...panel,marginTop:16}}><h2>Save a funding opportunity</h2><form onSubmit={saveOpportunity} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:10,alignItems:"end"}}><label style={label}>Opportunity title<input required value={oppTitle} onChange={e=>setOppTitle(e.target.value)} style={field}/></label><label style={label}>Funder<input value={oppFunder} onChange={e=>setOppFunder(e.target.value)} style={field}/></label><label style={label}>Official HTTPS source URL<input required type="url" value={oppUrl} onChange={e=>setOppUrl(e.target.value)} style={field}/></label><button disabled={busy} style={button}>Save opportunity</button></form></section>
        <section id="saved-opportunities" style={{...panel,marginTop:16}}><h2>Saved opportunities ({dashboard.saved.length})</h2>{dashboard.saved.length?dashboard.saved.map(x=><div key={x.id} style={item}><div><b>{x.opportunity?.title||"Funding opportunity"}</b><div style={{fontSize:12,color:"#68778b"}}>{x.opportunity?.funder_name||""} · {x.opportunity?.status||""}</div>{x.opportunity?.source_url&&<a href={x.opportunity.source_url} target="_blank" rel="noreferrer">Official source</a>}</div><button style={textButton} onClick={()=>removeSaved(x.id)}>Remove</button></div>):<p style={muted}>No saved opportunities yet. The save action can be used from an opportunity once linked to your account.</p>}</section>
        <section id="application-tracker" style={{...panel,marginTop:16}}><h2>Applications ({dashboard.applications.length})</h2>{dashboard.applications.length?dashboard.applications.map(x=><div key={x.id} style={item}><div><b>{x.title}</b><div style={muted}>{x.status.replaceAll("_"," ")} · {x.deadline_at?new Date(x.deadline_at).toLocaleDateString():"No deadline set"}</div></div><button style={textButton} onClick={()=>removeApplication(x.id)}>Delete</button></div>):<p style={muted}>No applications added yet.</p>}</section>
        <section id="document-list" style={{...panel,marginTop:16}}><h2>Documents ({dashboard.documents.length})</h2>{dashboard.documents.length?dashboard.documents.map(x=><div key={x.id} style={item}><div><b>{x.file_name}</b><div style={muted}>{Math.ceil((x.file_size_bytes||0)/1024)} KB</div></div><button style={textButton} onClick={()=>openDocument(x.id)}>Open securely</button></div>):<p style={muted}>No documents uploaded yet.</p>}</section>
        </div>
      </div>}
      <style jsx>{`
        .account-layout{display:flex;align-items:flex-start;gap:24px}
        .account-sidebar{width:238px;flex:0 0 238px;position:sticky;top:18px;align-self:flex-start;min-height:calc(100vh - 72px);padding:20px 14px;background:#0b2343;border-radius:20px;color:#eaf2ff;box-shadow:0 16px 40px rgba(7,27,56,.16);box-sizing:border-box}
        .account-brand{display:flex;align-items:center;gap:11px;padding:5px 7px 22px;color:#fff;text-decoration:none;font-size:11px;font-weight:900;letter-spacing:1px}
        .account-brand small{display:block;margin-top:5px;color:#9db4d1;font-size:9px;letter-spacing:1.5px}
        .account-brand-mark{width:38px;height:38px;display:grid;place-items:center;border-radius:12px;background:linear-gradient(145deg,#b8f1df,#65c9c5);color:#092b3b;font-size:21px;font-weight:900}
        .account-nav-label{padding:14px 10px 8px;color:#829bb9;font-size:9px;font-weight:900;letter-spacing:1.5px}
        .account-nav{display:grid;gap:4px}
        .account-nav a{display:flex;align-items:center;gap:11px;padding:10px 11px;border-radius:10px;color:#c8d7e9;text-decoration:none;font-size:12px;font-weight:650;transition:background .15s,color .15s}
        .account-nav a span{width:19px;text-align:center;color:#8ddbc9;font-size:17px}
        .account-nav a:hover,.account-nav a.active{background:rgba(141,219,201,.13);color:#fff}
        .account-nav a.active{box-shadow:inset 3px 0 #8ddbc9}
        .account-sidebar-foot{margin:24px 7px 4px;padding:13px 10px;border-top:1px solid rgba(255,255,255,.12);font-size:10px;line-height:1.8;color:#d5e3f4}
        .account-sidebar-foot small{color:#8fa7c4}
        .account-secure-dot{display:inline-block;width:7px;height:7px;margin-right:7px;border-radius:50%;background:#74e0b4}
        .account-main{min-width:0;flex:1}
        @media(max-width:850px){.account-layout{display:block}.account-sidebar{position:relative;top:auto;width:100%;min-height:0;margin-bottom:20px;padding:14px}.account-brand{padding-bottom:8px}.account-nav-label{padding-top:10px}.account-nav{display:flex;overflow-x:auto;padding-bottom:5px}.account-nav a{white-space:nowrap;flex:0 0 auto}.account-explore-label,.account-sidebar-foot{display:none}.account-main{width:100%}}
        @media(max-width:520px){.account-nav a{font-size:11px;padding:9px}.account-nav a span{font-size:15px}}
      `}</style>
      <p style={{fontSize:12,color:"#78869a",marginTop:24}}>Personal account data is stored in the isolated grant_finder schema. Private files are delivered through short-lived signed links.</p>
    </div>
  </main>;
}

const panel:CSSProperties={background:"#fff",border:"1px solid #e2e8f0",borderRadius:14,padding:22,boxShadow:"0 4px 16px rgba(25,45,75,.04)"};
const label:React.CSSProperties={display:"block",fontSize:13,fontWeight:650,margin:"14px 0"};
const field:React.CSSProperties={display:"block",width:"100%",boxSizing:"border-box",padding:"11px 12px",border:"1px solid #cfd8e5",borderRadius:8,marginTop:6,background:"#fff",color:"#17243a"};
const button:React.CSSProperties={background:"#194b91",color:"#fff",border:0,borderRadius:8,padding:"11px 16px",fontWeight:700,cursor:"pointer",marginTop:10};
const textButton:React.CSSProperties={background:"none",border:0,color:"#245da8",fontWeight:700,cursor:"pointer"};
const muted:React.CSSProperties={fontSize:13,color:"#738198"};
const item:React.CSSProperties={display:"flex",justifyContent:"space-between",alignItems:"center",gap:14,padding:"12px 0",borderTop:"1px solid #edf1f6"};
