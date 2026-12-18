import Papa from 'papaparse';
import {categories,validDate,localDate} from './domain.js';

/** Accept YYYY-MM-DD or common US M/D/YYYY from Stride/Sheets. */
export function normalizeImportDate(v){
  const s=String(v||'').trim();
  if(validDate(s))return s;
  if(/^\d{4}-\d{2}-\d{2}/.test(s)){const d=s.slice(0,10);return validDate(d)?d:null;}
  const mdy=s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if(mdy){
    let y=Number(mdy[3]);if(y<100)y+=2000;
    const d=`${y}-${String(Number(mdy[1])).padStart(2,'0')}-${String(Number(mdy[2])).padStart(2,'0')}`;
    return validDate(d)?d:null;
  }
  const t=Date.parse(s);if(!Number.isNaN(t)){const d=localDate(new Date(t));return validDate(d)?d:null;}
  return null;
}

/** Match numeric mileage, optional grouped thousands and recognized distance units. */
export function parseMilesCell(v){
  const s=String(v??'').trim().toLowerCase();
  const match=s.match(/^(-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|-?\.\d+)\s*(mi|miles?|km|kilometers?|kilometres?)?$/);
  if(!match)return NaN;
  const n=Number(match[1].replace(/,/g,''));
  if(!Number.isFinite(n))return NaN;
  return match[2]?.startsWith('k')?+(n*0.621371).toFixed(2):+n.toFixed(2);
}

/** Potential duplicate only; the user can approve legitimate repeated drives. */
export function countImportDuplicates(forms,existing){
  const signature=t=>JSON.stringify([t.date,...[t.from,t.to,t.category,t.entity].map(v=>String(v??'').trim().toLowerCase()),Number(t.miles).toFixed(2)]);
  const seen=new Set(existing.map(signature));let count=0;
  for(const form of forms){const key=signature(form);if(seen.has(key))count++;seen.add(key);}
  return count;
}

/** Map Stride job names and free-text into MileVault categories. */
export function mapImportCategory(raw){
  if(!raw)return null;
  const s=String(raw).trim().toLowerCase();
  const hit=categories.find(c=>c.toLowerCase()===s);
  if(hit)return hit;
  if(/personal|commute|home/.test(s))return 'Personal';
  if(/medical|health|doctor|dental/.test(s))return 'Medical';
  if(/charity|volunteer|non-?profit|church/.test(s))return 'Charity';
  if(/moving|relocation|u-?haul/.test(s))return 'Moving';
  // Stride jobs (Delivery, Rideshare, etc.) count as Business for tax logging
  if(/business|work|job|delivery|rideshare|uber|lyft|doordash|instacart|gig|client|pharmacy|logistics/.test(s))return 'Business';
  return null;
}

export function parseTrips(text){
 const cleaned=String(text||'').trim().replace(/^```(?:csv|tsv|text)?\s*/i,'').replace(/\s*```$/i,'');
 const {data,errors,meta}=Papa.parse(cleaned,{header:true,skipEmptyLines:'greedy',transformHeader:h=>h.replace(/^\uFEFF/,'').trim().toLowerCase(),delimitersToGuess:[',','\t']});
 if(errors.length)throw Error(errors[0].message);
 if(!data.length)throw Error('No trips found.');
 const headers=(meta.fields||[]).map(h=>String(h).toLowerCase());
 const looksStride=/job category|record type/.test(headers.join(' | '))||headers.includes('distance')&&!headers.includes('from');
 return data.map((r,i)=>{
  const get=(...keys)=>String(keys.map(k=>r[k]).find(v=>v!==undefined&&v!==null&&String(v).trim()!=='')??'').trim();
  const date=normalizeImportDate(get('date','day'));
  const miles=parseMilesCell(get('miles','mile','distance','dist'));
  const raw=get('category','type','job category','job');
  const record=get('record type','tracking type');
  const notes=get('notes','note','comment');
  let category=mapImportCategory(raw);
  if(!category&&!raw)category='Personal'; // Never assume an unclassified trip is deductible.
  let from=get('from','start','origin','start location','start address');
  let to=get('to','end','destination','end location','end address','dest');
  // Stride mileage CSV usually has no addresses — keep miles + job, placeholders for From/To
  if(!from&&!to&&looksStride){
   from=raw?`${raw} trip`:'Imported trip';
   to=record?`Stride (${record})`:'Stride export';
  }
  const purpose=get('purpose','reason')||(raw?`${raw}${record?' · '+record:''}`:'')||notes||'Imported trip';
  if(!date||!Number.isFinite(miles)||miles<=0||!category)throw Error(`Row ${i+2}: valid date, positive miles and known category required.${looksStride?' Tip: Stride Job Category maps to Business/Personal; Distance may include "mi". Use Mileage CSV dates as M/D/YYYY or YYYY-MM-DD.':''}`);
  return {date,miles,category,from,to,purpose:purpose.slice(0,240),entity:get('entity','business','client'),notes:notes&&notes!==purpose?notes:''};
 });
}
export const exportCsv=rows=>Papa.unparse(rows,{escapeFormulae:true});
