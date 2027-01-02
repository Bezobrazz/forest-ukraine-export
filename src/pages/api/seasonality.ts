import type {APIRoute} from 'astro';
import {fetchSeasonality} from '../../lib/server/erp-seasonality';
export const prerender=false;
const headers={'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'};
export const GET:APIRoute=async()=>{
  try{
    const data=await fetchSeasonality(process.env.FOREST_ERP_PRICE_TOKEN);
    return new Response(JSON.stringify(data),{status:200,headers:{...headers,'Cache-Control':'public, max-age=0, s-maxage=3600, stale-while-revalidate=600'}});
  }catch{
    return new Response(JSON.stringify({unavailable:true}),{status:503,headers:{...headers,'Cache-Control':'no-store'}});
  }
};
