import {Avatar, Diff, Icon, parsePatch, type IconName} from './components';
import type {Branch,Data} from './model';

export type View = 'inicio'|'ramas'|'handoff'|'radar'|'historial'|'commit';
export function destination(view:View,branch?:string,path?:string){
  return '#/'+[view,branch,path].filter(Boolean).map(x=>encodeURIComponent(x!)).join('/');
}
export function BranchList({branches}:{branches:Branch[]}) {
  return <div className="branches">{branches.map(b=><a className="branch-row" href={destination('ramas',b.branch)} key={b.branch}>
    <span className="branch-glyph"><Icon name="branch"/></span>
    <span className="row-description"><strong>{b.branch}</strong><span>{b.commits.at(-1)?.title||'Sin commits visibles'}</span></span>
    <span className="branch-count" title="Commits visibles"><Icon name="commit"/>{b.commits.length}</span>
    <span className="person"><Avatar person={b.owner}/>{b.owner}</span><Icon name="chevron"/>
  </a>)}</div>;
}
// Líneas de main que cada rama elimina o reemplaza; su intersección es una señal determinista, no un conflicto confirmado.
function sharedLines(data:Data,path:string,branches:string[]) {
  const sets=branches.map(name=>new Set(parsePatch(data.branches.find(b=>b.branch===name)?.evidence.find(e=>e.path===path)?.excerpt??'').filter(r=>r.kind==='del').map(r=>r.old)));
  return [...sets[0]].filter(line=>sets.slice(1).every(set=>set.has(line))).sort((a,b)=>a!-b!);
}
export function Radar({data,compact=false}:{data:Data;compact?:boolean}) {
  const hits=compact?data.collisions.slice(0,1):data.collisions;
  return <div className="radar-body">{hits.map(hit=><div className="collision" key={hit.path+hit.branches.join('/')}>
    <div className="radar-node-row">{hit.branches.map(name=><a key={name} href={destination('ramas',name,hit.path)}><Icon name="branch"/>{name}</a>)}</div>
    <svg className="connections" viewBox="0 0 200 30" preserveAspectRatio="none" aria-hidden="true"><path d="M50 0v6q0 6 8 6h34q8 0 8 8v10 M150 0v6q0 6-8 6h-34q-8 0-8 8"/></svg>
    <span className="shared-file"><Icon name="file"/>{hit.path}</span>
    {!compact&&(lines=>lines.length?<p className="overlap"><Icon name="alert"/>Ambas ramas modifican {lines.length===1?'la línea':'las líneas'} {lines.join(', ')} de main: conflicto probable al integrar (no confirmado por Git).</p>:
      <p className="overlap soft">Las ramas modifican zonas distintas del archivo según los fragmentos disponibles.</p>)(sharedLines(data,hit.path,hit.branches))}
    {!compact&&<div className="side-by-side">{hit.branches.map(name=>{
      const b=data.branches.find(x=>x.branch===name), e=b?.evidence.find(x=>x.path===hit.path);
      return <div key={name}><p className="side-label"><Icon name="branch"/><code>{name}</code> · responsable {b?.owner}</p>
        {e?<Diff path={e.path} patch={e.excerpt} status={e.status} truncated={e.excerpt.length>=1000}/>:<p className="notice">Sin fragmento disponible para esta ruta.</p>}</div>;
    })}</div>}
  </div>)}
    {!hits.length&&<p>Las ramas activas no comparten rutas en esta comparación.</p>}
    <p className="radar-note"><Icon name="alert"/>Una ruta compartida indica una posible colisión. Git comprueba el conflicto al integrar.</p>
    {data.branches.some(b=>b.githubFileLimit)&&<p className="notice warn">La lista de rutas de GitHub es parcial.</p>}
  </div>;
}
function BranchMap({branches}:{branches:Branch[]}) {
  const rows=branches.length, height=Math.max(1,rows)*34+12, middle=height/2;
  return <svg className="branch-map" aria-label="Mapa de las ramas comparadas con main" role="img" viewBox={'0 0 310 '+height}>
    <text x="4" y={middle-12}>main</text><path className="trunk" d={'M8 '+middle+' H90'}/><circle cx="16" cy={middle} r="5" className="root-node"/>
    {branches.map((b,i)=>{
      const y=22+i*34, tone=['aqua','blue','lavender'][i%3];
      return <g key={b.branch} className={tone}>
        <path d={'M58 '+middle+' C92 '+middle+' 85 '+y+' 122 '+y+' H182'}/>
        <circle cx="143" cy={y} r="4"/><circle cx="182" cy={y} r="5"/>
        <text x="199" y={y+4}>{b.branch}</text>
      </g>;
    })}
  </svg>;
}
type Step={title:string;text:string;href:string;action:string};
export function nextStep(data:Data):Step {
  const me=data.actor;
  const review=data.handoffs.find(h=>h.state==='PENDING'&&h.recipient===me&&!h.stale);
  if (review) return {title:review.sender+' te envió el relevo de '+review.branch,text:'Revisa los hechos y sus evidencias. Después acepta la responsabilidad o pide una corrección.',href:destination('handoff',review.branch),action:'Revisar relevo'};
  const fix=data.handoffs.find(h=>h.state==='CORRECTION_REQUESTED'&&h.sender===me&&data.handoffs.find(x=>x.branch===h.branch)===h);
  if (fix) return {title:fix.recipient+' pidió una corrección en '+fix.branch,text:'Lee el motivo, añade contexto y reenvía el relevo. Mientras tanto sigues siendo responsable.',href:destination('handoff',fix.branch),action:'Corregir y reenviar'};
  const waiting=data.handoffs.find(h=>h.state==='PENDING'&&h.sender===me);
  if (waiting) return {title:'Esperando la respuesta de '+waiting.recipient,text:'Cambia al perfil de '+waiting.recipient+' arriba a la derecha para simular su revisión de '+waiting.branch+'.',href:destination('handoff',waiting.branch),action:'Ver relevo enviado'};
  const mine=data.branches.find(b=>b.active&&b.owner===me&&!data.handoffs.some(h=>h.branch===b.branch&&h.state==='PENDING'));
  if (mine) return {title:'Eres responsable de '+mine.branch,text:'Genera un relevo con IA a partir de sus '+mine.commits.length+' commits y '+mine.paths.length+' archivos para transferir la rama a otra persona.',href:destination('handoff',mine.branch),action:'Preparar relevo'};
  const other=data.branches.find(b=>b.active&&b.owner!==me);
  return {title:'No tienes ramas a tu cargo',text:other?'Cambia al perfil de '+other.owner+' para continuar con '+other.branch+'.':'Explora las ramas y sus cambios.',href:destination('ramas',other?.branch),action:'Explorar ramas'};
}
const how:{icon:IconName;title:string;text:string}[]=[
  {icon:'repo',title:'Lee GitHub',text:'Ramas, commits y diffs reales del repositorio demo, fijados por SHA.'},
  {icon:'spark',title:'Resume con evidencias',text:'La IA separa hechos, inferencias y lagunas. El servidor valida citas, cifras y archivos, pero el sentido lo revisa una persona.'},
  {icon:'check',title:'Transfiere con control',text:'El receptor acepta o pide corrección. El responsable cambia en DevRelay solo al aceptar. GitHub no se modifica.'}
];
export function Overview({data,branch}:{data:Data;branch:Branch}) {
  const step=nextStep(data);
  const metrics:{title:string;value:number;icon:IconName;tone:string;detail:string;view:View}[]=[
    {title:'Ramas activas',value:data.branches.filter(b=>b.active).length,icon:'branch',tone:'blue',detail:'Frente a main',view:'ramas'},
    {title:'Relevos',value:data.handoffs.length,icon:'stack',tone:'teal',detail:'En esta sesión',view:'historial'},
    {title:'Colisiones',value:data.collisions.length,icon:'radar',tone:'amber',detail:'Coincidencias de ruta',view:'radar'}
  ];
  return <>
    <section className="hero" aria-labelledby="hero-title"><div className="hero-copy"><span className="eyebrow"><Icon name="spark"/>Relevos de rama con IA verificable</span>
      <h2 id="hero-title">Entrega una rama sin perder el contexto</h2>
      <p>DevRelay AI lee los commits y diffs de una rama y redacta el relevo para quien la continúa. Cada afirmación cita el fragmento de código en que se basa, y el Collision Radar avisa cuando dos ramas tocan el mismo archivo.</p>
      <div className="next-step" role="note"><span className="next-label"><Avatar person={data.actor}/>Siguiente paso · {data.actor}</span>
        <strong>{step.title}</strong><span>{step.text}</span>
        <a className="primary" href={step.href}>{step.action} <Icon name="arrow"/></a></div></div>
      <div className="map-grid"><BranchMap branches={data.branches.filter(b=>b.active)}/></div></section>
    <ol className="how" aria-label="Cómo funciona">{how.map((h,i)=><li key={h.title}><span className="how-icon"><Icon name={h.icon}/></span><div><strong><b>{i+1}</b>{h.title}</strong><p>{h.text}</p></div></li>)}</ol>
    <div className="metrics">{metrics.map(m=><a className={'metric '+m.tone} key={m.title} href={destination(m.view,branch.branch)}>
      <span className="metric-label">{m.title}</span><span className="metric-icon"><Icon name={m.icon}/></span>
      <strong>{m.value}</strong><small>{m.detail}</small></a>)}</div>
    <div className="overview-grid"><section className="panel"><div className="panel-head"><h2><Icon name="branch"/>Ramas del repositorio</h2><a href={destination('ramas',branch.branch)} aria-label="Explorar ramas"><Icon name="arrow"/></a></div>
      <BranchList branches={data.branches}/></section><section className="panel"><div className="panel-head"><h2><Icon name="radar"/>Collision Radar</h2><a href={destination('radar')} aria-label="Abrir Collision Radar"><Icon name="arrow"/></a></div>
      <Radar data={data} compact/></section></div>
  </>;
}
