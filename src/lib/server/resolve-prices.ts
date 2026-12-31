import {isComplete,samePrices,kyivDay,type PriceSnapshot,type PriceResponse} from '../price-types';
import type {SavedPrices} from './price-backup';

type Source = {fetch:()=>Promise<PriceSnapshot>;read:()=>Promise<SavedPrices|null>;write:(snapshot:PriceSnapshot,previous:SavedPrices|null)=>Promise<SavedPrices>;seed:PriceSnapshot|null;warn:(message:string)=>void};
const time=(snapshot:PriceSnapshot)=>Date.parse(snapshot.updatedAt);
export function createPriceService(source:Source){
  let persisted:SavedPrices|null=null;
  let lastKnown=source.seed;
  const remember=(snapshot:PriceSnapshot)=>{if(!lastKnown||time(snapshot)>=time(lastKnown))lastKnown=snapshot;};
  const acceptSaved=(saved:SavedPrices|null)=>{if(saved){persisted=saved;remember(saved.snapshot);}};
  const storedToday=(a:PriceSnapshot,b:PriceSnapshot)=>kyivDay(a.updatedAt)===kyivDay(b.updatedAt)&&samePrices(a,b);
  return async ():Promise<PriceResponse>=>{
    let fresh:PriceSnapshot;
    try{
      fresh=await source.fetch();
      // A partial or ambiguous snapshot must not replace the last complete price list.
      if(!isComplete(fresh))throw new Error('incomplete_erp_prices');
    }catch{
      source.warn('ERP price refresh failed; attempting last known complete prices');
      try{acceptSaved(await source.read());}catch{source.warn('Price backup read failed');}
      if(!lastKnown)throw new Error('no_verified_prices');
      return {...lastKnown,stale:true,backupSaved:!!persisted&&time(persisted.snapshot)===time(lastKnown)};
    }
    // One durable write per Kyiv day or actual price change, not for every visitor.
    // Read across instances before deciding to avoid overwriting newer prices.
    // Unchanged values retain the saved snapshot's date/time.
    try{
      for(let attempt=0;attempt<2;attempt++){
        const current=await source.read();
        acceptSaved(current);
        if(current&&(time(current.snapshot)>=time(fresh)||storedToday(current.snapshot,fresh))){
          return {...current.snapshot,stale:false,backupSaved:true};
        }
        try{
          const saved=await source.write(fresh,current);
          acceptSaved(saved);
          return {...saved.snapshot,stale:false,backupSaved:true};
        }catch(error){if(attempt===1)throw error;}
      }
    }catch{source.warn('Price backup write failed; live ERP prices remain available');}
    remember(fresh);
    return {...fresh,stale:false,backupSaved:false};
  };
}
