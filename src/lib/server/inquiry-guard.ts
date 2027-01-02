import {createHmac} from 'node:crypto';
import {get,put} from '@vercel/blob';
import type {Inquiry} from './inquiry';

type Versioned<T> = {data:T;etag:string};
export interface InquiryStore {
 read<T>(path:string):Promise<Versioned<T>|null>;
 write<T>(path:string,data:T,previous:Versioned<T>|null,ttlDays:number):Promise<Versioned<T>>;
}
export const privateStore:InquiryStore={
 async read<T>(path:string){
  const r=await get(path,{access:'private',useCache:false,abortSignal:AbortSignal.timeout(5000)});
  if(!r)return null;
  if(r.statusCode!==200||!r.stream)throw Error('storage_unavailable');
  return {data:await new Response(r.stream).json() as T,etag:r.blob.etag};
 },
 async write<T>(path:string,data:T,previous:Versioned<T>|null,ttlDays:number){
  const r=await put(path,JSON.stringify(data),{access:'private',contentType:'application/json',addRandomSuffix:false,
   ...(previous?{ifMatch:previous.etag}:{allowOverwrite:false}),ttlDays,abortSignal:AbortSignal.timeout(5000)});
  return {data,etag:r.etag};
 }
};
export class InquiryLimited extends Error{}
export class InquiryConflict extends Error{}
type QuotaEntry={id:string,ip:string,email:string,at:number};
type Quota={entries:QuotaEntry[]};
type Pending={state:'pending';digest:string;created:number;body:string};
type Accepted={state:'accepted';digest:string;created:number;reference:string};
type Receipt=Pending|Accepted;
const HOUR=60*60*1000, DAY=24*HOUR;
const hash=(secret:string,value:string)=>createHmac('sha256',secret).update(value).digest('hex');
const prefix='inquiry-guard-v1/';
const fingerprint=(inq:Inquiry,secret:string)=>hash(secret,JSON.stringify({email:inq.email,market:inq.market,rows:inq.rows}));

// One private CAS-protected monthly record, with a bounded global mailbox
// budget and per-IP / email windows. No raw email, IP or request content here.
async function reserve(store:InquiryStore,inq:Inquiry,ip:string,secret:string,now:number){
 const path=prefix+'quota/'+new Date(now).toISOString().slice(0,7)+'.json';
 const id=hash(secret,'request:'+inq.requestId);
 const ipHash=hash(secret,'ip:'+ip),emailHash=hash(secret,'email:'+inq.email.toLowerCase());
 for(let i=0;i<5;i++){
  const current=await store.read<Quota>(path);
  const entries=current?.data.entries??[];
  if(entries.some(x=>x.id===id))return;
  const day=new Date(now).toISOString().slice(0,10);
  if(entries.length>=250||
     entries.filter(x=>new Date(x.at).toISOString().slice(0,10)===day).length>=30||
     entries.filter(x=>x.at>now-HOUR&&x.ip===ipHash).length>=5||
     entries.filter(x=>x.at>now-HOUR&&x.email===emailHash).length>=5)throw new InquiryLimited();
  try{await store.write(path,{entries:[...entries,{id,ip:ipHash,email:emailHash,at:now}]},current,35);return;}
  catch{if(i===4)throw Error('quota_unavailable');}
 }
 throw Error('quota_unavailable');
}

/** Persist the exact provider payload before sending. Resend's 24h
 * idempotency window covers lost responses and concurrent retries. Accepted
 * records no longer retain email or body; bounded TTL removes receipts. */
export async function deliverOnce(opts:{inquiry:Inquiry;ip:string;secret:string;store?:InquiryStore;prepare:()=>Promise<string>;send:(body:string)=>Promise<string>;now?:number}):Promise<string>{
 const {inquiry,ip,secret,prepare,send}=opts;
 const store=opts.store??privateStore,now=opts.now??Date.now();
 const digest=fingerprint(inquiry,secret);
 const path=prefix+'receipts/'+hash(secret,'request:'+inquiry.requestId)+'.json';
 let receipt=await store.read<Receipt>(path);
 if(!receipt){
  await reserve(store,inquiry,ip,secret,now);
  const pending:Pending={state:'pending',digest,created:now,body:await prepare()};
  try{receipt=await store.write<Receipt>(path,pending,null,2);}
  catch{receipt=await store.read<Receipt>(path);if(!receipt)throw Error('receipt_unavailable');}
 }
 if(receipt.data.digest!==digest)throw new InquiryConflict();
 if(receipt.data.state==='accepted')return receipt.data.reference;
 if(receipt.data.state!=='pending'||typeof receipt.data.body!=='string')throw Error('receipt_invalid');
 // Keep well within the provider's 24-hour idempotency guarantee.
 if(now-receipt.data.created>=23*HOUR)throw new InquiryConflict();
 const reference=await send(receipt.data.body);
 // A lost response during this write is harmless: the exact pending body
 // can be retried with the same provider key, or the accepted receipt read.
 try{await store.write<Receipt>(path,{state:'accepted',digest,created:receipt.data.created,reference},receipt,2);}
 catch{/* Provider already accepted this request; do not invent a failure. */}
 return reference;
}
