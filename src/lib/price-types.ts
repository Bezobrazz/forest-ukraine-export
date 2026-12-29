export const gradeIds = ['screenings-1','screenings-2','fine','medium','coarse'] as const;
export type GradeId = typeof gradeIds[number];
export type ExportPrices = Record<GradeId, number | null>;
export type PriceSnapshot = { updatedAt: string; prices: ExportPrices };

export type PriceResponse = PriceSnapshot & { stale: boolean; backupSaved: boolean };
export function validateSnapshot(payload:unknown):PriceSnapshot {
  if(!payload||typeof payload!=='object')throw new Error('invalid_prices');
  const {updatedAt,prices}=payload as {updatedAt?:unknown;prices?:Partial<ExportPrices>};
  if(typeof updatedAt!=='string'||!Number.isFinite(Date.parse(updatedAt))||Date.parse(updatedAt)>Date.now()+300000||!prices)throw new Error('invalid_prices');
  const normalized={} as ExportPrices;
  for(const id of gradeIds){
    const value=prices[id];
    normalized[id]=typeof value==='number'&&Number.isSafeInteger(value)&&value>0&&value<=100000000?value:null;
  }
  if(!Object.values(normalized).some(v=>v!==null))throw new Error('missing_prices');
  return {updatedAt,prices:normalized};
}
export function isComplete(snapshot:PriceSnapshot):boolean {
  return gradeIds.every(id=>snapshot.prices[id]!==null);
}
export function samePrices(a:PriceSnapshot,b:PriceSnapshot):boolean {
  return gradeIds.every(id=>a.prices[id]===b.prices[id]);
}
export const kyivDay = (iso:string) => new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(iso));
