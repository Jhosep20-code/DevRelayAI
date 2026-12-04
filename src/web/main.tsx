import {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Avatar, CoverageNote, Diff, EvidenceDiff, Icon, Report, State, type IconName} from './components';
import {BranchList, destination, Overview, Radar, type View} from './overview';
import {request, labels, shaOf, type Branch, type CommitDetail, type Data, type Relay} from './model';
import './style.css';

const pages:Record<View,{label:string;icon:IconName}> = {
  inicio:{label:'Vista general',icon:'grid'}, ramas:{label:'Ramas',icon:'branch'}, handoff:{label:'AI Handoff',icon:'spark'},
  radar:{label:'Collision Radar',icon:'radar'}, historial:{label:'Historial',icon:'history'}, commit:{label:'Commit',icon:'commit'}
};
const intro:Record<View,string>={inicio:'Qué cambió en cada rama, quién la tiene a su cargo y qué falta por transferir.',ramas:'Commits, archivos y diffs de cada rama frente a main, consultables aquí mismo.',
  handoff:'Prepara y revisa el contexto antes de transferir una rama.',radar:'Archivos modificados por más de una rama activa, con ambos cambios lado a lado.',
  historial:'Transferencias y revisiones de tu sesión de demo.',commit:'Mensaje, autor y diffs del commit sin salir de DevRelay. Los diffs extensos pueden aparecer recortados.'};
