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
export const rateSummary=year=>taxRates.filter(r=>r[0].startsWith(year)).map(([a,b,business,medical])=>`${a} to ${b}: Business $${business}; Medical/eligible moving $${medical}; Charity $0.14`).join('\n')||'Rates not yet available for this year.';
