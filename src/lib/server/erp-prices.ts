import {gradeIds, type ExportPrices, type GradeId, type PriceSnapshot} from '../price-types';

const erpNames: Record<GradeId,string> = {
  'screenings-1':'Кора Відсів 1',
  'screenings-2':'Кора Відсів 2',
  fine:'Кора Дрібна',
  medium:'Кора Середня',
  coarse:'Кора Крупна',
};

// Read only the five explicitly authorized export prices. Never return raw ERP data.
export function parseExportPrices(payload:unknown):ExportPrices {
  if (!payload || typeof payload !== 'object') throw new Error('invalid_snapshot');
  const {ok,data} = payload as {ok?:unknown; data?:{groups?:unknown}};
  if(ok !== true || !Array.isArray(data?.groups)) throw new Error('invalid_snapshot');
  const items:unknown[]=data.groups.flatMap(group=>group && typeof group==='object' && Array.isArray(group.items)?group.items:[]);
  const prices = {} as ExportPrices;
  for(const id of gradeIds){
    const matches=items.filter((item):item is {name:string;exportPriceEur?:unknown} =>
      !!item && typeof item==='object' && 'name' in item && item.name===erpNames[id]);
    const value=matches.length===1?matches[0].exportPriceEur:null;
    const cents=typeof value==='number'&&Number.isFinite(value)?Math.round(value*100):null;
    prices[id]=cents!==null&&Number.isSafeInteger(cents)&&cents>0&&cents<=100000000?cents:null;
  }
  if(!Object.values(prices).some(v=>v!==null)) throw new Error('no_export_prices');
  return prices;
}

export async function fetchExportPrices(token:string|undefined):Promise<PriceSnapshot>{
  if(!token) throw new Error('missing_erp_key');
  const response=await fetch('https://ukrforestline.vercel.app/api/external/v1/snapshot',{
    method:'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json'},
    redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000),
  });
  if(!response.ok) throw new Error('erp_status_'+response.status);
  const prices=parseExportPrices(await response.json());
  return {updatedAt:new Date().toISOString(),prices};
}
