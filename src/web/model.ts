export type Evidence = { id:string; path:string; excerpt:string; url:string; status?:string };
export type Branch = { base:string; mergeBase:string; branch:string; owner:string; head:string; url:string; active:boolean; paths:string[]; omittedPaths?:string[];
  evidence:Evidence[]; omitted:number; shortened:number; githubFileLimit:boolean; commitsPartial:boolean;
  commits:{title:string;url:string}[] };
export type Claim = {texto:string;ids:string[]};
export type Coverage = {omitted:number;omittedPaths:string[];shortened:number;githubFileLimit:boolean;commitsPartial:boolean};
export type Relay = { resolved?:string; id:string; branch:string; sender:string; recipient:string; state:string; note:string; reason:string;
  stale:boolean; invalid?:boolean; coverage?:Coverage; model?:string; latencyMs?:number; fromCache:boolean; generatedAt:string; created:string; head:string; evidence:Evidence[];
  handoff:{hechos:Claim[];inferencias:Claim[];desconocidos:string[];pasosSugeridos:string[]} };
export type Data = { actor:string; repo:string; people:string[]; branches:Branch[]; handoffs:Relay[]; checkedAt:number; fallback:boolean;
  collisions:{path:string; branches:string[]; urls:string[]}[] };
export type CommitFile = {path:string;status:string;additions:number;deletions:number;patch?:string;truncated?:boolean;hidden?:string};
export type CommitDetail = {sha:string;title:string;message:string;author:string;date:string|null;parents:string[];branch:string;
  stats:{additions:number;deletions:number};files:CommitFile[];filesPartial:boolean;url:string};
export const shaOf=(url:string)=>url.split('/').at(-1)??'';
export const labels:Record<string,string>={PENDING:'Pendiente',ACCEPTED:'Aceptado',CORRECTION_REQUESTED:'Corrección solicitada',SUPERSEDED:'Sustituido'};
export async function request(path:string, values?:unknown) {
  const response = await fetch('/api/' + path, values === undefined ? {} :
    {method:'POST',headers:{'Content-Type':'application/json'}, body:JSON.stringify(values)});
  const result = await response.json().catch(()=>null);
  if (!result || typeof result !== 'object') throw Error('El servidor no pudo devolver los datos de la demo. Intenta actualizar.');
  if (!response.ok) throw Error(result.error || 'El servidor no pudo completar la solicitud.');
  return result;
}
