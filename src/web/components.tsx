import {useId, useRef, useState} from 'react';
import {labels, type Coverage, type Evidence, type Relay} from './model';

const shapes = {
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  branch:'M6 5v14 M6 14c0-5 12-1 12-9 M8.5 4a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M20.5 4a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M8.5 20a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  spark:'M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z M20 2v4 M18 4h4',
  radar:'M21 12a9 9 0 1 1-9-9 M17 12a5 5 0 1 1-5-5 M12 12l8-8',
  history:'M3 6v5h5 M3 11a9 9 0 1 1 2 7 M12 7v5l3 2',
  repo:'M5 3h14v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2 M4 17h15 M8 7h6',
  file:'M5 3h9l5 5v13H5z M14 3v6h5 M8 13h7 M8 17h5',
  commit:'M2 12h6m8 0h6 M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  arrow:'M4 12h15 M13 6l6 6-6 6', chevron:'m9 6 6 6-6 6', down:'m6 9 6 6 6-6',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l3 2',
  terminal:'M3 4h18v16H3z m4 5 3 3-3 3 M13 15h4',
  check:'m4 12 5 5L20 6', user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2',
  external:'M14 3h7v7 M21 3 10 14 M10 5H4v15h15v-6',
  menu:'M3 6h18 M3 12h18 M3 18h18', stack:'m12 3 9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  alert:'m12 3 10 17H2z M12 9v5 M12 17h.01', refresh:'M20 4v6h-6 M4 20v-6h6 M20 10a8 8 0 0 0-14-4 M4 14a8 8 0 0 0 14 4'
};
export type IconName = keyof typeof shapes;
export function Icon({name}:{name:IconName}) {
  return <svg className="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={shapes[name]}/></svg>;
}
export function Avatar({person}:{person:string}) {
  return <span className={'avatar '+({Ana:'violet',Luis:'aqua',Eva:'gold'}[person]||'')} aria-hidden="true">{person.slice(0,1)}</span>;
}
export function State({state}:{state:string}) {
  return <span className={'pill '+(state==='ACCEPTED'?'green':state==='SUPERSEDED'?'':'amber')}>{labels[state]||state}</span>;
}
export function CoverageNote({value}:{value?:Coverage}) {
  if (!value) return <p className="notice">Cobertura sin registrar en esta versión histórica.</p>;
  if (!(value.omitted || value.shortened || value.githubFileLimit || value.commitsPartial)) return <span className="subtle"><Icon name="check"/> Sin recortes registrados</span>;
  return <p className="notice warn">Cobertura parcial · {value.omitted} archivos omitidos · {value.shortened} fragmentos recortados. {value.omittedPaths?.join(', ')} {value.githubFileLimit&&'Lista de archivos limitada.'} {value.commitsPartial&&'Lista de commits incompleta.'}</p>;
}
type Row={kind:'add'|'del'|'hunk'|'ctx'|'meta';old?:number;now?:number;text:string};
export function parsePatch(patch:string):Row[] {
  let old=0,now=0;
  return patch.split('\n').map(text=>{
    const hunk=/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(text);
    if (hunk) { old=+hunk[1]; now=+hunk[2]; return {kind:'hunk',text}; }
    if (text.startsWith('\\')) return {kind:'meta',text};
    if (text.startsWith('+')) return {kind:'add',now:now++,text};
    if (text.startsWith('-')) return {kind:'del',old:old++,text};
    return {kind:'ctx',old:old++,now:now++,text};
  });
}
const statusLabels:Record<string,string>={added:'Añadido',modified:'Modificado',removed:'Eliminado',renamed:'Renombrado'};
export function Diff({path,patch,id,status,truncated,source}:{path:string;patch:string;id?:string;status?:string;truncated?:boolean;source?:string}) {
  const rows=parsePatch(patch);
  const adds=rows.filter(r=>r.kind==='add').length, dels=rows.filter(r=>r.kind==='del').length;
  return <div className="diff"><div className="diff-title"><Icon name="file"/><code>{path}</code>
      {status&&<span className={'tag '+status}>{statusLabels[status]||status}</span>}
      <span className="counts" title={adds+' líneas añadidas, '+dels+' eliminadas'}><b className="plus">+{adds}</b><b className="minus">−{dels}</b></span>
      {id&&<span className="evidence-id">{id}</span>}</div>
    <pre aria-label={'Diff de '+path} tabIndex={0}>{rows.map((r,i)=><span key={i} className={'line '+r.kind}><span className="gutter" data-old={r.old??''} data-now={r.now??''} aria-hidden="true"/>{r.text||' '}</span>)}</pre>
    {(truncated||source)&&<div className="diff-foot">{truncated&&<span><Icon name="alert"/>Diff recortado: solo se muestra una parte de los cambios.</span>}
      {source&&<a className="source" href={source} target="_blank" rel="noreferrer">Ver también en GitHub <Icon name="external"/></a>}</div>}
  </div>;
}
export function EvidenceDiff({evidence}:{evidence:Evidence}) {
  return <Diff path={evidence.path} patch={evidence.excerpt} id={evidence.id} status={evidence.status} truncated={evidence.excerpt.length>=1000} source={evidence.url}/>;
}
export function EvidenceList({items,selected,onSelect}:{items:Evidence[];selected:string;onSelect:(id:string)=>void}) {
  const current=items.find(e=>e.id===selected)??items[0];
  if (!current) return <p>No hay fragmentos disponibles en este snapshot.</p>;
  return <div><div className="file-tabs" aria-label="Seleccionar evidencia">{items.map(e=><button key={e.id} aria-pressed={e.id===current.id} onClick={()=>onSelect(e.id)}><Icon name="file"/>{e.path}<span className="evidence-id">{e.id}</span></button>)}</div><EvidenceDiff evidence={current}/></div>;
}
export function Report({r}:{r:Relay}) {
  const [selected,pick]=useState('');
  const viewer=useRef<HTMLHeadingElement>(null);
  const viewerId=useId();
  function inspect(id:string) { pick(id); viewer.current?.focus(); }
  return <div className="report">
    <div className="metadata"><span className="pill teal">{r.fromCache?'IA · Caché':'IA · Generado en vivo'}</span><time>{new Date(r.generatedAt).toLocaleString('es')}</time><code>{r.head.slice(0,7)}</code></div>
    {(r.model||r.latencyMs!==undefined)&&<p className="model">{r.model} {r.latencyMs!==undefined&&'· Generación original: '+(r.latencyMs/1000).toLocaleString('es')+' s'}</p>}
    {r.invalid&&<p role="alert">La validación rechazó este relevo. Solicita una corrección.</p>}
    <p className="trust"><Icon name="check"/>Cada hecho e inferencia cita un fragmento del diff. El servidor comprueba que la cita exista y que sus cifras, archivos y literales aparezcan en ella, pero no verifica el significado. Pulsa cada cita y revisa el fragmento antes de aceptar.</p>
    <div className="report-grid">{(['hechos','inferencias'] as const).map((key)=><section key={key}><h3>{key==='hechos'?'Hechos':'Inferencias'}</h3>
      {r.handoff[key].length?<ul>{r.handoff[key].map((item,i)=><li key={i}>{item.texto} {item.ids.map(id=><button className="citation" aria-controls={viewerId} key={id} onClick={()=>inspect(id)}>{id}</button>)}</li>)}</ul>:<p>{key==='hechos'?'Sin hechos respaldados.':'Sin inferencias respaldadas.'}</p>}</section>)}
      {(['desconocidos','pasosSugeridos'] as const).map(key=><section key={key}><h3>{key==='desconocidos'?'Contexto desconocido':'Pasos sugeridos'}</h3>{r.handoff[key].length?<ul>{r.handoff[key].map((t,i)=><li key={i}>{t}</li>)}</ul>:<p>{key==='desconocidos'?'No se señaló contexto desconocido.':'No se sugirieron pasos.'}</p>}</section>)}</div>
    {r.note&&<p className="notice">Nota de {r.sender} · {r.note}</p>}
    {r.reason&&<p className="notice warn">Motivo de corrección · {r.reason}</p>}
    <h3 id={viewerId} ref={viewer} tabIndex={-1}>Evidencias del relevo</h3><CoverageNote value={r.coverage}/>
    <EvidenceList items={r.evidence} selected={selected} onSelect={pick}/>
  </div>;
}
