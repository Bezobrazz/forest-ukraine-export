import {gradeIds, type ExportPrices, type GradeId, type PriceSnapshot} from '../price-types';

const erpNames: Record<GradeId,string> = {
  'screenings-1':'Кора Відсів 1',
  'screenings-2':'Кора Відсів 2',
  fine:'Кора Дрібна',
  medium:'Кора Середня',
  coarse:'Кора Крупна',
};

// Read only the five authorized selling prices for the requested market.
export function parsePrices(payload:unknown,field:'exportPriceEur'|'domesticPriceUah'):ExportPrices {
  if (!payload || typeof payload !== 'object') throw new Error('invalid_snapshot');
  const {ok,data} = payload as {ok?:unknown; data?:{groups?:unknown}};
  if(ok !== true || !Array.isArray(data?.groups)) throw new Error('invalid_snapshot');
  const items:unknown[]=data.groups.flatMap(group=>group && typeof group==='object' && Array.isArray(group.items)?group.items:[]);
  const prices = {} as ExportPrices;
  for(const id of gradeIds){
    const matches=items.filter((item):item is {name:string;exportPriceEur?:unknown;domesticPriceUah?:unknown} =>
      !!item && typeof item==='object' && 'name' in item && item.name===erpNames[id]);
    const value=matches.length===1?matches[0][field]:null;
    const cents=typeof value==='number'&&Number.isFinite(value)?Math.round(value*100):null;
    prices[id]=cents!==null&&Number.isSafeInteger(cents)&&cents>0&&cents<=100000000?cents:null;
  }
  if(!Object.values(prices).some(v=>v!==null)) throw new Error('no_market_prices');
  return prices;
}

export const parseExportPrices=(payload:unknown)=>parsePrices(payload,'exportPriceEur');
export const parseDomesticPrices=(payload:unknown)=>parsePrices(payload,'domesticPriceUah');

async function fetchMarketPrices(token:string|undefined,field:'exportPriceEur'|'domesticPriceUah'):Promise<PriceSnapshot>{
  if(!token) throw new Error('missing_erp_key');
  const response=await fetch('https://ukrforestline.vercel.app/api/external/v1/snapshot',{
    method:'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json'},
    redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000),
  });
  if(!response.ok) throw new Error('erp_status_'+response.status);
  const prices=parsePrices(await response.json(),field);
  return {updatedAt:new Date().toISOString(),prices};
}

export const fetchExportPrices=(token:string|undefined)=>fetchMarketPrices(token,'exportPriceEur');
export const fetchDomesticPrices=(token:string|undefined)=>fetchMarketPrices(token,'domesticPriceUah');
