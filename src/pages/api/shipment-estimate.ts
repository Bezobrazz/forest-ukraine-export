import type {APIRoute} from 'astro';
import {parseLoad,estimateLoad} from '../../lib/server/shipment-estimate';
export const prerender=false;
const headers={'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Cache-Control':'no-store'};
export const GET:APIRoute=async({url})=>{
 let rows;
 try{rows=parseLoad(url.searchParams);}catch{return new Response(JSON.stringify({invalidLoad:true}),{status:400,headers});}
 try{
  const estimate=await estimateLoad(process.env.FOREST_ERP_PRICE_TOKEN,rows);
  return new Response(JSON.stringify(estimate),{status:200,headers:{...headers,'Cache-Control':'public, max-age=0, s-maxage=60'}});
 }catch{return new Response(JSON.stringify({unavailable:true}),{status:503,headers});}
};
