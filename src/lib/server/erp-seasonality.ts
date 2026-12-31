const barkIds=new Set([19,20,21,22,23]);
export type Level=0|1|2|3|4|null;
export type Seasonality={from:string;to:string;updatedAt:string;months:{month:number;level:Level;source:"history"|"guide"}[]};
const kyivDate=(d:Date)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
const iso=(d:Date)=>d.toISOString().slice(0,10);
export function historyWindow(now:Date){
  const [year,month]=kyivDate(now).split('-').map(Number);
  // Only full months: avoid comparing a partial current month with complete months.
  return {from:iso(new Date(Date.UTC(year-1,month-1,1))),to:iso(new Date(Date.UTC(year,month-1,0)))};
}
export function summarizeHistory(payload:unknown,now:Date):Seasonality{
  const {from,to}=historyWindow(now);
  const obj=payload as {ok?:unknown;data?:{period?:{from?:unknown;to?:unknown};days?:unknown}};
  if(obj?.ok!==true||obj.data?.period?.from!==from||obj.data?.period?.to!==to||!Array.isArray(obj.data.days))throw Error('invalid_history');
  const totals:Array<number|null>=Array(12).fill(null);
  for(const day of obj.data.days){
    if(typeof day?.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day.date)||day.date<from||day.date>to||!Array.isArray(day.products))throw Error('invalid_day');
    const month=Number(day.date.slice(5,7))-1;
    if(month<0||month>11)throw Error('invalid_month');
    for(const row of day.products){
      if(!barkIds.has(row?.productId))continue;
      const qty=row.quantity;
      if(typeof qty!=='number'||!Number.isSafeInteger(qty)||qty<0)throw Error('invalid_quantity');
      totals[month]=(totals[month]??0)+qty;
    }
  }
  const max=Math.max(0,...totals.map(n=>n??0));
  // Owner-supplied qualitative seasonal guidance, used only where records are absent.
  const guide:Record<number,Level>={1:0,2:2,3:3,4:3,12:0};
  return {from,to,updatedAt:now.toISOString(),months:totals.map((n,i)=>({month:i+1,level:n===null?(guide[i+1]??0):n===0||max===0?0:Math.min(4,Math.ceil(5*n/max)-1) as Level,source:n===null?"guide":"history"}))};
}
export async function fetchSeasonality(token:string|undefined,now=new Date()):Promise<Seasonality>{
  if(!token)throw Error('missing_erp_key');
  const {from,to}=historyWindow(now);
  const url=new URL('https://ukrforestline.vercel.app/api/external/v1/shipments/history');
  url.searchParams.set('from',from);url.searchParams.set('to',to);
  const response=await fetch(url,{method:'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json'},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error('erp_status');
  // Expose only qualitative categories, never quantities, orders, names or ERP credentials.
  return summarizeHistory(await response.json(),now);
}
