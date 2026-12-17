// Pure route reducer. No network requests, no guessed gaps.
export const GPS_KEY='mv_active_route_v2';
export const MAX_GAP_MS=15000, MAX_ACCURACY=35, MAX_SPEED=65;
const rad=d=>d*Math.PI/180;
export function distanceMeters(a,b){
 const dlat=rad(b.lat-a.lat),dlon=rad(b.lon-a.lon);
 const v=Math.sin(dlat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dlon/2)**2;
 return 6371008.8*2*Math.asin(Math.sqrt(Math.min(1,v)));
}
export function newRoute(now=Date.now()){
 return {schema:2,id:crypto.randomUUID(),startedAt:now,segments:[],meters:0,gaps:0,rejected:0,accepted:0,lastSeen:null,breakPending:false,pausedAt:null,pausedMs:0,status:'locating'};
}
export function disconnect(s,reason='signal'){
 // A single gap for a continuous interruption, not one per rejected reading.
 return {...s,breakPending:!!s.accepted||s.breakPending,breakReason:reason,status:reason==='pause'?'paused':'interrupted'};
}
export function ingest(s,pos,now=Date.now()){
 const c=pos?.coords||{}, p={lat:c.latitude,lon:c.longitude,accuracy:c.accuracy,t:pos?.timestamp,speed:c.speed};
 if(s.status==='paused'||s.status==='review')return s;
 if(![p.lat,p.lon,p.accuracy,p.t].every(Number.isFinite)||Math.abs(p.lat)>90||Math.abs(p.lon)>180||p.accuracy<0||p.accuracy>MAX_ACCURACY||p.t>now+5000||now-p.t>30000){
  return {...disconnect(s,'quality'),rejected:s.rejected+1};
 }
 if(s.lastSeen!==null&&p.t<=s.lastSeen)return {...s,rejected:s.rejected+1};
 const segment=s.segments.at(-1),last=segment?.at(-1);
 const late=s.lastSeen!==null&&p.t-s.lastSeen>MAX_GAP_MS;
 const split=!last||s.breakPending||late;
 const next={...s,lastSeen:p.t,status:'recording'};
 if(split){
  return {...next,segments:[...s.segments,[p]],gaps:s.gaps+(last&&s.breakReason!=='pause'?1:0),accepted:s.accepted+1,breakPending:false,breakReason:null};
 }
 const d=distanceMeters(last,p),dt=(p.t-last.t)/1000;
 if(d/dt>MAX_SPEED) return {...disconnect(next,'jump'),rejected:s.rejected+1};
 // Ignore stationary jitter without replacing the anchor. Keep lastSeen fresh.
 if(d<Math.max(4,Math.min(12,(last.accuracy+p.accuracy)/2))||(Number.isFinite(p.speed)&&p.speed>=0&&p.speed<0.5&&d<25)){
  return {...next,rejected:s.rejected+1};
 }
 return {...next,segments:[...s.segments.slice(0,-1),[...segment,p]],meters:s.meters+d,accepted:s.accepted+1};
}
export function pauseRoute(s,now=Date.now()){return {...disconnect(s,'pause'),pausedAt:now};}
export function resumeRoute(s,now=Date.now()){return {...disconnect(s,s.breakReason||'pause'),status:'locating',pausedMs:s.pausedMs+(s.pausedAt?Math.max(0,now-s.pausedAt):0),pausedAt:null};}
export function routeDuration(s,now=Date.now()){return Math.max(0,Math.floor((now-s.startedAt-s.pausedMs-(s.pausedAt?now-s.pausedAt:0))/1000));}
export function recoverRoute(s){return s.status==='review'?s:{...disconnect(s,'recovery'),status:'interrupted'};}
export function checkpoint(s,storage=localStorage){storage.setItem(GPS_KEY,JSON.stringify(s));}
export function loadRoute(storage=localStorage){
 try{const s=JSON.parse(storage.getItem(GPS_KEY)||'null');return s?.schema===2&&Array.isArray(s.segments)&&Number.isFinite(s.meters)&&Number.isFinite(s.startedAt)?s:null;}catch{return null;}
}
export function clearRoute(storage=localStorage){storage.removeItem(GPS_KEY);}
export function reviewData(s,now=Date.now()){
 const segments=s.segments.map(points=>points.map(p=>[p.lat,p.lon]));
 const coords=segments.flat();const first=coords[0],last=coords.at(-1);
 return {id:s.id,date:new Date(s.startedAt),segments,coords,distance:s.meters/1609.344,recordedMeters:s.meters,seconds:routeDuration(s,now),startAddr:first?first.map(x=>x.toFixed(5)).join(', '):'',endAddr:last?last.map(x=>x.toFixed(5)).join(', '):'',gaps:s.gaps+(s.breakPending&&s.breakReason!=='pause'?1:0),accepted:s.accepted,rejected:s.rejected,routeSamples:s.segments};
}
