import {gradeIds,type GradeId} from '../price-types';
const productIds:Record<GradeId,number>={'screenings-1':19,'screenings-2':20,fine:21,medium:22,coarse:23};
export type GradeQuantity={grade:GradeId;quantity:number};
export function parseLoad(params:URLSearchParams):GradeQuantity[]{
  const result:GradeQuantity[]=[];
  for(const key of params.keys())if(!gradeIds.includes(key as GradeId)||params.getAll(key).length!==1)throw Error('invalid_load');
  for(const grade of gradeIds){
    const raw=params.get(grade);if(raw===null)continue;
    if(!/^[0-9]{1,5}$/.test(raw))throw Error('invalid_load');
    const quantity=Number(raw);
    if(!Number.isSafeInteger(quantity)||quantity<0||quantity>99999)throw Error('invalid_load');
    if(quantity>0)result.push({grade,quantity});
  }
  if(result.reduce((n,r)=>n+r.quantity,0)<2000)throw Error('minimum_load');
  return result;
}
function validDate(date:unknown):date is string{
 return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date;
}
export function parseEstimate(payload:unknown,productId:number,quantity:number):string|null{
 const obj=payload as {ok?:unknown;data?:{estimate?:{productId?:unknown;quantity?:unknown;etaDate?:unknown}}};
 const e=obj?.data?.estimate;
 if(obj?.ok!==true||!e||e.productId!==productId||e.quantity!==quantity)throw Error('invalid_estimate');
 if(e.etaDate===null)return null;
 if(!validDate(e.etaDate))throw Error('invalid_date');
 return e.etaDate;
}
// The ERP forecast has a separate inventory and production rate per product.
// The entire order can only be ready when every selected product is ready.
export function latestEstimate(dates:(string|null)[]):string|null{
 if(!dates.length||dates.some(date=>date===null))return null;
 return (dates as string[]).sort().at(-1)??null;
}
export async function estimateLoad(token:string|undefined,rows:GradeQuantity[]){
 if(!token)throw Error('missing_erp_key');
 const dates=await Promise.all(rows.map(async({grade,quantity})=>{
   const productId=productIds[grade];
   const url=new URL('https://ukrforestline.vercel.app/api/external/v1/shipments/calendar');
   url.searchParams.set('productId',String(productId));
   url.searchParams.set('quantity',String(quantity));
   const response=await fetch(url,{method:'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json'},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000)});
   if(!response.ok)throw Error('erp_unavailable');
   // Only the date for this hypothetical load leaves the server.
   return parseEstimate(await response.json(),productId,quantity);
 }));
 return {etaDate:latestEstimate(dates),checkedAt:new Date().toISOString()};
}
