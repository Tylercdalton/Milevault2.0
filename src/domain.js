export const taxRates = [
  ['2023-01-01','2023-12-31',.655,.22],
  ['2024-01-01','2024-12-31',.67,.21],
  ['2025-01-01','2025-12-31',.70,.21],
  ['2026-01-01','2026-06-30',.725,.205],
  ['2026-07-01','2026-12-31',.76,.235],
];
export const categories = ['Business','Medical','Charity','Moving','Personal'];
export const localDate = (d = new Date()) => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const rateFor = (cat,date=localDate()) => {
  const r=taxRates.find(([start,end])=>date>=start&&date<=end);
  if(cat==='Personal')return 0;
  if(cat==='Charity')return .14;
  if(!r)return 0;
  return cat==='Business'?r[2]:['Medical','Moving'].includes(cat)?r[3]:0;
};
export const deduction=(miles,cat,date)=>Number(miles||0)*rateFor(cat,date);
export const IRS_RATES=Object.fromEntries(categories.map(c=>[c,rateFor(c,'2026-12-31')]));
export const validDate=date=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&!isNaN(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date;
export const read=(key,fallback)=>{try { const value=JSON.parse(localStorage.getItem(key));return value??fallback; }catch{return fallback;}};
export const currentPlan=(plan,trialEndsAt,proUntil,now=Date.now())=>plan==='trial'&&Number(trialEndsAt)>now?'trial':plan==='pro'&&Number(proUntil)>now?'pro':'free';
export const monthFor=(value)=>{const d=new Date(value);return isNaN(d)?'':localDate(d).slice(0,7)};
export const tripMonth=t=>t.createdAt?monthFor(t.createdAt):Number(t.id)>1e10?monthFor(Number(t.id)):String(t.date||'').slice(0,7);
export const normalizeTrip=t=>{
  const miles=Number(t.miles);
  if(!validDate(t.date)||!Number.isFinite(miles)||miles<=0||miles>1000000||!categories.includes(t.category))throw Error('Enter a valid date, category and positive mileage.');
  return {...t,id:crypto.randomUUID(),createdAt:new Date().toISOString(),miles,from:String(t.from||''),to:String(t.to||''),purpose:String(t.purpose||''),entity:String(t.entity||''),notes:String(t.notes||'')};
};
/** IRS publishes 2 or 3 decimal places — keep trailing zeros consistent. */
export const formatRate=n=>{
  const x=Number(n);
  if(!Number.isFinite(x))return '—';
  const cents=Math.round(x*1000);
  return '$'+(cents%10===0?(cents/1000).toFixed(2):(cents/1000).toFixed(3));
};
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const formatRateDate=iso=>{
  const [y,m,d]=String(iso||'').split('-').map(Number);
  if(!y||!m||!d)return String(iso||'');
  return `${MONTHS[m-1]} ${d}`;
};
export const ratePeriodsForYear=year=>{
  const y=String(year);
  return taxRates.filter(r=>r[0].startsWith(y)).map(([start,end,business,medical])=>({
    start,end,business,medical,charity:.14,
    label:`${formatRateDate(start)} – ${formatRateDate(end)}, ${y}`
  }));
};
export const rateSummary=year=>{
  const periods=ratePeriodsForYear(year);
  if(!periods.length)return 'Rates not yet available for this year.';
  return periods.map(p=>`${p.label}: Business ${formatRate(p.business)}/mi · Medical/Moving ${formatRate(p.medical)}/mi · Charity ${formatRate(p.charity)}/mi`).join('\n');
};
