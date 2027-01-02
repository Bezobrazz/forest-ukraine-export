import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {deliverOnce,InquiryLimited,InquiryConflict,type InquiryStore} from '../src/lib/server/inquiry-guard';
import {parseInquiry} from '../src/lib/server/inquiry';
class Store implements InquiryStore{
 map=new Map<string,{data:any;etag:string}>();
 count=0;
 failAcceptedWrite=false;
 async read<T>(p:string){const r=this.map.get(p);return r?structuredClone(r):null;}
 async write<T>(p:string,d:T,previous:{data:T;etag:string}|null,ttl:number){
  const c=this.map.get(p);if((c?.etag??null)!==(previous?.etag??null))throw Error('CAS');
  if(this.failAcceptedWrite&&(d as any).state==='accepted')throw Error('lost store write');
  const next={data:structuredClone(d),etag:String(++this.count)};this.map.set(p,next);return next;
 }
}
async function test(){
const store=new Store(),sent=new Map<string,string>();
const now=Date.parse('2027-01-02T14:00:00Z');
const req=(id=randomUUID(),email='test@example.org',quantity=2400)=>parseInquiry({email,market:'uk',quantities:{fine:quantity},requestId:id,website:''});
let prepares=0,sendCalls=0;
const inquiry=req();
const input={inquiry,ip:'192.0.2.8',secret:'test-secret',store,now,prepare:async()=>JSON.stringify({price:++prepares}),send:async(body:string)=>{sendCalls++;const existing=sent.get(inquiry.requestId);if(existing)assert.equal(existing,body);else sent.set(inquiry.requestId,body);return 'accepted-1';}};
assert.equal(inquiry.rows[0].quantity,2400);
assert.throws(()=>req(randomUUID(),'bad-email'));
assert.throws(()=>req(randomUUID(),'test@example.org',1999));
assert.equal(await deliverOnce(input),'accepted-1');
assert.equal(await deliverOnce(input),'accepted-1');
assert.equal(prepares,1);
assert.equal(sendCalls,1);
assert.equal(sent.size,1);
// Changed input using an existing request ID must be rejected before send.
await assert.rejects(deliverOnce({...input,inquiry:req(inquiry.requestId,'other@example.org')}),InquiryConflict);
// Loss of response after provider accepts: body must remain byte-for-byte stable.
const lost=req();
let lostAttempts=0,lostPrepare=0,original:string|undefined;
const lostInput={...input,inquiry:lost,prepare:async()=>JSON.stringify({price:++lostPrepare}),send:async(body:string)=>{lostAttempts++;if(original!==undefined)assert.equal(body,original);else original=body;if(lostAttempts===1)throw Error('response lost');return 'accepted-2';}};
await assert.rejects(deliverOnce(lostInput));
assert.equal(await deliverOnce(lostInput),'accepted-2');
assert.equal(lostPrepare,1);assert.equal(lostAttempts,2);
// Receipt update failure: replay calls provider with exact bytes.
const third=req();
store.failAcceptedWrite=true;
let thirdBody:string|undefined,thirdPrepares=0;
const thirdInput={...input,inquiry:third,prepare:async()=>String(++thirdPrepares),send:async(body:string)=>{if(thirdBody)assert.equal(body,thirdBody);else thirdBody=body;return 'accepted-3';}};
assert.equal(await deliverOnce(thirdInput),'accepted-3');
store.failAcceptedWrite=false;
assert.equal(await deliverOnce(thirdInput),'accepted-3');
assert.equal(thirdPrepares,1);
// Up to five new requests in an hour; sixth blocked across independent instances.
for(let i=0;i<2;i++)await deliverOnce({...input,inquiry:req(),prepare:async()=>'body',send:async()=>'ok'});
await assert.rejects(deliverOnce({...input,inquiry:req()}),InquiryLimited);
assert.equal(await deliverOnce(input),'accepted-1');
// Accepted receipts contain no raw email or payload.
for(const [key,v] of store.map)if(key.includes('/receipts/')&&v.data.state==='accepted'){assert(!('body' in v.data));assert(!JSON.stringify(v).includes('@'));}
for(const [key,v] of store.map)if(key.includes('/quota/')){assert(!JSON.stringify(v).includes('@'));assert(!JSON.stringify(v).includes('192.0.2.8'));}
console.log('PASS: validation 2400, dedup, exact retry, CAS receipt failure, quota, private metadata');

}
test().catch(e=>{console.error(e);process.exitCode=1;});
