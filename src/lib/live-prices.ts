import {validateSnapshot,isComplete,kyivDay,type GradeId,type PriceSnapshot,type PriceResponse} from './price-types';
export type {GradeId} from './price-types';
export type PriceState =
 | {kind:'loading'}
 | {kind:'ready';snapshot:PriceResponse;refreshing?:boolean}
 | {kind:'error';lastUpdated:string|null};
let state:PriceState={kind:'loading'};
let pending:Promise<void>|null=null;
let lastKnown:PriceSnapshot|null=null;
let lastAttempt=0;
let started=false;
const domestic=typeof document!=='undefined'&&document.documentElement.lang==='uk';
// Values are minor currency units (копійки or euro cents); caches must never cross markets.
const key=domestic?'forest-domestic-last-prices-v1':'forest-export-last-prices-v1';
const endpoint=domestic?'/api/domestic-prices/':'/api/prices/';
const listeners=new Set<(state:PriceState)=>void>();
const timeFormat=new Intl.DateTimeFormat(domestic?'uk-UA':'en-GB',{timeZone:'Europe/Kyiv',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function formatPriceUpdate(at:string){return timeFormat.format(new Date(at))+(domestic?' (Київ)':' Kyiv time');}
export function subscribePrices(listener:(state:PriceState)=>void){listeners.add(listener);listener(state);return ()=>listeners.delete(listener);}
function publish(next:PriceState){state=next;listeners.forEach(listener=>listener(state));}
function remember(snapshot:PriceSnapshot){
 if(!isComplete(snapshot))return;
 if(!lastKnown||Date.parse(snapshot.updatedAt)>=Date.parse(lastKnown.updatedAt)){
  lastKnown={updatedAt:snapshot.updatedAt,prices:snapshot.prices};
  try{localStorage.setItem(key,JSON.stringify(lastKnown));}catch{}
 }
}
function restore(){
 try{const raw=localStorage.getItem(key);if(raw)remember(validateSnapshot(JSON.parse(raw)));}catch{}
}
function fallback():PriceResponse|null{
 return lastKnown?{...lastKnown,stale:true,backupSaved:false}:null;
}
export function refreshPrices(){
 if(pending)return pending;
 lastAttempt=Date.now();
 const previous=fallback();
 publish(previous?{kind:'ready',snapshot:previous,refreshing:true}:{kind:'loading'});
 pending=(async()=>{
  try{
   const response=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(25000),headers:{Accept:'application/json'}});
   if(!response.ok)throw new Error('price_request_failed');
   const payload=await response.json();
   const snapshot=validateSnapshot(payload);
   if(!isComplete(snapshot))throw new Error('incomplete_prices');
   if(typeof payload.stale!=='boolean')throw new Error('invalid_price_status');
   // If our own server is serving its emergency baseline, a newer verified browser snapshot can be used.
   if(payload.stale&&lastKnown&&Date.parse(lastKnown.updatedAt)>Date.parse(snapshot.updatedAt)){
    publish({kind:'ready',snapshot:{...lastKnown,stale:true,backupSaved:false}});
   }else{
    remember(snapshot);
    publish({kind:'ready',snapshot:{...snapshot,stale:payload.stale,backupSaved:payload.backupSaved===true}});
   }
  }catch{
   const previous=fallback();
   publish(previous?{kind:'ready',snapshot:previous}:{kind:'error',lastUpdated:null});
  }finally{pending=null;}
 })();
 return pending;
}
export function startDailyRefresh(){
 if(started)return;
 started=true;
 restore();
 void refreshPrices();
 const check=()=>{
  if(document.visibilityState!=='visible'||Date.now()-lastAttempt<300000)return;
  if(!lastKnown||kyivDay(lastKnown.updatedAt)!==kyivDay(new Date().toISOString())||state.kind==='error'||(state.kind==='ready'&&state.snapshot.stale))void refreshPrices();
 };
 document.addEventListener('visibilitychange',check);
 window.addEventListener('pageshow',event=>{if(event.persisted)void refreshPrices();});
 window.setInterval(check,60000);
}
