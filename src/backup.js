import {mergeProductivity,PRODUCTIVITY_KEY} from './productivity.js';
import {categories,validDate} from './domain.js';
const keys=['mv_trips','mv_archive','mv_businesses','mv_prefs','mv_usage',PRODUCTIVITY_KEY];
function get(storage,k,f){try{return JSON.parse(storage.getItem(k))??f}catch{return f}}
export function createBackup(storage=localStorage){
 const data=Object.fromEntries(keys.map(k=>[k,get(storage,k,k==='mv_trips'||k==='mv_archive'?[]:{})]));
 return {format:'MileVaultBackup',version:1,exportedAt:new Date().toISOString(),owner:storage.getItem('mv_owner')||'',data};
}
function validTrip(t){return t&&['number','string'].includes(typeof t.id)&&validDate(t.date)&&categories.includes(t.category)&&Number.isFinite(Number(t.miles))&&Number(t.miles)>0}
export function mergeBackup(backup,storage=localStorage){
 if(backup?.format!=='MileVaultBackup'||backup.version!==1||!backup.data||!Array.isArray(backup.data.mv_trips)||!Array.isArray(backup.data.mv_archive))throw Error('Not a supported MileVault backup.');
 const owner=storage.getItem('mv_owner')||'';if(backup.owner&&owner&&backup.owner!==owner)throw Error('This backup belongs to a different vault account.');
 const d=backup.data;if(d.mv_trips.some(t=>!validTrip(t))||d.mv_archive.some(a=>!validTrip(a?.trip)))throw Error('Backup contains invalid trip records.');
 const current=createBackup(storage).data, archived=new Map(current.mv_archive.map(a=>[String(a.trip.id),a])),trips=new Map(current.mv_trips.map(t=>[String(t.id),t]));
 // Existing local trip/archive choices win on conflicts. New records only.
 for(const t of d.mv_trips)if(!trips.has(String(t.id))&&!archived.has(String(t.id)))trips.set(String(t.id),{...t,miles:Number(t.miles)});
 for(const a of d.mv_archive)if(!trips.has(String(a.trip.id))&&!archived.has(String(a.trip.id)))archived.set(String(a.trip.id),a);
 const usage={...current.mv_usage};for(const [k,v] of Object.entries(d.mv_usage||{}))if(/^\d{4}-\d{2}$/.test(k)&&Number.isFinite(v)&&v>=0)usage[k]=Math.max(Number(usage[k])||0,v);
 const next={mv_trips:[...trips.values()],mv_archive:[...archived.values()],mv_businesses:{...d.mv_businesses,...current.mv_businesses},mv_prefs:{...d.mv_prefs,...current.mv_prefs},mv_usage:usage,[PRODUCTIVITY_KEY]:mergeProductivity(current[PRODUCTIVITY_KEY],d[PRODUCTIVITY_KEY])};
 const before=Object.fromEntries(keys.map(k=>[k,storage.getItem(k)]));
 const written=[];try{for(const k of keys){storage.setItem(k,JSON.stringify(next[k]));written.push(k)}}catch(e){for(const k of written.reverse())try{before[k]===null?storage.removeItem(k):storage.setItem(k,before[k])}catch{}throw Error('Not enough local storage. Restore stopped. Keep your backup file.')}
 return {trips:next.mv_trips.length,archived:next.mv_archive.length};
}
