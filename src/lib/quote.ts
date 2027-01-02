export function quote(rows:{id:string; bags:number; cents:number}[]) {
 const bags=rows.reduce((a,b)=>a+b.bags,0);
 const cents=rows.reduce((a,b)=>a+b.bags*b.cents,0);
 const over=rows.filter(r=>r.bags*5>bags*3).map(r=>r.id);
 return {bags,cents,over};
}

