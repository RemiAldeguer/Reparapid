import type {Store} from './domain';

const DAY=86400000;
export type MarketingPeriod=30|90;
export function marketingMetrics(data:Pick<Store,'repairs'|'consoles'>,days:MarketingPeriod,now=Date.now()){
 const today=new Date(now).toISOString().slice(0,10),startMs=Date.parse(today+'T00:00:00Z')-(days-1)*DAY;
 const dated=data.repairs.filter(r=>Boolean(r.publicRequestId)).map(r=>({repair:r,time:Date.parse(r.createdAt)})).filter(r=>Number.isFinite(r.time)&&r.time<=now);
 const current=dated.filter(r=>r.time>=startMs),previous=dated.filter(r=>r.time>=startMs-days*DAY&&r.time<startMs).length;
 const proposed=current.filter(r=>r.repair.proposal?.kind==='repair').length,accepted=current.filter(r=>r.repair.proposal?.kind==='repair'&&r.repair.proposal.decision==='repair').length;
 const models=new Map<string,number>(),consoleNames=new Map(data.consoles.map(c=>[c.id,c.model]));
 for(const {repair} of current){const model=consoleNames.get(repair.consoleId)||'Modèle non renseigné';models.set(model,(models.get(model)||0)+1);}
 const trend=Array.from({length:Math.ceil(days/7)},(_,i)=>{const a=startMs+i*7*DAY,b=Math.min(startMs+(i+1)*7*DAY,startMs+days*DAY);return{start:new Date(a).toISOString().slice(0,10),end:new Date(b-DAY).toISOString().slice(0,10),count:current.filter(r=>r.time>=a&&r.time<b).length};});
 return{start:new Date(startMs).toISOString().slice(0,10),end:today,total:current.length,previous,changePercent:previous?Math.round((current.length-previous)*100/previous):null,
  waitingShipment:current.filter(r=>r.repair.stage==='attente-envoi').length,proposed,accepted,acceptancePercent:proposed?Math.round(accepted*100/proposed):null,
  models:[...models].map(([model,count])=>({model,count})).sort((a,b)=>b.count-a.count||a.model.localeCompare(b.model,'fr')),trend};
}