const short=(sha:string)=>sha.slice(0,7);
const body=(message:string)=>message.slice(message.indexOf('\n')+1 || message.length).trim();
function Copy({text,label}:{text:string;label:string}) {
  const [done,set]=useState(false);
  return <button type="button" className="ghost" aria-label={label} onClick={()=>navigator.clipboard?.writeText(text).then(()=>{set(true);setTimeout(()=>set(false),1500);},()=>{})}>{done?'Copiado':'Copiar SHA'}</button>;
}
function CommitView({data,branch,sha}:{data:Data;branch?:Branch;sha:string}) {
  const [detail,setDetail]=useState<CommitDetail|null>(null),[error,setError]=useState('');
  useEffect(()=>{
    let live=true; setDetail(null); setError('');
    request('demo/commits/'+encodeURIComponent(sha)).then(d=>{if(live)setDetail(d);},e=>{if(live)setError(e.message);});
    return ()=>{live=false;};
  },[sha]);
  const owner=data.branches.find(b=>b.commits.some(c=>shaOf(c.url)===sha))??branch;
  const list=owner?.commits??[], index=list.findIndex(c=>shaOf(c.url)===sha);
  const around=[list[index-1],list[index+1]];
  return <section className="panel pad commit-view">
    <a className="back" href={destination('ramas',owner?.branch)}><Icon name="branch"/>Volver a <code>{owner?.branch}</code></a>
    {error?<p role="alert" className="notice warn">{error}</p>:!detail?<p role="status">Cargando el commit…</p>:<>
      <div className="section-heading"><div><h2><Icon name="commit"/>{detail.title}</h2>
        {body(detail.message)&&<pre className="message">{body(detail.message)}</pre>}</div></div>
      <div className="commit-meta"><span className="person"><Avatar person={detail.author.split(' ')[0]}/>{detail.author}</span>
        {detail.date&&<time dateTime={detail.date}>{new Date(detail.date).toLocaleString('es')}</time>}
        <code title={detail.sha}>{short(detail.sha)}</code><Copy text={detail.sha} label={'Copiar SHA completo '+detail.sha}/>
        {detail.parents[0]&&<span>Padre <code>{short(detail.parents[0])}</code></span>}
        <span className="counts"><b className="plus">+{detail.stats.additions}</b><b className="minus">−{detail.stats.deletions}</b></span>
        <span>{detail.files.length} {detail.files.length===1?'archivo':'archivos'}</span></div>
      <div className="commit-files">{detail.files.map(f=>f.patch?<Diff key={f.path} path={f.path} patch={f.patch} status={f.status} truncated={f.truncated}/>:
        <p key={f.path} className="notice"><code>{f.path}</code> · {f.hidden}</p>)}</div>
      {detail.filesPartial&&<p className="notice warn">El commit tiene más archivos de los que se muestran.</p>}
      <nav className="pager" aria-label="Commits de la rama">{around.map((c,i)=>c?<a key={i} href={destination('commit',owner?.branch,shaOf(c.url))}>{i?'Siguiente':'Anterior'} · <code>{short(shaOf(c.url))}</code> {c.title}</a>:<span key={i}/>)}</nav>
      <a className="source" href={detail.url} target="_blank" rel="noreferrer">Ver también en GitHub <Icon name="external"/></a>
    </>}
  </section>;
}
function route() {
  const [name,branch,path]=location.hash.slice(1).split('/').slice(1).map(x=>{try{return decodeURIComponent(x);}catch{return '';}});
  return {view:Object.hasOwn(pages,name)?name as View:'inicio' as View,branch,path};
}
function BranchDetail({data,b,file}:{data:Data;b:Branch;file?:string}) {
  const path=b.paths.includes(file||'')?file:b.paths[0];
  const evidence=b.evidence.find(e=>e.path===path);
  return <><div className="panel"><BranchList branches={data.branches}/></div>
    <section className="panel pad"><div className="section-heading"><div><h2><Icon name="branch"/><code>{b.branch}</code></h2><p>{b.commits.at(-1)?.title}</p></div>
      <a className="primary" href={destination('handoff',b.branch)}>Preparar relevo <Icon name="arrow"/></a></div>
      <p className="metadata"><Avatar person={b.owner}/>Responsable {b.owner} <span className="compare"><code>main {short(b.mergeBase)}</code><Icon name="arrow"/><code>HEAD {short(b.head)}</code></span>{b.paths.length} archivos · {b.commits.length} commits</p>
      <div className="detail-grid"><div><h3>Archivos modificados</h3><div className="file-tabs">{b.paths.map(p=><a aria-current={path===p?'true':undefined} key={p} href={destination('ramas',b.branch,p)}><Icon name="file"/>{p}</a>)}</div>
        {evidence?<EvidenceDiff evidence={evidence}/>:<p className="notice">No hay un fragmento disponible para esta ruta.</p>}
        <CoverageNote value={{...b,omittedPaths:b.omittedPaths??[]}}/></div>
        <div><h3>Commits visibles · {b.commits.length}</h3><ol className="timeline">{[...b.commits].reverse().map(c=><li key={c.url}><a className="commit" href={destination('commit',b.branch,shaOf(c.url))}><Icon name="commit"/><div><code>{short(shaOf(c.url))}</code><p>{c.title}</p></div><Icon name="chevron"/></a></li>)}</ol>
          {b.commitsPartial&&<p className="notice warn">GitHub devolvió una lista de commits incompleta.</p>}</div>
      </div></section></>;
}
type Act=(work:()=>Promise<unknown>)=>Promise<void>;
function SwitchTo({person,busy,act}:{person:string;busy:boolean;act:Act}) {
  return <button type="button" className="ghost" disabled={busy} onClick={()=>act(()=>request('profile',{actor:person}))}><Avatar person={person}/>Continuar como {person}</button>;
}
function Handoff({b,data,busy,act}:{b:Branch;data:Data;busy:boolean;act:Act}) {
  const [note,setNote]=useState(''), [reason,setReason]=useState(''),[target,choose]=useState('');
  const latest=data.handoffs.find(h=>h.branch===b.branch);
  const pending=latest?.state==='PENDING';
  const revision=latest?.state==='CORRECTION_REQUESTED'||(pending&&latest.stale);
  const choices=data.people.filter(p=>p!==b.owner);
  const recipient=choices.includes(target)?target:choices[0];
  const step=pending?1:latest?.state==='ACCEPTED'?2:0;
  return <>
    <div className="workflow"><ol>{['Preparar','Revisar','Transferir'].map((name,i)=><li className={i<=step?'on':''} aria-current={i===step?'step':undefined} key={name}><b>{i+1}</b>{name}</li>)}</ol>
      <label>Rama <select value={b.branch} onChange={e=>location.hash=destination('handoff',e.target.value)}>{data.branches.map(x=><option key={x.branch}>{x.branch}</option>)}</select></label></div>
    {b.active&&(!pending||revision)&&<section className="panel pad">
      <h2><Icon name="spark"/>{revision?'Revisar y reenviar':'Nuevo relevo'}</h2>
      <p>Responsable {b.owner} · <code>{b.branch}</code> · {b.paths.length} archivos en la comparación.</p>
      {data.actor===b.owner?<form onSubmit={e=>{e.preventDefault();act(async()=>{
        await request('handoffs',{branch:b.branch,recipient,note,...(revision?{previous:latest!.id}:{})});setNote('');
      });}}>
        <label>Destinatario<select value={recipient} onChange={e=>choose(e.target.value)}>{choices.map(p=><option key={p}>{p}</option>)}</select></label>
        <label>Nota humana (opcional)<textarea placeholder="Añade contexto para el destinatario" maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label>
        <button className="primary" disabled={busy}><Icon name="spark"/>{busy?'Procesando…':revision?'Reenviar relevo':'Generar relevo con IA'}</button></form>:
        <p className="notice switch">Solo {b.owner}, responsable de la rama, puede preparar su relevo. <SwitchTo person={b.owner} busy={busy} act={act}/></p>}</section>}
    {!b.active&&!latest&&<p className="notice">Esta rama no tiene cambios activos frente a main.</p>}
    {latest&&<section className="panel pad"><div className="section-heading"><h2>{latest.sender} → {latest.recipient} · {labels[latest.state]}</h2><code>{b.branch}</code></div>
      {latest.stale&&<p className="notice warn">Versión obsoleta. El responsable debe regenerar el relevo.</p>}<Report key={latest.id} r={latest}/>
      {pending&&(data.actor===latest.recipient?<form className="review" onSubmit={e=>{e.preventDefault();act(async()=>{await request('handoffs/'+latest.id+'/correction',{reason});setReason('');});}}>
        <button type="button" className="primary" disabled={busy||latest.stale||latest.invalid} onClick={()=>act(()=>request('handoffs/'+latest.id+'/accept',{}))}><Icon name="check"/>Aceptar responsabilidad</button>
        <p className="hint">Al aceptar, {latest.recipient} pasa a ser responsable de la rama dentro de DevRelay. No se modifican permisos, ramas ni datos en GitHub.</p>
        <label>Motivo de corrección<textarea maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label>
        <button disabled={busy||!reason.trim()}>Solicitar corrección</button></form>:<p className="notice switch">{latest.recipient} debe revisar este relevo y aceptarlo o pedir una corrección. <SwitchTo person={latest.recipient} busy={busy} act={act}/></p>)}
    </section>}</>;
}
function History({items}:{items:Relay[]}) {
  return <section className="panel pad"><h2><Icon name="history"/>Historial de responsabilidad</h2>
    {items.length===0?<p className="empty">Todavía no hay relevos en esta sesión. Al enviar el primero aparecerá aquí con su estado.</p>:
    items.map(r=><details className="event" key={r.id}><summary><Icon name="branch"/><code>{r.branch}</code><strong>{r.sender} → {r.recipient}</strong><State state={r.state}/><Icon name="down"/></summary>
      <p>Enviado el {new Date(r.created).toLocaleString('es')}{r.resolved&&' · Resuelto el '+new Date(r.resolved).toLocaleString('es')}</p>
      {r.state==='ACCEPTED'&&<p>Responsabilidad transferida a {r.recipient} en esta sesión de demo. No cambia permisos ni datos en GitHub.</p>}
      {r.state==='CORRECTION_REQUESTED'&&<p>{r.sender} conservó la responsabilidad al solicitarse la corrección.</p>}
      {r.stale&&<p className="notice warn">Este snapshot es anterior a la versión consultada.</p>}<Report r={r}/></details>)}</section>;
}
function App() {
  const [data,setData]=useState<Data|null>(null), [busy,wait]=useState(false),[error,setError]=useState('');
  const [current,setCurrent]=useState(route),[menu,open]=useState(false);
  const heading=useRef<HTMLHeadingElement>(null);
  const {view}=current;
  async function refresh(){setData(await request('demo'));}
  async function act(work:()=>Promise<unknown>){
    wait(true);setError('');
    try{await work();await refresh();}
    catch(e){setError(e instanceof Error?e.message:'Error de red');await refresh().catch(()=>{});}
    finally{wait(false);}
  }
  useEffect(()=>{refresh().catch(e=>setError(e.message));},[]);
  useEffect(()=>{
    const change=()=>{setCurrent(route());open(false);setError('');window.scrollTo(0,0);requestAnimationFrame(()=>heading.current?.focus({preventScroll:true}));};
    window.addEventListener('hashchange',change);
    return ()=>window.removeEventListener('hashchange',change);
  },[]);
  const branch=data?.branches.find(b=>b.branch===current.branch)??data?.branches[0];
  return <div className="shell"><a className="skip" href="#content" onClick={e=>{e.preventDefault();heading.current?.focus();}}>Saltar al contenido</a>
    <aside className={'sidebar '+(menu?'expanded':'')}><div className="brandbar"><a className="brand" href={destination('inicio')} aria-label="DevRelay AI, inicio"><span className="brand-logo" aria-hidden="true">❯❯</span>DevRelay <b>AI</b></a>
      <button className="menu-button" aria-expanded={menu} aria-controls="navigation" aria-label="Navegación" onClick={()=>open(!menu)}><Icon name="menu"/></button></div>
      <nav id="navigation" aria-label="Navegación principal">{Object.entries(pages).filter(([name])=>name!=='commit').map(([name,p])=><a key={name} href={destination(name as View,branch?.branch)} aria-current={view===name||(view==='commit'&&name==='ramas')?'page':undefined}><Icon name={p.icon}/>{p.label}</a>)}</nav>
      <div className="sidebar-foot"><span className="status-dot"/>Demo sin login</div></aside>
    <div className="workspace"><header><div className="context"><Icon name="repo"/><span>Repositorio</span><i>/</i><strong>{data?.repo.split('/').at(-1)??'DevRelay'}</strong></div>
      {data&&<label className="profile"><Avatar person={data.actor}/><span>Perfil ficticio<select disabled={busy} value={data.actor} onChange={e=>act(()=>request('profile',{actor:e.target.value}))}>{data.people.map(p=><option key={p}>{p}</option>)}</select></span></label>}</header>
    <main id="content"><div className="title-line"><div><h1 tabIndex={-1} ref={heading}>{pages[view].label}</h1>
      <p>{intro[view]}</p></div>
      {data&&<div className={'sync '+(data.fallback?'old':'')}><span className="status-dot"/>{data.fallback?'Copia guardada':'Ramas verificadas'} <time title={new Date(data.checkedAt).toLocaleString('es')}>{new Date(data.checkedAt).toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'})}</time></div>}</div>
      {error&&<div role="alert" className="notice warn">{error} <button disabled={busy} onClick={()=>act(async()=>{})}>Actualizar</button></div>}
      {busy&&<span role="status" className="progress">Procesando solicitud…</span>}
      {!data||!branch?(!error&&<p role="status">Consultando el repositorio…</p>):<>
        {data.fallback&&<p className="notice warn">GitHub no está disponible. Mostrando la copia del {new Date(data.checkedAt).toLocaleString('es')}. Generar y aceptar requieren verificar la rama.</p>}
        {view==='inicio'&&<Overview data={data} branch={branch}/>}
        {view==='ramas'&&<BranchDetail data={data} b={branch} file={current.path}/>}
        {view==='handoff'&&<Handoff key={branch.branch} b={branch} data={data} busy={busy} act={act}/>}
        {view==='radar'&&<section className="panel"><div className="panel-head"><h2><Icon name="radar"/>Coincidencias entre ramas</h2><span className="pill amber">{data.collisions.length}</span></div><Radar data={data}/></section>}
        {view==='historial'&&<History items={data.handoffs}/>}
        {view==='commit'&&current.path&&<CommitView key={current.path} data={data} branch={branch} sha={current.path}/>}
      </>}</main></div></div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
