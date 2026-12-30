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
  const [mode, setMode] = useState<"signin"|"signup">("signin");
  const [email, setEmail] = useState("");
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
      const result = mode==="signin"
        ? await supabaseBrowser.auth.signInWithPassword({email,password})
        : await supabaseBrowser.auth.signUp({email,password});
      if(result.error) throw result.error;
      if(mode==="signup" && !result.data.session) setMessage("Account created. Check your email to confirm the address, then sign in.");
      else setMessage("Signed in successfully.");
    } catch(e:any) { setMessage(e.message || "Authentication failed."); }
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
        <h2>{mode==="signin"?"Sign in":"Create your account"}</h2>
        <label style={label}>Email<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} style={field}/></label>
        <label style={label}>Password<input required minLength={8} type="password" value={password} onChange={e=>setPassword(e.target.value)} style={field}/></label>
        <button disabled={busy} style={button}>{busy?"Please wait…":mode==="signin"?"Sign in":"Create account"}</button>
        <p>{mode==="signin"?"New to Grant Finder?":"Already registered?"} <button type="button" onClick={()=>setMode(mode==="signin"?"signup":"signin")} style={textButton}>{mode==="signin"?"Create an account":"Sign in instead"}</button></p>
        <small style={{color:"#69778a"}}>Use a valid email address. If email confirmation is enabled, confirm your address before signing in.</small>
      </form> : <>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",marginBottom:18}}>
          <div><b>{session.user.email}</b><div style={{fontSize:12,color:"#6c7a8f"}}>Signed-in account</div></div>
          <button style={button} onClick={()=>supabaseBrowser.auth.signOut()}>Sign out</button>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:16}}>
          <section style={panel}><h2>Organisation profile</h2><form onSubmit={saveProfile}>
            <label style={label}>Organisation name<input required value={orgName} onChange={e=>setOrgName(e.target.value)} style={field}/></label>
            <label style={label}>State<input value={stateName} onChange={e=>setStateName(e.target.value)} style={field} placeholder="e.g. Kwara"/></label>
            <label style={label}>CAC registration number<input value={registration} onChange={e=>setRegistration(e.target.value)} style={field}/></label>
            <button disabled={busy} style={button}>Save profile</button>
          </form></section>
          <section style={panel}><h2>Application tracker</h2><form onSubmit={createApplication}>
            <label style={label}>Grant / application title<input required value={appTitle} onChange={e=>setAppTitle(e.target.value)} style={field}/></label>
            <label style={label}>Status<select value={appStatus} onChange={e=>setAppStatus(e.target.value)} style={field}><option value="planning">Planning</option><option value="drafting">Drafting</option><option value="submitted">Submitted</option><option value="under_review">Under review</option><option value="awarded">Awarded</option><option value="rejected">Rejected</option><option value="withdrawn">Withdrawn</option></select></label>
            <button disabled={busy} style={button}>Add application</button>
          </form></section>
          <section style={panel}><h2>Private document storage</h2><p style={{fontSize:13,color:"#65748a"}}>PDF, DOC, DOCX, TXT, MD and CSV. Maximum 20 MB per file.</p><form onSubmit={uploadDocument}>
            <input required type="file" accept=".pdf,.doc,.docx,.txt,.md,.csv" onChange={e=>setFile(e.target.files?.[0]||null)} style={{...field,padding:9}}/>
            <button disabled={busy||!file} style={button}>Upload securely</button>
          </form></section>
        </div>
        <section style={{...panel,marginTop:16}}><h2>Save a funding opportunity</h2><form onSubmit={saveOpportunity} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:10,alignItems:"end"}}><label style={label}>Opportunity title<input required value={oppTitle} onChange={e=>setOppTitle(e.target.value)} style={field}/></label><label style={label}>Funder<input value={oppFunder} onChange={e=>setOppFunder(e.target.value)} style={field}/></label><label style={label}>Official HTTPS source URL<input required type="url" value={oppUrl} onChange={e=>setOppUrl(e.target.value)} style={field}/></label><button disabled={busy} style={button}>Save opportunity</button></form></section>
        <section style={{...panel,marginTop:16}}><h2>Saved opportunities ({dashboard.saved.length})</h2>{dashboard.saved.length?dashboard.saved.map(x=><div key={x.id} style={item}><div><b>{x.opportunity?.title||"Funding opportunity"}</b><div style={{fontSize:12,color:"#68778b"}}>{x.opportunity?.funder_name||""} · {x.opportunity?.status||""}</div>{x.opportunity?.source_url&&<a href={x.opportunity.source_url} target="_blank" rel="noreferrer">Official source</a>}</div><button style={textButton} onClick={()=>removeSaved(x.id)}>Remove</button></div>):<p style={muted}>No saved opportunities yet. The save action can be used from an opportunity once linked to your account.</p>}</section>
        <section style={{...panel,marginTop:16}}><h2>Applications ({dashboard.applications.length})</h2>{dashboard.applications.length?dashboard.applications.map(x=><div key={x.id} style={item}><div><b>{x.title}</b><div style={muted}>{x.status.replaceAll("_"," ")} · {x.deadline_at?new Date(x.deadline_at).toLocaleDateString():"No deadline set"}</div></div><button style={textButton} onClick={()=>removeApplication(x.id)}>Delete</button></div>):<p style={muted}>No applications added yet.</p>}</section>
        <section style={{...panel,marginTop:16}}><h2>Documents ({dashboard.documents.length})</h2>{dashboard.documents.length?dashboard.documents.map(x=><div key={x.id} style={item}><div><b>{x.file_name}</b><div style={muted}>{Math.ceil((x.file_size_bytes||0)/1024)} KB</div></div><button style={textButton} onClick={()=>openDocument(x.id)}>Open securely</button></div>):<p style={muted}>No documents uploaded yet.</p>}</section>
      </>}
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
