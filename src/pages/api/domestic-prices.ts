import type {APIRoute} from 'astro';
import {fetchDomesticPrices} from '../../lib/server/erp-prices';
import {readBackup,writeBackup} from '../../lib/server/price-backup';
import {createPriceService} from '../../lib/server/resolve-prices';

export const prerender=false;
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'};
const backupPath=process.env.VERCEL_ENV==='preview'?'forest-domestic-preview-last-successful-prices.json':'forest-domestic-last-successful-prices.json';
const resolvePrices=createPriceService({
  fetch:()=>fetchDomesticPrices(process.env.FOREST_ERP_PRICE_TOKEN),
  read:()=>readBackup(backupPath),
  write:(snapshot,previous)=>writeBackup(snapshot,previous,backupPath),
  seed:null,
  warn:message=>console.warn(message),
});
export const GET:APIRoute=async()=>{
  try {
    return new Response(JSON.stringify(await resolvePrices()),{status:200,headers});
  }catch {
    // Never borrow the export baseline or invent a date/amount before the first successful domestic update.
    return new Response(JSON.stringify({error:'domestic_prices_unavailable'}),{status:503,headers});
  }
};
