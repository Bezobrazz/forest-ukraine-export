import type {APIRoute} from 'astro';
import {fetchExportPrices} from '../../lib/server/erp-prices';
import {readBackup,writeBackup} from '../../lib/server/price-backup';
import {createPriceService} from '../../lib/server/resolve-prices';
import {seed} from '../../lib/server/price-seed';

export const prerender = false;
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'};
const resolvePrices=createPriceService({
  fetch:()=>fetchExportPrices(process.env.FOREST_ERP_PRICE_TOKEN),
  read:readBackup,write:writeBackup,seed,
  warn:message=>console.warn(message),
});
export const GET: APIRoute=async()=>{
  try{
    const snapshot=await resolvePrices();
    return new Response(JSON.stringify(snapshot),{status:200,headers});
  }catch{
    // The real dated baseline also covers storage failure at cold start.
    console.error('Export price service unavailable; serving verified baseline');
    return new Response(JSON.stringify({...seed,stale:true,backupSaved:false}),{status:200,headers});
  }
};
