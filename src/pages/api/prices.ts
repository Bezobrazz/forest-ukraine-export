import type {APIRoute} from 'astro';
import {fetchExportPrices} from '../../lib/server/erp-prices';

export const prerender = false;
const headers = {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
export const GET: APIRoute = async () => {
  try {
    const snapshot = await fetchExportPrices(process.env.FOREST_ERP_PRICE_TOKEN);
    return new Response(JSON.stringify(snapshot),{status:200,headers});
  } catch {
    // Do not emit the upstream body, URL query, credential, or exception to the client.
    console.error('Export price refresh failed');
    return new Response(JSON.stringify({error:'Export prices temporarily unavailable'}),{status:503,headers});
  }
};
