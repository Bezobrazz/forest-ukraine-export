import {products} from './catalog';
const translations = [
 ['Відсів 1','0,3–0,5 см','Найдрібніша фракція просіяної соснової кори.'],
 ['Відсів 2','0,5–1 см','Дрібний відсів соснової кори, проміжний між відсівом 1 та дрібною фракцією.'],
 ['Дрібна','1–3 см','Дрібна соснова кора для покупців, яким потрібна менша фракція.'],
 ['Середня','3–6 см','Соснова кора середньої фракції для садівництва та ландшафтного озеленення.'],
 ['Крупна','7–15 см','Найкрупніша фракція кори з виразною фактурою.'],
];
export const productsUk=products.map((p,i)=>({...p,name:translations[i][0],size:translations[i][1],cm:translations[i][1],description:translations[i][2]}));
export const unitUah=(minor:number)=>new Intl.NumberFormat('uk-UA',{style:'currency',currency:'UAH',minimumFractionDigits:0,maximumFractionDigits:2}).format(minor/100);
