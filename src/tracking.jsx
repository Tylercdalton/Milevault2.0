import React,{useState,useRef,useEffect,useContext} from 'react';
import {BUSINESS_INFO,PrefsContext} from './shared.js';
import {localDate,categories} from './domain.js';
import {newRoute,ingest,disconnect,pauseRoute,resumeRoute,routeDuration,recoverRoute,checkpoint,loadRoute,clearRoute,reviewData,MAX_GAP_MS} from './gps.js';

const hasNativeGps=()=>!!window.MileVaultNative?.backgroundGps && typeof window.MileVaultNative.startGpsTrip==='function';

export function RouteTrace({segments=[],className='',miles,live=true}){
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
 if(!all.length)return <div className={'route-trace empty '+className}><strong>Waiting for GPS</strong><span>Your path appears here as points arrive. Street map tiles stay off so location never leaves this device.</span></div>;
 const lat0=all[0][0],lon0=all[0][1],cos=Math.max(.01,Math.cos(lat0*Math.PI/180));
 const xy=([lat,lon])=>[(((lon-lon0+540)%360)-180)*cos,-(lat-lat0)];
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 all.forEach(p=>{const [x,y]=xy(p);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)});
 const w=360,h=260,pad=28;
 const spanX=Math.max(maxX-minX,.00008),spanY=Math.max(maxY-minY,.00008);
 const scale=Math.min((w-pad*2)/spanX,(h-pad*2)/spanY);
 const point=p=>{const [x,y]=xy(p);return [w/2+(x-(minX+maxX)/2)*scale,h/2+(y-(minY+maxY)/2)*scale]};
 const start=point(all[0]),end=point(all.at(-1));
 const mi=Number.isFinite(miles)?miles.toFixed(1):null;
 return <div className={'route-trace '+className} role="img" aria-label="On-device GPS route trace">
  <svg viewBox={`0 0 ${w} ${h}`}>
   {segments.filter(s=>s.length).map((s,i)=><React.Fragment key={i}>
    <polyline points={s.map(p=>point(p).join(',')).join(' ')} fill="none" stroke="#007AFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
    {s.length===1&&<circle cx={point(s[0])[0]} cy={point(s[0])[1]} r="4" fill="#007AFF"/>}
   </React.Fragment>)}
   <circle cx={start[0]} cy={start[1]} r="7" fill="#34C759" stroke="white" strokeWidth="2"/>
   <circle cx={end[0]} cy={end[1]} r="7" fill="#FF3B30" stroke="white" strokeWidth="2"/>
   <text x={start[0]+10} y={start[1]-8} fontSize="12" fontWeight="700" fill="var(--ink,#1a1a1a)">Start</text>
   <text x={Math.min(end[0]+10,w-36)} y={end[1]-8} fontSize="12" fontWeight="700" fill="var(--ink,#1a1a1a)">{live?'Now':'End'}</text>
  </svg>
  <div className="route-trace-caption">
   <span>On-device route · no street map upload</span>
   {mi!=null&&<strong>{mi} mi drawn</strong>}
  </div>
 </div>;
}

