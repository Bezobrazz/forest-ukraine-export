import type {APIRoute} from 'astro';
import {parseInquiry,sendInquiry} from '../../lib/server/inquiry';
export const prerender=false;
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'};
const respond=(data:unknown,status:number)=>new Response(JSON.stringify(data),{status,headers});
// Local-instance throttle is supplemental; deploy with a durable edge rate limit before production.
const attempts=new Map<string,{count:number;expires:number}>();
function allow(ip:string){
 const now=Date.now();
 if(attempts.size>2000)for(const [k,v] of attempts)if(v.expires<=now)attempts.delete(k);
 if(attempts.size>2000&&!attempts.has(ip))return false;
 let state=attempts.get(ip);
 if(!state||state.expires<=now){state={count:0,expires:now+600000};attempts.set(ip,state);}
 return ++state.count<=5;
}
export const POST:APIRoute=async({request,url})=>{
 if(request.headers.get('origin')!==url.origin)return respond({error:'origin'},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return respond({error:'content_type'},415);
 if(Number(request.headers.get('content-length')??0)>4096)return respond({error:'too_large'},413);
 let inquiry;
 try{const text=await request.text();if(text.length>4096)return respond({error:'too_large'},413);inquiry=parseInquiry(JSON.parse(text));}
 catch{return respond({error:'invalid_inquiry'},400);}
 const apiKey=process.env.RESEND_API_KEY,from=process.env.INQUIRY_FROM_EMAIL;
 const to=process.env.INQUIRY_TO_EMAIL??'sales@forest.kh.ua';
 if(!apiKey||!from)return respond({error:'mail_not_configured'},503);
 const ip=request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()??'local';
 if(!allow(ip))return respond({error:'rate_limited'},429);
 try{
  const id=await sendInquiry(inquiry,{apiKey,from,to,erpKey:process.env.FOREST_ERP_PRICE_TOKEN});
  return respond({accepted:true,reference:id},200);
 }catch{return respond({error:'delivery_not_confirmed'},503);}
};
