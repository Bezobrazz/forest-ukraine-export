import {get,put} from '@vercel/blob';
import {validateSnapshot,isComplete,type PriceSnapshot} from '../price-types';

const exportPath='forest-export-last-successful-prices.json';
export type SavedPrices = {snapshot:PriceSnapshot;etag:string};
export async function readBackup(path=exportPath):Promise<SavedPrices|null>{
  const result=await get(path,{access:'private',useCache:false,abortSignal:AbortSignal.timeout(3500)});
  if(!result)return null;
  if(result.statusCode!==200||!result.stream)throw new Error('backup_unavailable');
  // Bounded small JSON from our own private store; never expose the storage credential.
  const snapshot=validateSnapshot(await new Response(result.stream).json());
  if(!isComplete(snapshot))throw new Error('invalid_backup');
  return {snapshot,etag:result.blob.etag};
}
export async function writeBackup(snapshot:PriceSnapshot, previous:SavedPrices|null,path=exportPath):Promise<SavedPrices> {
  if(!isComplete(snapshot))throw new Error('incomplete_backup');
  const result=await put(path,JSON.stringify(snapshot),{
    access:'private',contentType:'application/json',addRandomSuffix:false,
    ...(previous?{ifMatch:previous.etag}:{allowOverwrite:false}),
    abortSignal:AbortSignal.timeout(3500)
  });
  return {snapshot,etag:result.etag};
}