export function TrackingScreen({onTripEnd,onCancel,initialRoute}){
 const canNative=hasNativeGps();
 const usingNative=useRef(false);
 const alive=useRef(true);
 const nativeStartGen=useRef(0);
 const route=useRef(initialRoute?recoverRoute(initialRoute):newRoute());
 const [view,setView]=useState(route.current);
 const [error,setError]=useState(initialRoute
  ?'Trip recovered. Resume when ready.'
  :(canNative?'Background GPS ready when Always location is granted.':'Safari can only track while MileVault stays open on screen.'));
 const [now,setNow]=useState(Date.now());
 const [bgBlocked,setBgBlocked]=useState(false);
 const watch=useRef(null),active=useRef(false),generation=useRef(0),storageFailed=useRef(false),wake=useRef(null),nativeUnsub=useRef(null);

 const stopWatch=()=>{active.current=false;generation.current++;if(watch.current!==null){navigator.geolocation?.clearWatch(watch.current);watch.current=null}};
 const releaseWake=async()=>{try{await wake.current?.release?.();}catch{}wake.current=null;};
 const requestWake=async()=>{
  try{
   if(!usingNative.current && navigator.wakeLock?.request){
    wake.current=await navigator.wakeLock.request('screen');
   }
  }catch{/* user may deny; tracking still works while visible */}
 };

 const stopNativeHard=async()=>{
  usingNative.current=false;
  try{nativeUnsub.current?.();}catch{}
  nativeUnsub.current=null;
  if(!canNative)return;
  try{await window.MileVaultNative.stopGpsTrip?.();}catch{}
 };

 const store=next=>{
  route.current=next;setView(next);
  if(storageFailed.current)return false;
  try{checkpoint(next);return true;}
  catch{
   storageFailed.current=true;
   stopWatch();
   stopNativeHard();
   releaseWake();
   setError('Device storage is full or unavailable. Recording stopped. Review the captured trip before leaving.');
   return false;
  }
 };

 const applyNativeTrip=(trip,forceStatus)=>{
  if(!trip?.id||storageFailed.current||!alive.current)return false;
  const segments=Array.isArray(trip.segments)?trip.segments.map(seg=>(Array.isArray(seg)?seg:[]).map(([lat,lon])=>({lat,lon,accuracy:20,t:Date.now()}))):[];
  const paused=forceStatus==='paused'||trip.paused===true||route.current.status==='paused';
  const next={
   ...route.current,
   id:trip.id,
   status:forceStatus||(paused?'paused':'recording'),
   meters:Number(trip.meters)||0,
   gaps:Number(trip.gaps)||0,
   accepted:Number(trip.points)||segments.flat().length,
   segments,
   lastSeen:Date.now(),
   breakPending:false,
   breakReason:null,
   startedAt:trip.startedAt?Date.parse(trip.startedAt)||route.current.startedAt:route.current.startedAt
  };
  return store(next);
 };

 const attachNativeListener=()=>{
  try{nativeUnsub.current?.();}catch{}
  nativeUnsub.current=window.MileVaultNative.onGps?.((event,trip)=>{
   if(!usingNative.current||storageFailed.current||!alive.current)return;
   if(event==='update'||event==='started'||event==='restored'||event==='resumed'){
    // Late updates must not reopen a paused session.
    if(route.current.status==='paused'&&event==='update')return;
    applyNativeTrip(trip,event==='resumed'?'recording':undefined);
   }
   if(event==='paused'){
    if(route.current.status==='paused')return;
    applyNativeTrip(trip,'paused');
   }
   if(event==='auth'&&trip?.status==='denied')setError('Location permission denied in iPhone Settings.');
   if(event==='error')setError(trip?.message||'Native GPS error');
  });
 };

 const nativeReadyMessage=trip=>trip?.backgroundCapable
  ?'Recording with background GPS. Lock or switch apps — trip keeps logging on this iPhone.'
  :'Recording with native GPS. Grant Always location in iPhone Settings for lock-screen / background driving.';

 const startWeb=()=>{
  usingNative.current=false;
  if(!navigator.geolocation){setError('Location is unavailable. Use manual logging.');store({...route.current,status:'denied'});return}
  active.current=true;const token=++generation.current;
  setError('Waiting for an accurate GPS fix…');
  setBgBlocked(false);
  requestWake();
  watch.current=navigator.geolocation.watchPosition(pos=>{
   if(!active.current||token!==generation.current)return;
   const next=ingest(route.current,pos);
   if(store(next))setError(next.status==='recording'?(next.gaps?'GPS gap detected. Unrecorded miles excluded.':'Keep MileVault open — Safari stops GPS when you leave or lock.'):'Weak GPS fix. Waiting for a reliable location.');
  },err=>{
   if(!active.current||token!==generation.current)return;
   const denied=err.code===1;
   if(denied)stopWatch();
   store({...disconnect(route.current,'signal'),status:denied?'denied':'interrupted'});
   setError(denied?'Location permission denied. Allow precise location in settings, then retry.':'GPS signal unavailable. Missing miles will not be counted.');
  },{enableHighAccuracy:true,maximumAge:0,timeout:15000});
 };

 const startNative=async()=>{
  const token=++nativeStartGen.current;
  try{
   const trip=await window.MileVaultNative.startGpsTrip();
   if(!alive.current||token!==nativeStartGen.current){
    try{await window.MileVaultNative.stopGpsTrip?.();}catch{}
    return;
   }
   usingNative.current=true;
   if(!applyNativeTrip(trip,'recording')||storageFailed.current)return;
   setError(nativeReadyMessage(trip));
   setBgBlocked(false);
   attachNativeListener();
  }catch(e){
   if(!alive.current||token!==nativeStartGen.current||storageFailed.current)return;
   usingNative.current=false;
   setError((e?.message||'Native GPS failed')+' Falling back to Safari GPS (foreground only).');
   startWeb();
  }
 };

 const start=()=>canNative?startNative():startWeb();

 useEffect(()=>{
  alive.current=true;
  store(route.current);
  const boot=++nativeStartGen.current;
  (async()=>{
   if(canNative){
    try{
     const trip=await window.MileVaultNative.restoreGpsTrip?.();
     if(!alive.current||boot!==nativeStartGen.current){
      if(trip?.id){try{await window.MileVaultNative.stopGpsTrip?.();}catch{}}
      return;
     }
     if(trip?.id){
      usingNative.current=true;
      if(!applyNativeTrip(trip,trip.paused?'paused':'recording')||storageFailed.current)return;
      attachNativeListener();
      setError(trip.paused
       ?'Native trip restored (paused). Resume when ready.'
       :nativeReadyMessage(trip));
      setBgBlocked(false);
      return;
     }
    }catch{/* fall through to a fresh start */}
   }
   if(alive.current&&boot===nativeStartGen.current&&!initialRoute&&!storageFailed.current)start();
  })();
  const t=setInterval(()=>{
   const time=Date.now();setNow(time);
   if(!usingNative.current&&active.current&&route.current.status==='recording'&&time-route.current.lastSeen>MAX_GAP_MS){
    store(disconnect(route.current));setError('GPS update interrupted. No gap mileage will be added.');
   }
  },1000);
  const vis=()=>{
   if(document.hidden&&active.current&&!usingNative.current){
    store(disconnect(route.current,'background'));
    setBgBlocked(true);
    setError('Safari paused GPS because MileVault left the screen. Open the app again to continue — background driving needs the native iPhone app.');
    releaseWake();
   }else if(!document.hidden&&!usingNative.current){
    setBgBlocked(false);
    if(route.current.status==='recording'||(active.current&&route.current.status==='interrupted'))requestWake();
   }
  };
  document.addEventListener('visibilitychange',vis);
  return()=>{
   alive.current=false;
   nativeStartGen.current++;
   stopWatch();clearInterval(t);document.removeEventListener('visibilitychange',vis);releaseWake();
   try{nativeUnsub.current?.();}catch{}
  };
 },[]);

 const toggle=async()=>{
  if(usingNative.current){
   if(view.status==='recording'){await window.MileVaultNative.pauseGpsTrip?.();store(pauseRoute(route.current));setError('Paused. Movement while paused is excluded.');}
   else{await window.MileVaultNative.resumeGpsTrip?.();store(resumeRoute(route.current));setError('Background GPS resumed.');}
   return;
  }
  if(view.status==='recording'||(active.current&&view.status==='interrupted')){stopWatch();store(pauseRoute(route.current));setError('Paused. Movement while paused is excluded.');releaseWake();}
  else{if(store(resumeRoute(route.current)))startWeb()}
 };

 const review=async()=>{
  if(usingNative.current){
   try{
    const trip=await window.MileVaultNative.stopGpsTrip();
    usingNative.current=false;
    applyNativeTrip(trip,'review');
    const next={...route.current,status:'review',endedAt:Date.now(),meters:Number(trip.meters)||route.current.meters,gaps:Number(trip.gaps)||route.current.gaps,breakPending:false,breakReason:null};
    store(next);releaseWake();onTripEnd(reviewData(next,next.endedAt));return;
   }catch(e){setError(e.message||'Could not stop native GPS');return;}
  }
  stopWatch();const next={...route.current,status:'review',endedAt:Date.now()};store(next);releaseWake();onTripEnd(reviewData(next,next.endedAt));
 };

 const cancel=async()=>{
  if(!confirm('Discard this unsaved recording?'))return;
  nativeStartGen.current++;
  await stopNativeHard();
  stopWatch();releaseWake();clearRoute();onCancel();
 };

 const seg=view.segments.map(s=>s.map(p=>[p.lat,p.lon]));const sec=routeDuration(view,now);
 const miles=view.meters/1609.344;
 const nativeActive=usingNative.current;
 return <section className="workflow gps-workflow">
  <div className="workflow-header">
   <button onClick={cancel} className="quiet">Cancel</button>
   <h2>GPS tracking</h2>
   <span className="gps-status" data-status={view.status}>{view.status==='recording'?'Recording':view.status==='denied'?'Permission denied':view.status==='paused'?'Paused':view.status==='interrupted'?'Interrupted':'Locating'}</span>
  </div>
  <div className="workflow-body">
   <div className="gps-metric">
    <span>Recorded distance</span>
    <strong>{miles.toFixed(1)} <small>mi</small></strong>
    <span>{Math.floor(sec/60)}m {String(sec%60).padStart(2,'0')}s elapsed{nativeActive?' · native GPS':''}</span>
   </div>
   <RouteTrace segments={seg} miles={miles} live={view.status!=='review'}/>
   {bgBlocked&&<div role="alert" className="gps-notice warning"><strong>Tracking stopped in the background.</strong> Safari/web apps cannot keep GPS alive when minimized. Use End &amp; review for what was captured, or install the native iPhone build for lock-screen driving.</div>}
   <div role="status" className={'gps-notice '+(view.status==='recording'&&!view.gaps&&!bgBlocked?'':'warning')}>{error}</div>
   <div className="gps-stats">
    <div><strong>{view.accepted}</strong><span>GPS points</span></div>
    <div><strong>{view.gaps+(view.breakPending&&view.breakReason!=='pause'?1:0)}</strong><span>Signal gaps</span></div>
    <div><strong>{view.segments.at(-1)?.at(-1)?.accuracy?.toFixed(0)??'–'} m</strong><span>Last accuracy</span></div>
   </div>
   <p className="fineprint">{nativeActive
    ?'Native CoreLocation is active. Miles still use the same gap filter; review before saving. Location stays on this iPhone.'
    :'This browser build shows an on-device route trace only (no street map upload). Background tracking requires the MileVault iPhone app with Always location access — not available in Safari alone.'}</p>
  </div>
  <div className="workflow-footer">
   <button className="secondary" onClick={toggle}>{view.status==='recording'||active.current&&view.status==='interrupted'?'Pause':view.status==='denied'?'Retry GPS':'Resume'}</button>
   <button className="primary" disabled={!view.accepted} onClick={review}>End & review</button>
  </div>
 </section>;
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
 return <section className="workflow"><header className="workflow-header"><h2>Review trip</h2><button className="quiet" onClick={()=>{if(confirm('Discard this trip?'))onDiscard()}}>Discard</button></header><div className="workflow-body"><div className="gps-metric"><span>GPS recorded</span><strong>{tripData.distance.toFixed(1)} mi</strong></div><RouteTrace segments={tripData.segments} miles={tripData.distance} live={false}/>{tripData.gaps>0&&<p className="gps-notice warning">{tripData.gaps} GPS gap(s). Missing distance excluded. Review before saving.</p>}<div className="form-grid">{[['date','Date','date'],['from','Start location','text'],['to','Destination','text'],['miles','Final miles','number'],['purpose','Purpose','text']].map(([k,l,t])=><label key={k}>{l}<input type={t} value={form[k]} step={t==='number'?'any':undefined} onChange={e=>set(k,e.target.value)} required={k==='purpose'||k==='from'||k==='to'||k==='miles'}/></label>)}<label>Category<select value={form.category} onChange={e=>set('category',e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Business entity<select value={form.entity} onChange={e=>set('entity',e.target.value)}><option value="">None</option>{Object.entries(BUSINESS_INFO).map(([k,v])=><option key={k} value={k}>{v.full}</option>)}</select></label><label>Notes<textarea value={form.notes} onChange={e=>set('notes',e.target.value)}/></label>{adjusted&&<label>Adjustment reason (required)<input value={form.adjustmentReason} onChange={e=>set('adjustmentReason',e.target.value)} required aria-required="true"/></label>}</div></div><div className="workflow-footer trip-end-footer">{err&&<p ref={errRef} role="alert" className="gps-notice warning">{err}</p>}<button className="primary" onClick={save}>Save trip</button></div></section>;
}
