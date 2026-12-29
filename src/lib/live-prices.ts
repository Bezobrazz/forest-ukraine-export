import {gradeIds,type GradeId,type PriceSnapshot,type ExportPrices} from './price-types';
export type {GradeId} from './price-types';
export type PriceState =
 | {kind:'loading'}
 | {kind:'ready';snapshot:PriceSnapshot}
 | {kind:'error';lastUpdated:string|null};
let state:PriceState={kind:'loading'};
let pending:Promise<void>|null=null;
let lastUpdated:string|null=null;
let lastAttempt=0;
let started=false;
const listeners=new Set<(state:PriceState)=>void>();
const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'});
const timeFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Kyiv',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function formatPriceUpdate(at:string){return timeFormat.format(new Date(at))+' Kyiv time';}
export function subscribePrices(listener:(state:PriceState)=>void){listeners.add(listener);listener(state);return ()=>listeners.delete(listener);}
function publish(next:PriceState){state=next;listeners.forEach(listener=>listener(state));}
function validate(payload:unknown):PriceSnapshot{
 if(!payload||typeof payload!=='object') throw new Error('invalid_prices');
 const {updatedAt,prices}=payload as {updatedAt?:unknown;prices?:Partial<ExportPrices>};
 if(typeof updatedAt!=='string'||!Number.isFinite(Date.parse(updatedAt))||!prices) throw new Error('invalid_prices');
 const normalized={} as ExportPrices;
 for(const id of gradeIds){
   const p=prices[id];
   normalized[id]=typeof p==='number'&&Number.isSafeInteger(p)&&p>0?p:null;
 }
 if(!Object.values(normalized).some(v=>v!==null)) throw new Error('no_prices');
 return {updatedAt,prices:normalized};
}
export function refreshPrices(){
 if(pending)return pending;
 lastAttempt=Date.now();
 publish({kind:'loading'});
 pending=(async()=>{
  try {
   const response=await fetch('/api/prices/',{cache:'no-store',signal:AbortSignal.timeout(15000),headers:{Accept:'application/json'}});
   if(!response.ok)throw new Error('price_request_failed');
   const snapshot=validate(await response.json());
   lastUpdated=snapshot.updatedAt;
   publish({kind:'ready',snapshot});
  } catch {
   publish({kind:'error',lastUpdated});
  } finally {pending=null;}
 })();
 return pending;
}
export function startDailyRefresh(){
 if(started)return;
 started=true;
 void refreshPrices();
 const check=()=>{
  if(document.visibilityState!=='visible'||Date.now()-lastAttempt<300000)return;
  if(!lastUpdated||dayFormat.format(new Date(lastUpdated))!==dayFormat.format(new Date())||state.kind==='error')void refreshPrices();
 };
 document.addEventListener('visibilitychange',check);
 window.addEventListener('pageshow',event=>{if(event.persisted)void refreshPrices();});
 window.setInterval(check,60000);
}
