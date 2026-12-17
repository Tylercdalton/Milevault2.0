import {categories,localDate,validDate} from './domain.js';
export const PRODUCTIVITY_KEY='mv_productivity_v1';
export const emptyProductivity=()=>({routines:[],dismissed:[],calendar:[],claims:[],commands:[],places:[]});
export function cleanProductivity(raw){const base=emptyProductivity();for(const k of Object.keys(base))if(Array.isArray(raw?.[k]))base[k]=raw[k].filter(x=>x&&typeof x==='object'&&typeof x.id==='string');return base;}
export const norm=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
const noon=s=>new Date(s+'T12:00:00');
export const offsetDate=(s,n)=>{const d=noon(s);d.setDate(d.getDate()+n);return localDate(d)};
export function dueOn(r,date){
 const s=r.schedule||{};if(!validDate(date)||!s.kind||s.kind==='none'||(s.startDate&&date<s.startDate))return false;
 const d=noon(date);if(s.kind==='daily')return true;
 if(d.getDay()!==Number(s.weekday))return false;
 if(s.kind==='weekly')return true;
 if(s.kind!=='monthly')return false;
 return Number(s.ordinal)===-1?noon(offsetDate(date,7)).getMonth()!==d.getMonth():Math.ceil(d.getDate()/7)===Number(s.ordinal);
}
export function validateRoutine(r){
 if(!String(r.name||'').trim()||!categories.includes(r.category)||!Array.isArray(r.legs)||!r.legs.length||r.legs.length>20)throw Error('Enter a name, category and at least one leg.');
 const legs=r.legs.map(l=>{const miles=Number(l.miles);if(!String(l.from||'').trim()||!String(l.to||'').trim()||!Number.isFinite(miles)||miles<=0||miles>1000000)throw Error('Each leg needs a start, destination and positive mileage.');return {from:l.from.trim(),to:l.to.trim(),miles};});
 if(r.schedule?.kind!=='none'&&!validDate(r.schedule?.startDate))throw Error('Choose a valid schedule start date.');
 return {...r,name:r.name.trim(),legs};
}
export function routineDraft(r,date=localDate(),roundTrip=false,commandId){
 const legs=r.legs.map(l=>({...l}));
 if(roundTrip){if(legs.length!==1)throw Error('Round trip shortcut requires a single outbound leg.');legs.push({from:legs[0].to,to:legs[0].from,miles:legs[0].miles});}
 return {id:commandId||crypto.randomUUID(),date,category:r.category,entity:r.entity||'',purpose:r.purpose||'',notes:'',routineId:r.id,legs,source:'routine'};
}
export function draftForms(d){
 if(!validDate(d.date)||d.date>localDate()||!categories.includes(d.category)||!d.legs?.length)throw Error('Check the date and category. Future trips cannot be logged.');
 return d.legs.map((l,i)=>{const miles=Number(l.miles);if(!String(l.from||'').trim()||!String(l.to||'').trim()||!Number.isFinite(miles)||miles<=0||miles>1000000)throw Error('Confirm each start, destination and actual mileage.');
 return {...l,miles,date:d.date,category:d.category,entity:d.entity||'',purpose:d.purpose||'',notes:d.notes||'',tracked:false,routineId:d.routineId||undefined,occurrenceId:d.occurrenceId||undefined,productivityDraftId:d.id,productivityLeg:i,calendarEventId:d.calendarEventId||undefined};
 });
}
export function missingRoutineLegs(r,date,trips){
 const remaining=trips.filter(t=>t.date===date).slice();return r.legs.filter(l=>{const i=remaining.findIndex(t=>norm(t.from)===norm(l.from)&&norm(t.to)===norm(l.to)&&t.category===r.category&&norm(t.entity)===norm(r.entity));if(i<0)return true;remaining.splice(i,1);return false;});
}
export function routinePrompts(state,trips,now=new Date(),lookback=45){
 const today=localDate(now),out=[],dismissed=new Set(state.dismissed.map(x=>x.id));
 for(const r of state.routines)for(let i=0;i<=lookback;i++){
 const date=offsetDate(today,-i);if(!dueOn(r,date))continue;
 if(i===0&&now.getHours()*60+now.getMinutes()<Number(r.schedule.hour??17)*60+Number(r.schedule.minute??0))continue;
 const id='routine:'+r.id+':'+date;if(dismissed.has(id)||trips.some(t=>t.occurrenceId===id&&t.occurrenceComplete))continue;
 const missing=missingRoutineLegs(r,date,trips);if(missing.length)out.push({id,date,routine:r,missing});
 }return out.sort((a,b)=>b.date.localeCompare(a.date));
}
export function classifyCalendar(event){
 const location=norm(event.location),title=norm(event.title);
 const remote=/\b(zoom|teams|webex|google meet|remote|virtual|online|video call)\b|https?:\/\//i;
 if(remote.test(location))return /https?:\/\//i.test(location)&&!/(zoom|teams|webex|meet\.google)/i.test(location)?'unclear':'remote';
 if(location)return remote.test(title)?'unclear':'physical';
 return remote.test(title)?'remote':'unclear';
}
export function calendarPrompts(state,trips,now=new Date()){
 const dismissed=new Set(state.dismissed.map(x=>x.id));return state.calendar.filter(e=>validDate(e.date)&&e.date<=localDate(now)&&(!e.end||Date.parse(e.end)<=+now)&&classifyCalendar(e)!=='remote'&&!dismissed.has('calendar:'+e.id)&&!trips.some(t=>t.calendarEventId===e.id||(t.date===e.date&&norm(e.location)&&norm(t.to)===norm(e.location)))).sort((a,b)=>b.date.localeCompare(a.date));
}
export function calendarDraft(e){return {id:crypto.randomUUID(),date:e.date,source:'calendar',calendarEventId:e.id,category:'Business',entity:'',purpose:e.title||'',notes:'',legs:[{from:'',to:classifyCalendar(e)==='physical'?e.location:'',miles:''}]};}
export function parseICS(text){
 if(!/^BEGIN:VCALENDAR\s*$/m.test(text.replace(/\r/g,'')))throw Error('Select a valid .ics calendar file.');
 const events=[], warnings=[];let event;
 for(const line of text.replace(/\r\n?/g,'\n').replace(/\n[ \t]/g,'').split('\n')){
 if(line==='BEGIN:VEVENT'){event={};continue;}if(line==='END:VEVENT'){if(event){const start=event.DTSTART||'',end=event.DTEND||'';const decode=s=>String(s||'').replace(/\\n/gi,' ').replace(/\\([,;\\])/g,'$1');const stamp=s=>/^\d{8}T\d{6}Z?$/.test(s)?s.replace(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/,'$1-$2-$3T$4:$5:$6$7'):null;
 if(event.RRULE||event.RECURRENCE_ID||event.TZID||start.length===8||!stamp(start)||!stamp(end)||!event.UID){warnings.push('Skipped an all-day, recurring, timezone-specific or incomplete event.');}
 else if(event.STATUS!=='CANCELLED'&&!isNaN(Date.parse(stamp(end))))events.push({id:event.UID+':'+start,title:decode(event.SUMMARY),location:decode(event.LOCATION),date:localDate(new Date(stamp(start))),end:new Date(stamp(end)).toISOString()});}event=null;continue;}
 if(event){const i=line.indexOf(':');if(i<0)continue;const key=line.slice(0,i),name=key.split(';')[0];if(/TZID=/.test(key))event.TZID=true;if(['UID','DTSTART','DTEND','SUMMARY','LOCATION','RRULE','RECURRENCE-ID','STATUS'].includes(name))event[name.replace('-','_')]=line.slice(i+1);}
 }return {events,warnings};
}
export function textDraft(text){
 const m=String(text).match(/\bfrom\s+(.+?)\s+to\s+(.+?)(?:,|\s+\d+(?:\.\d+)?\s*(?:mi|miles)\b|$)/i),mi=String(text).match(/\b(\d+(?:\.\d+)?)\s*(?:miles|mi)\b/i),cat=categories.find(c=>new RegExp('\\b'+c+'\\b','i').test(text));
 return {id:crypto.randomUUID(),date:/\byesterday\b/i.test(text)?offsetDate(localDate(),-1):localDate(),category:cat||'',entity:'',purpose:'',notes:'',source:'text',legs:[{from:m?.[1]||'',to:m?.[2]||'',miles:mi?.[1]||''}]};
}
export function mergeProductivity(local,incoming){const a=cleanProductivity(local),b=cleanProductivity(incoming);for(const k of Object.keys(a)){const map=new Map(b[k].map(x=>[x.id,x]));for(const x of a[k])map.set(x.id,x);a[k]=[...map.values()];}return a;}
export function uniqueDraftForms(forms,trips){return forms.filter(f=>!trips.some(t=>t.productivityDraftId===f.productivityDraftId&&t.productivityLeg===f.productivityLeg));}
