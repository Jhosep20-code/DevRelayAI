import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

type Evidence = { id:string; path:string; excerpt:string; url:string };
type Branch = { branch:string; owner:string; head:string; url:string; active:boolean; paths:string[];
  evidence:Evidence[]; omitted:number; shortened:number; githubFileLimit:boolean; commitsPartial:boolean;
  commits:{title:string;url:string}[] };
type Claim = {texto:string;ids:string[]};
type Coverage = {omitted:number;omittedPaths:string[];shortened:number;githubFileLimit:boolean;commitsPartial:boolean};
type Relay = { id:string; branch:string; sender:string; recipient:string; state:string; note:string; reason:string;
  stale:boolean; invalid?:boolean; coverage?:Coverage; model?:string; latencyMs?:number; fromCache:boolean; generatedAt:string; created:string; head:string; evidence:Evidence[];
  handoff:{hechos:Claim[];inferencias:Claim[];desconocidos:string[];pasosSugeridos:string[]} };
type Data = { actor:string; repo:string; people:string[]; branches:Branch[]; handoffs:Relay[]; checkedAt:number; fallback:boolean;
  collisions:{path:string; branches:string[]; urls:string[]}[] };
const labels:Record<string,string>={PENDING:'Pendiente',ACCEPTED:'Aceptado',CORRECTION_REQUESTED:'Corrección solicitada',SUPERSEDED:'Sustituido'};
async function request(path:string, values?:unknown) {
  const response = await fetch('/api/' + path, values === undefined ? {} :
    {method:'POST',headers:{'Content-Type':'application/json'}, body:JSON.stringify(values)});
  const result = await response.json().catch(()=>null);
  if (!result || typeof result !== 'object') throw Error('El servidor no pudo devolver los datos de la demo. Intenta actualizar.');
  if (!response.ok) throw Error(result.error || 'El servidor no pudo completar la solicitud.');
  return result;
}
function Report({r}:{r:Relay}) {
  const {hechos,inferencias,desconocidos,pasosSugeridos}=r.handoff;
  function claims(items:Claim[]) {
    return items.length ? <ul>{items.map((item,i)=><li key={i}>{item.texto} {item.ids.map(id=><a className="cite" key={id} href={'#'+r.id+id}>{id}</a>)}</li>)}</ul> : <p>Sin inferencias respaldadas.</p>;
  }
  return <div className="report"><small>{r.fromCache?'IA · Caché':'IA · Generado en vivo'} · {new Date(r.generatedAt).toLocaleString('es')} · {r.head.slice(0,7)}</small>
    {(r.model||typeof r.latencyMs==='number')&&<p><small>{r.model}{typeof r.latencyMs==='number'&&' · Generación original: '+(r.latencyMs/1000).toLocaleString('es')+' s'}</small></p>}
    {r.invalid&&<p role="alert">La validación actual rechazó el texto de este relevo. Solicita una corrección.</p>}
    <h4>Hechos</h4><small>Contrasta cada afirmación con el fragmento citado.</small>{claims(hechos)}<h4>Inferencias</h4>{claims(inferencias)}
    <h4>Contexto desconocido</h4>{desconocidos.length?<ul>{desconocidos.map((t,i)=><li key={i}>{t}</li>)}</ul>:<p>Ninguno indicado.</p>}
    <h4>Próximos pasos sugeridos</h4>{pasosSugeridos.length?<ul>{pasosSugeridos.map((t,i)=><li key={i}>{t}</li>)}</ul>:<p>Ninguno indicado.</p>}
    {r.note && <p><b>Nota de {r.sender}</b> · {r.note}</p>}
    {r.reason && <p><b>Motivo de corrección</b> · {r.reason}</p>}
    <h4>Evidencias del relevo</h4>
    {!r.coverage?<p>Cobertura sin registrar en esta versión histórica.</p>:
      !!(r.coverage.omitted||r.coverage.shortened||r.coverage.githubFileLimit||r.coverage.commitsPartial)&&
      <p>Cobertura parcial · {r.coverage.omitted} archivos omitidos · {r.coverage.shortened} fragmentos recortados.
        {' '+r.coverage.omittedPaths.join(', ')} {r.coverage.githubFileLimit&&'GitHub limitó la lista de archivos.'} {r.coverage.commitsPartial&&'Lista de commits incompleta.'}</p>}
    {r.evidence.map(e=><div key={e.id} id={r.id+e.id}><a href={e.url} target="_blank" rel="noreferrer">{e.id} · {e.path} ↗</a><pre>{e.excerpt}</pre></div>)}
  </div>;
}
function App() {
  const [data,setData]=useState<Data|null>(null), [selected,select]=useState('batch'), [busy,wait]=useState(false), [error,setError]=useState('');
  const [note,setNote]=useState(''), [reason,setReason]=useState(''), [target,setTarget]=useState('');
  async function refresh(){setData(await request('demo'));}
  async function action(fn:()=>Promise<unknown>){
    wait(true);setError('');
    try {await fn(); await refresh();}
    catch(e){setError(e instanceof Error?e.message:'Error de red'); await refresh().catch(()=>{});}
    finally{wait(false);}
  }
  useEffect(()=>{refresh().catch(e=>setError(e.message));},[]);
  const b=data?.branches.find(x=>x.branch===selected);
  const history=data?.handoffs.filter(r=>r.branch===selected) ?? [], latest=history[0];
  const pending=latest?.state==='PENDING', revision=latest?.state==='CORRECTION_REQUESTED'||(pending&&latest.stale);
  const choices=data?.people.filter(p=>p!==b?.owner)??[];
  const recipient=choices.includes(target)?target:choices[0];
  const summary=(r:Relay)=> <>{r.sender} → {r.recipient} · {labels[r.state]}</>;
  return <><header><div className="brand"><span aria-hidden="true">↱</span> DevRelay <b>AI</b></div><div className="profile">Demo sin login {data&&<label>Perfil ficticio <select disabled={busy} value={data.actor} onChange={e=>action(()=>request('profile',{actor:e.target.value}))}>{data.people.map(p=><option key={p}>{p}</option>)}</select></label>}</div></header>
    <main>{error&&<p role="alert">{error} <button disabled={busy} onClick={()=>action(async()=>{})}>Actualizar</button></p>}
    {!data||!b?(error?null:<p aria-live="polite">Consultando el repositorio…</p>):<>
    <div className="intro"><p className="eyebrow">Repositorio de demostración</p><h1>Relevos de rama</h1><a href={'https://github.com/'+data.repo}>{data.repo} ↗</a>
      <p role="status">{data.fallback?'GitHub temporalmente indisponible. Última copia completa':'Ramas verificadas'} · {new Date(data.checkedAt).toLocaleString('es')}</p></div>
    <div className="grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]"><aside><h2>Ramas</h2><nav>{data.branches.map(item=><button aria-pressed={selected===item.branch} key={item.branch} onClick={()=>{select(item.branch);setTarget('');setNote('');setReason('');setError('');}}><strong>{item.branch}</strong><small>{item.owner}</small></button>)}</nav>
      <section><h2>Collision Radar</h2>{data.collisions.length?data.collisions.map(hit=><div key={hit.path+hit.branches.join()}><code>{hit.path}</code><p>{hit.branches.map((name,i)=><a className="cite" key={name} href={hit.urls[i]}>{name} ↗ </a>)}</p></div>):<p>Sin rutas compartidas.</p>}
      <small>Una coincidencia indica que ambas ramas modifican la misma ruta. Git determina si hay conflicto al integrar.</small>{data.branches.some(x=>x.githubFileLimit)&&<p>Comparación parcial por límite de GitHub.</p>}</section></aside>
    <article><div className="panel"><div className="eyebrow">Rama seleccionada</div><h2 className="branch">{b.branch}</h2><p>Responsable <strong>{b.owner}</strong> · <a href={b.url}>{b.head.slice(0,7)} ↗</a></p>
      <details><summary>{b.paths.length} archivos · {b.commits.length} commits</summary>{b.commits.map(c=><p key={c.url}><a href={c.url}>{c.title} ↗</a></p>)}{b.paths.map(p=><code key={p}>{p} </code>)}</details>
      {!!(b.omitted||b.shortened||b.githubFileLimit||b.commitsPartial)&&<p>Cobertura parcial · {b.omitted} archivos omitidos · {b.shortened} fragmentos recortados.</p>}</div>
    {b.active&&(!pending||revision)&&<section className="panel"><h2>{revision?'Revisar y reenviar':'Nuevo relevo'}</h2>
      {data.actor===b.owner?<form onSubmit={e=>{e.preventDefault();action(async()=>{await request('handoffs',{branch:selected,recipient,note,...(revision?{previous:latest.id}:{})});setNote('');});}}>
        <label>Destinatario<select value={recipient} onChange={e=>setTarget(e.target.value)}>{choices.map(p=><option key={p}>{p}</option>)}</select></label>
        <label>Nota humana (opcional)<textarea maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label>
        <button className="primary" disabled={busy}>{busy?'Procesando…':revision?'Reenviar relevo':'Generar relevo con IA'}</button></form>:<p>Selecciona el perfil de {b.owner} para preparar el relevo.</p>}</section>}
    {latest&&<section className="panel"><div className="eyebrow">Último relevo</div><h2>{summary(latest)}</h2>{latest.stale&&<p role="status">Versión obsoleta. El responsable debe regenerar el relevo.</p>}<Report r={latest}/>
      {pending&&<div>{data.actor===latest.recipient?<form onSubmit={e=>{e.preventDefault();action(async()=>{await request('handoffs/'+latest.id+'/correction',{reason});setReason('');});}}>
        <button type="button" className="primary" disabled={busy||latest.stale||latest.invalid} onClick={()=>action(()=>request('handoffs/'+latest.id+'/accept',{}))}>Aceptar responsabilidad</button>
        <label>Motivo de corrección<textarea maxLength={500} value={reason} onChange={e=>setReason(e.target.value)} /></label><button disabled={busy||!reason.trim()}>Solicitar corrección</button>
      </form>:<p>Selecciona el perfil de {latest.recipient} para responder.</p>}</div>}</section>}
    {history.length>1&&<section className="panel"><h2>Historial de la rama</h2>{history.slice(1).map(r=><details key={r.id}><summary>{summary(r)} · {new Date(r.created).toLocaleString('es')}</summary><Report r={r}/></details>)}</section>}
    </article></div></>}</main></>;
}
createRoot(document.getElementById('root')!).render(<App/>);
