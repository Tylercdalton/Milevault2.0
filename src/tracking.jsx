import React,{useState,useRef,useEffect,useContext} from 'react';
import {BUSINESS_INFO,PrefsContext} from './shared.js';
import {localDate,categories} from './domain.js';
import {newRoute,ingest,disconnect,pauseRoute,resumeRoute,routeDuration,recoverRoute,checkpoint,loadRoute,clearRoute,reviewData,MAX_GAP_MS} from './gps.js';
export function RouteTrace({segments=[],className=''}){
 // Invalid points break the trace rather than joining their neighbours.
 const safe=[];
 for(const segment of Array.isArray(segments)?segments:[]){
   let run=[];
   for(const p of Array.isArray(segment)?segment:[]){
     if(Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180)run.push(p);
     else if(run.length){safe.push(run);run=[];}
   }
   if(run.length)safe.push(run);
 }
 segments=safe;
 const all=segments.flat();
 if(!all.length)return <div className={'route-trace empty '+className}>Waiting for a usable GPS fix</div>;
 const lat0=all[0][0],lon0=all[0][1],cos=Math.max(.01,Math.cos(lat0*Math.PI/180));
 const xy=([lat,lon])=>[(((lon-lon0+540)%360)-180)*cos,-(lat-lat0)];
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 all.forEach(p=>{const [x,y]=xy(p);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)});
 const w=320,h=220,scale=Math.min(260/Math.max(maxX-minX,.00005),160/Math.max(maxY-minY,.00005));
 const point=p=>{const [x,y]=xy(p);return [w/2+(x-(minX+maxX)/2)*scale,h/2+(y-(minY+maxY)/2)*scale]};
 const start=point(all[0]),end=point(all.at(-1));
 return <div className={'route-trace '+className}><svg viewBox="0 0 320 220" role="img" aria-label="Recorded GPS trace, missing segments are not connected">{segments.filter(s=>s.length).map((s,i)=><React.Fragment key={i}><polyline points={s.map(p=>point(p).join(',')).join(' ')} fill="none" stroke="#007AFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>{s.length===1&&<circle cx={point(s[0])[0]} cy={point(s[0])[1]} r="4" fill="#007AFF"/>}</React.Fragment>)}<circle cx={start[0]} cy={start[1]} r="6" fill="#34C759" stroke="white" strokeWidth="2"/><circle cx={end[0]} cy={end[1]} r="6" fill="#007AFF" stroke="white" strokeWidth="2"/></svg><span>Recorded GPS trace · no street tiles</span></div>
}
export function TrackingScreen({onTripEnd,onCancel,initialRoute}){
 const route=useRef(initialRoute?recoverRoute(initialRoute):newRoute());
 const [view,setView]=useState(route.current),[error,setError]=useState(initialRoute?'Trip recovered. Resume when ready.':'Keep this web app open while recording.'),[now,setNow]=useState(Date.now());
 const watch=useRef(null),active=useRef(false),generation=useRef(0),storageFailed=useRef(false);
 const stopWatch=()=>{active.current=false;generation.current++;if(watch.current!==null){navigator.geolocation?.clearWatch(watch.current);watch.current=null}};
 const store=next=>{
   route.current=next;setView(next);
   try{checkpoint(next);storageFailed.current=false;return true;}catch{storageFailed.current=true;stopWatch();setError('Device storage is full or unavailable. Recording stopped. Review the captured trip before leaving.');return false;}
 };
 const start=()=>{
  if(!navigator.geolocation){setError('Location is unavailable. Use manual logging.');store({...route.current,status:'denied'});return}
  active.current=true;const token=++generation.current;
  setError('Waiting for an accurate GPS fix…');
  watch.current=navigator.geolocation.watchPosition(pos=>{
   if(!active.current||token!==generation.current)return;
   const next=ingest(route.current,pos);
   if(store(next))setError(next.status==='recording'?(next.gaps?'GPS gap detected. Unrecorded miles excluded.':'GPS recording · keep app in foreground'):'Weak GPS fix. Waiting for a reliable location.');
  },err=>{
   if(!active.current||token!==generation.current)return;
   const denied=err.code===1;
   if(denied)stopWatch();
   store({...disconnect(route.current,'signal'),status:denied?'denied':'interrupted'});
   setError(denied?'Location permission denied. Allow precise location in settings, then retry.':'GPS signal unavailable. Missing miles will not be counted.');
  },{enableHighAccuracy:true,maximumAge:0,timeout:15000});
 };
 useEffect(()=>{
   store(route.current);
   if(!initialRoute&&!storageFailed.current)start();
   const t=setInterval(()=>{const time=Date.now();setNow(time);if(active.current&&route.current.status==='recording'&&time-route.current.lastSeen>MAX_GAP_MS){store(disconnect(route.current));setError('GPS update interrupted. No gap mileage will be added.')}},1000);
   const vis=()=>{if(document.hidden&&active.current){store(disconnect(route.current,'background'));setError('App moved to background. GPS continuity cannot be guaranteed.')}};
   document.addEventListener('visibilitychange',vis);
   return()=>{stopWatch();clearInterval(t);document.removeEventListener('visibilitychange',vis)};
 },[]);
 const toggle=()=>{
  if(view.status==='recording'||(active.current&&view.status==='interrupted')){stopWatch();store(pauseRoute(route.current));setError('Paused. Movement while paused is excluded.')}
  else{if(store(resumeRoute(route.current)))start()}
 };
 const review=()=>{stopWatch();const next={...route.current,status:'review',endedAt:Date.now()};store(next);onTripEnd(reviewData(next,next.endedAt))};
 const cancel=()=>{if(confirm('Discard this unsaved recording?')){stopWatch();clearRoute();onCancel()}};
 const seg=view.segments.map(s=>s.map(p=>[p.lat,p.lon]));const sec=routeDuration(view,now);
 return <section className="workflow gps-workflow"><div className="workflow-header"><button onClick={cancel} className="quiet">Cancel</button><h2>GPS tracking</h2><span className="gps-status" data-status={view.status}>{view.status==='recording'?'Recording':view.status==='denied'?'Permission denied':view.status==='paused'?'Paused':view.status==='interrupted'?'Interrupted':'Locating'}</span></div><div className="workflow-body"><div className="gps-metric"><span>Recorded distance</span><strong>{(view.meters/1609.344).toFixed(1)} <small>mi</small></strong><span>{Math.floor(sec/60)}m {String(sec%60).padStart(2,'0')}s elapsed</span></div><RouteTrace segments={seg}/><div role="status" className={'gps-notice '+(view.status==='recording'&&!view.gaps?'':'warning')}>{error}</div><div className="gps-stats"><div><strong>{view.accepted}</strong><span>GPS points</span></div><div><strong>{view.gaps+(view.breakPending&&view.breakReason!=='pause'?1:0)}</strong><span>Signal gaps</span></div><div><strong>{view.segments.at(-1)?.at(-1)?.accuracy?.toFixed(0)??'–'} m</strong><span>Last accuracy</span></div></div><p className="fineprint">Location is recorded on this device. Web GPS may stop when the screen locks; native iPhone background recording is not yet available.</p></div><div className="workflow-footer"><button className="secondary" onClick={toggle}>{view.status==='recording'||active.current&&view.status==='interrupted'?'Pause':view.status==='denied'?'Retry GPS':'Resume'}</button><button className="primary" disabled={!view.accepted} onClick={review}>End & review</button></div></section>
}
export function TripEndScreen({tripData,onSave,onDiscard}){
 const {prefs}=useContext(PrefsContext);
 const [form,setForm]=useState({date:localDate(new Date(tripData.date||Date.now())),from:tripData.startAddr,to:tripData.endAddr,miles:tripData.distance>0?tripData.distance.toFixed(3):'',category:'Business',entity:prefs.defaultBusiness||'',purpose:'',notes:'',adjustmentReason:''});
 const set=(k,v)=>{setErr('');setForm(f=>({...f,[k]:v}));};
 const [err,setErr]=useState('');
 const errRef=useRef(null);
 const adjusted=Math.abs(Number(form.miles)-tripData.distance)>.001;
 useEffect(()=>{if(err)errRef.current?.scrollIntoView({block:'nearest',behavior:'smooth'});},[err]);
 const save=()=>{if(!form.from.trim()||!form.to.trim()||!form.purpose.trim()||!Number.isFinite(Number(form.miles))||Number(form.miles)<=0){setErr('Enter locations, purpose and positive mileage.');return}if(adjusted&&!form.adjustmentReason.trim()){setErr('Explain the mileage adjustment.');return}onSave({...form,routeSessionId:tripData.id,miles:adjusted?Number(form.miles):tripData.distance,recordedMeters:tripData.recordedMeters,routeSegments:tripData.segments,coords:tripData.coords,duration:tripData.seconds,tracked:true,gpsGaps:tripData.gaps,routeSamples:tripData.routeSamples});};
 return <section className="workflow"><header className="workflow-header"><h2>Review trip</h2><button className="quiet" onClick={()=>{if(confirm('Discard this trip?'))onDiscard()}}>Discard</button></header><div className="workflow-body"><div className="gps-metric"><span>GPS recorded</span><strong>{tripData.distance.toFixed(1)} mi</strong></div><RouteTrace segments={tripData.segments}/>{tripData.gaps>0&&<p className="gps-notice warning">{tripData.gaps} GPS gap(s). Missing distance excluded. Review before saving.</p>}<div className="form-grid">{[['date','Date','date'],['from','Start location','text'],['to','Destination','text'],['miles','Final miles','number'],['purpose','Purpose','text']].map(([k,l,t])=><label key={k}>{l}<input type={t} value={form[k]} step={t==='number'?'any':undefined} onChange={e=>set(k,e.target.value)} required={k==='purpose'||k==='from'||k==='to'||k==='miles'}/></label>)}<label>Category<select value={form.category} onChange={e=>set('category',e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Business entity<select value={form.entity} onChange={e=>set('entity',e.target.value)}><option value="">None</option>{Object.entries(BUSINESS_INFO).map(([k,v])=><option key={k} value={k}>{v.full}</option>)}</select></label><label>Notes<textarea value={form.notes} onChange={e=>set('notes',e.target.value)}/></label>{adjusted&&<label>Adjustment reason (required)<input value={form.adjustmentReason} onChange={e=>set('adjustmentReason',e.target.value)} required aria-required="true"/></label>}</div></div><div className="workflow-footer trip-end-footer">{err&&<p ref={errRef} role="alert" className="gps-notice warning">{err}</p>}<button className="primary" onClick={save}>Save trip</button></div></section>
}
