export const products = [
  {id:'screenings-1',name:'Screenings 1',size:'3–5 mm',cm:'0.3–0.5 cm',cents:185,description:'The smallest screened pine bark grade in the export range.'},
  {id:'screenings-2',name:'Screenings 2',size:'5–10 mm',cm:'0.5–1 cm',cents:195,description:'A small, screened pine bark grade between Screenings 1 and Fine.'},
  {id:'fine',name:'Fine',size:'10–30 mm',cm:'1–3 cm',cents:220,description:'A fine pine bark grade for buyers specifying a smaller particle size.',photo:'fine'},
  {id:'medium',name:'Medium',size:'30–60 mm',cm:'3–6 cm',cents:245,description:'A mid-sized pine bark grade for garden retail and landscape supply.'},
  {id:'coarse',name:'Coarse',size:'70–150 mm',cm:'7–15 cm',cents:275,description:'The largest pine bark grade in the catalogue, for buyers looking for a visibly coarse texture.',photo:'coarse'}
] as const;
export const unit = (cents:number) => new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR'}).format(cents/100);

