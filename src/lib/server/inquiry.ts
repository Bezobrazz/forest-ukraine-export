import {parseLoad,estimateLoad,type GradeQuantity} from './shipment-estimate';
import {fetchDomesticPrices,fetchExportPrices} from './erp-prices';
import {readBackup} from './price-backup';
import type {PriceSnapshot,GradeId} from '../price-types';
const names:Record<GradeId,string>={'screenings-1':'Відсів 1','screenings-2':'Відсів 2',fine:'Дрібна',medium:'Середня',coarse:'Крупна'};
export type Inquiry={email:string;market:'uk'|'en';rows:GradeQuantity[];requestId:string};
export function parseInquiry(value:unknown):Inquiry{
 if(!value||typeof value!=='object')throw Error('invalid');
 const v=value as {email?:unknown;market?:unknown;quantities?:unknown;requestId?:unknown;website?:unknown};
 if(typeof v.email!=='string'||v.email.length>254||!/^[A-Za-z0-9.!#$%&'*+/=?^_{}|~-]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/.test(v.email.trim()))throw Error('email');
 if(v.market!=='uk'&&v.market!=='en')throw Error('market');
 if(typeof v.requestId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v.requestId))throw Error('request');
 if(v.website!==undefined&&v.website!=='')throw Error('spam');
 if(!v.quantities||typeof v.quantities!=='object'||Array.isArray(v.quantities))throw Error('quantities');
 const params=new URLSearchParams();
 for(const [grade,quantity] of Object.entries(v.quantities)){
  if(typeof quantity!=='number'||!Number.isSafeInteger(quantity))throw Error('quantity');
  params.set(grade,String(quantity));
 }
 return {email:v.email.trim(),market:v.market,requestId:v.requestId,rows:parseLoad(params)};
}
export function composeInquiry(inquiry:Inquiry,pricing:PriceSnapshot|null,stale:boolean,etaDate:string|null){
 const currency=inquiry.market==='uk'?'UAH':'EUR';
 const unit=(cents:number)=>new Intl.NumberFormat('uk-UA',{style:'currency',currency}).format(cents/100);
 let total=0,allPrices=true;
 const bags=inquiry.rows.reduce((sum,line)=>sum+line.quantity,0);
 const lines=inquiry.rows.map(({grade,quantity})=>{
   const cents=pricing?.prices[grade]??null;
   if(cents===null){allPrices=false;return names[grade]+': '+quantity+' мішків · ціну уточнити';}
   total+=cents*quantity;return names[grade]+': '+quantity+' мішків × '+unit(cents)+' = '+unit(cents*quantity);
 });
 return [
  'Нова заявка з Pine Bark Ukraine',
  'Ринок: '+(inquiry.market==='uk'?'Україна':'Експорт'),
  'Email клієнта: '+inquiry.email,
  'ID заявки: '+inquiry.requestId,'',
  ...lines,'','Усього: '+bags+' мішків.',
  'Орієнтовна вартість зі складу: '+(allPrices?unit(total):'потребує уточнення')+' (без доставки).',
  ...(pricing?['Ціни від '+pricing.updatedAt.slice(0,10)+(stale?' · резервні ціни, потребують погодження':'')]:['Актуальні ціни недоступні, необхідне уточнення.']),
  'Орієнтовне відвантаження: '+(etaDate??'уточнити')+'; дата не зарезервована.',
  ...(inquiry.market==='en'&&inquiry.rows.some(x=>x.quantity*5>bags*3)?['Увага: одна фракція перевищує 60% партії. Погодити склад.']:[]),'',
  'Натисніть «Відповісти», щоб зв’язатися з клієнтом.'
 ].join('\n');
}
async function priceFor(inquiry:Inquiry,token:string|undefined):Promise<{snapshot:PriceSnapshot|null;stale:boolean}>{
 try{return {snapshot:await (inquiry.market==='uk'?fetchDomesticPrices(token):fetchExportPrices(token)),stale:false};}
 catch{
  try{const path=inquiry.market==='uk'?(process.env.VERCEL_ENV==='preview'?'forest-domestic-preview-last-successful-prices.json':'forest-domestic-last-successful-prices.json'):undefined;
   return {snapshot:(await readBackup(path))?.snapshot??null,stale:true};
  }catch{return {snapshot:null,stale:true};}
 }
}
export async function prepareInquiry(inquiry:Inquiry,config:{from:string;to:string;erpKey?:string}){
 const [pricing,forecast]=await Promise.all([priceFor(inquiry,config.erpKey),estimateLoad(config.erpKey,inquiry.rows).catch(()=>null)]);
 const body={from:config.from,to:[config.to],reply_to:inquiry.email,subject:'Нова заявка на поставку кори · '+inquiry.requestId.slice(0,8),text:composeInquiry(inquiry,pricing.snapshot,pricing.stale,forecast?.etaDate??null)};
 return JSON.stringify(body);
}
export async function sendPreparedInquiry(inquiry:Inquiry,config:{apiKey:string},body:string,send=fetch){
 const response=await send('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+config.apiKey,'Content-Type':'application/json','Idempotency-Key':'pinebark-inquiry/'+inquiry.requestId},body,redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('mail_provider_unavailable');
 const result=await response.json();
 if(typeof result?.id!=='string'||!result.id)throw Error('mail_provider_missing_id');
 return result.id;
}
