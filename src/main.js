import "./styles.css";
import { useRef, useState, useEffect, loadPrefs, savePrefs, AddChoiceModal, TabBar, PrefsContext } from './shared.js';
import { read, localDate, tripMonth, currentPlan, normalizeTrip } from './domain.js';
import { loadUser, RegistrationScreen } from './account.js';
import React from "react";
import { TrackingScreen, TripEndScreen } from './tracking.jsx';
import {loadRoute,clearRoute,reviewData} from './gps.js';
import {ProductivityHome,ProductivityScreen} from "./productivityPanel.jsx";
import {PRODUCTIVITY_KEY,cleanProductivity,uniqueDraftForms,routineDraft} from "./productivity.js";
import { HomeScreen } from './home.js';
import { TripsScreen } from './trips.js';
import { AddTripScreen } from './manual.js';
import { ImportScreen } from './import.js';
import {countImportDuplicates} from './importCsv.js';
import { ReportsScreen } from './reports.js';
import { BenefitsScreen } from './benefits.js';
import { SettingsScreen } from './settings.js';
import {BackupPanel} from './backupPanel.jsx';
import {DeveloperScreen} from './developer.jsx';
import { AdminScreen } from './admin.js';
import { TripDetail } from './detail.js';
import { DeleteConfirmModal, PaywallModal, ReferralModal, ArchiveModal } from './modals.js';
import { BusinessEntitiesScreen } from './entities.js';
import { IOSInstallPrompt, IOSDevice } from './ios.js';
import * as ReactDOM from "react-dom/client";

function App() {
  const saved = useRef(read('mv_state',{})).current;
  const [user, setUser] = useState(loadUser);
  useEffect(()=>{if(user?.email&&!localStorage.getItem('mv_owner'))localStorage.setItem('mv_owner',user.email.toLowerCase());},[user]);
  const [startupRoute]=useState(loadRoute);
  const [screen, setScreen] = useState(startupRoute?(startupRoute.status==='review'?'tripEnd':'tracking'):['home','trips','reports','benefits','settings'].includes(saved.screen)?saved.screen:'home');
  const [trips, setTrips] = useState(() => {
    try {
      const data=JSON.parse(localStorage.getItem('mv_trips') || '[]');return Array.isArray(data)?data.filter(t=>t&&typeof t==='object'&&Number.isFinite(Number(t.miles))).map(t=>({...t,miles:Number(t.miles),from:String(t.from||''),to:String(t.to||''),purpose:String(t.purpose||''),notes:String(t.notes||'')})):[];
    } catch {
      return [];
    }
  });
  const [tripEndData, setTripEndData] = useState(()=>startupRoute?.status==='review'?reviewData(startupRoute,startupRoute.endedAt):null);
  const [recovering,setRecovering]=useState(!!startupRoute);
  const [archive, setArchive] = useState(()=>(Array.isArray(read('mv_archive',[]))?read('mv_archive',[]):[]).filter(a=>a?.trip));
  const [productivity,setProductivity]=useState(()=>cleanProductivity(read(PRODUCTIVITY_KEY,{})));
  const [prodEntry,setProdEntry]=useState({tab:'routines'});
  const saveProductivity=next=>{localStorage.setItem(PRODUCTIVITY_KEY,JSON.stringify(next));setProductivity(next);};
  const openProductivity=(tab='routines',id)=>{setProdEntry({tab,id});setScreen('productivity');};
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [prefs,setPrefs] = useState(loadPrefs);
  const dark = prefs.dark;
  const setDark = value=>setPrefs(p=>({...p,dark:value}));
  useEffect(()=>{savePrefs(prefs);document.documentElement.dataset.theme=dark?'dark':'light';},[prefs,dark]);
  useEffect(()=>{localStorage.setItem('mv_archive',JSON.stringify(archive));},[archive]);
  const [accent, setAccent] = useState('#007AFF');
  const [prevScreen, setPrevScreen] = useState(null);
  // Mobile detection — skip the device frame on real phones
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 700);
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 700);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Subscription / billing
  const [plan, setPlan] = useState(saved.plan || 'free'); // 'free' | 'trial' | 'pro'
  const [trialEndsAt, setTrialEndsAt] = useState(saved.trialEndsAt || null);
  const [bonusMonths, setBonusMonths] = useState(saved.bonusMonths || 0);
  const [proUntil, setProUntil] = useState(saved.proUntil || null);
  // Preview Guest wrote Pro to localStorage, but React state could miss it on first mount.
  // Stamp the grant once; never renew after it expires.
  useEffect(() => {
    if (!user?.preview) return;
    const stamped = Number(localStorage.getItem('mv_preview_pro_until') || 0);
    const active = currentPlan(plan, trialEndsAt, proUntil);
    // Already Pro/trial: ensure the stamp exists so expiry cannot be mistaken for "never granted".
    if (active !== 'free') {
      if (!stamped && Number(proUntil) > Date.now()) {
        localStorage.setItem('mv_preview_pro_until', String(proUntil));
      }
      return;
    }
    if (stamped > Date.now()) {
      setPlan('pro');
      setProUntil(stamped);
      return;
    }
    if (stamped > 0) return; // expired — stay free
    const until = Date.now() + 90 * 86400000;
    localStorage.setItem('mv_preview_pro_until', String(until));
    setPlan('pro');
    setProUntil(until);
  }, [user]);
  // Modals
  const [deleteConfirm, setDeleteConfirm] = useState(null); // trip pending delete
  const [showPaywall, setShowPaywall] = useState(false);
  const [showReferral, setShowReferral] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const [showEntities, setShowEntities] = useState(false);
  const [bizVersion, setBizVersion] = useState(0); // increment to force re-render after entity changes
  const [showAddChoice, setShowAddChoice] = useState(false);

  // FREE TIER LIMIT — 5 new trips per calendar month
  const FREE_LIMIT = 5;
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{const tick=()=>setNow(Date.now()); const timer=setInterval(tick,10000); window.addEventListener('focus',tick); return ()=>{clearInterval(timer);window.removeEventListener('focus',tick);};},[]);
  const monthKey = localDate(new Date(now)).slice(0,7);
  const [usage,setUsage]=useState(()=>{const v=read('mv_usage',{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{}});
  const legacyCount=[...trips,...archive.map(a=>a.trip)].filter(t=>tripMonth(t)===monthKey).length;
  const tripsThisMonth=Math.max(usage[monthKey]||0,legacyCount);
  useEffect(()=>{if(legacyCount>(usage[monthKey]||0))setUsage(prev=>({...prev,[monthKey]:legacyCount}));},[legacyCount,monthKey,usage]);
  const effectivePlan=currentPlan(plan,trialEndsAt,proUntil,now);
  const isPaid=effectivePlan!=='free';
  useEffect(()=>{if(plan!==effectivePlan)setPlan(effectivePlan);},[plan,effectivePlan]);
  useEffect(()=>{localStorage.setItem('mv_usage',JSON.stringify(usage));},[usage]);
  const canAddTrip = isPaid || tripsThisMonth < FREE_LIMIT;
  const remainingFree = Math.max(0, FREE_LIMIT - tripsThisMonth);
  useEffect(() => {
    localStorage.setItem('mv_state', JSON.stringify({
      screen,
      plan,
      trialEndsAt,
      bonusMonths,
      proUntil
    }));
  }, [screen, plan, trialEndsAt, bonusMonths, proUntil]);

  // Browser/iOS back gesture support
  useEffect(() => {
    // Push a new history entry whenever we navigate to a detail/modal screen
    const isDetail = selectedTrip || !['home', 'trips', 'reports', 'benefits', 'settings'].includes(screen);
    if (isDetail) {
      history.pushState({
        mv: true
      }, '');
    }
  }, [screen, selectedTrip]);
  useEffect(() => {
    const handleBack = e => {
      if (selectedTrip) {
        setSelectedTrip(null);
        return;
      }
      if (showAddChoice) {
        setShowAddChoice(false);
        return;
      }
      if(screen==='productivity'){setScreen('home');return;}
      if (['admin','developer','backup'].includes(screen)) {
        setScreen('settings');
        return;
      }
      if (['tracking', 'tripEnd'].includes(screen)) {history.pushState({mv:true},'');return;}
      if (['add', 'import'].includes(screen)) {
        setScreen(prevScreen || 'home');
        return;
      }
    };
    window.addEventListener('popstate', handleBack);
    return () => window.removeEventListener('popstate', handleBack);
  }, [screen, selectedTrip, prevScreen, showAddChoice]);

  // Persist trips to localStorage whenever they change
  useEffect(() => {
    try{localStorage.setItem('mv_trips', JSON.stringify(trips));}catch(e){console.error('Trip storage unavailable',e);}
  }, [trips]);

  // No background purge: user explicitly removes archived records.
  useEffect(() => {
    // Archived trips remain until the user explicitly purges them.
  }, []);
  useEffect(() => {
    const handler = e => {
      if (e.detail) {
        if (e.detail.accent) setAccent(e.detail.accent);
        if (e.detail.theme) setDark(e.detail.theme === 'dark');
        if (e.detail.screen && ['home', 'trips', 'add', 'import', 'reports', 'benefits', 'settings'].includes(e.detail.screen)) {
          handleTab(e.detail.screen);
        }
      }
    };
    window.addEventListener('tweakChange', handler);
    return () => window.removeEventListener('tweakChange', handler);
  }, [screen]);
  const handleTab = tab => {
    if(['tracking','tripEnd'].includes(screen))return;
    if (tab === 'add') {
      if (!canAddTrip) {
        setShowPaywall(true);
        return;
      }
      setShowAddChoice(true);
      return;
    }
    if (tab === 'import') {
      if (!canAddTrip) {
        setShowPaywall(true);
        return;
      }
      setPrevScreen(screen);
      setScreen('import');
      return;
    }
    setScreen(tab);
  };
  useEffect(()=>{
    const bridge=window.MileVaultNative;if(!user||!bridge)return;
    bridge.setRoutines?.(productivity.routines.map(r=>({id:r.id,name:r.name}))).catch(console.warn);
  },[user,productivity.routines]);
  useEffect(()=>{
    const bridge=window.MileVaultNative;if(!user||!bridge||['tracking','tripEnd','productivity'].includes(screen))return;
    let cancelled=false;
    const check=async()=>{try{const commands=await bridge.pending();if(cancelled)return;
      const cmd=commands.find(c=>!productivity.commands.some(x=>x.id===c.id));if(!cmd)return;
      if(cmd.kind==='routine'){const r=productivity.routines.find(x=>x.id===cmd.routineId);if(!r)return;
        const draft=routineDraft(r,localDate(),!!cmd.roundTrip,cmd.id);setProdEntry({tab:'routines',draft});setScreen('productivity');return;
      }else if(cmd.kind==='review'){openProductivity('review');}
      else if(cmd.kind==='tracking'){if(!canAddTrip){setShowPaywall(true);return;}setScreen('tracking');}
      else return;
      saveProductivity({...productivity,commands:[...productivity.commands,{id:cmd.id}]});await bridge.ack(cmd.id);
    }catch(e){console.warn('Native command not processed',e)}};
    check();window.addEventListener('focus',check);window.addEventListener('milevault-native-command',check);return()=>{cancelled=true;window.removeEventListener('focus',check);window.removeEventListener('milevault-native-command',check)};
  },[user,screen,productivity.commands,productivity.routines,canAddTrip]);
  const visibleTrips=trips.filter(t=>!(prefs.hiddenCategories||[]).includes(t.category));
  const handleAddSave = input => {
    const raw=Array.isArray(input)?input:[input];
    const forms=raw.filter(f=>!f.productivityDraftId||uniqueDraftForms([f],[...trips,...archive.map(a=>a.trip)]).length);
    if(!forms.length){for(const f of raw)if(f.productivityDraftId)window.MileVaultNative?.ack?.(f.productivityDraftId)?.catch(console.warn);return true;}
    if(Array.isArray(input)){const duplicates=countImportDuplicates(forms,[...trips,...archive.map(a=>a.trip)]);if(duplicates&&!confirm(duplicates+' possible duplicate trip(s), including archived trips. Save anyway?'))return false;}
    if(currentPlan(plan,trialEndsAt,proUntil)==='free' && forms.length>remainingFree){setShowPaywall(true);return false;}
    try {
      const dup=forms.some(f=>f.routeSessionId&&trips.some(t=>t.routeSessionId===f.routeSessionId));if(dup)return true;const next=forms.map(normalizeTrip);
      const nextTrips=[...next,...trips];
      localStorage.setItem('mv_trips',JSON.stringify(nextTrips));
      setTrips(nextTrips);
      const nextUsage={...usage,[monthKey]:tripsThisMonth+next.length};try{localStorage.setItem('mv_usage',JSON.stringify(nextUsage));}catch{}setUsage(nextUsage);
      for(const f of forms)if(f.productivityDraftId)window.MileVaultNative?.ack?.(f.productivityDraftId)?.catch(console.warn);
      return true;
    } catch(e){alert(e.message);return false;}
  };

  const batchUpdate=(ids,patch)=>{
    try{const claimed=new Set(productivity.claims.flatMap(c=>c.tripIds));if(ids.some(id=>claimed.has(id)))throw Error('Remove or correct the reimbursement claim before editing claimed trips.');
    const next=trips.map(t=>ids.includes(String(t.id))?{...normalizeTrip({...t,...patch}),id:t.id,createdAt:t.createdAt}:t);
    localStorage.setItem('mv_trips',JSON.stringify(next));setTrips(next);return true;}catch(e){alert(e.message);return false;}
  };
  // Step 1: Trip Detail asks to delete → opens confirmation modal
  const requestDelete = id => {
    if(productivity.claims.some(c=>c.tripIds.includes(String(id)))){alert("Remove or correct the reimbursement claim before deleting this trip.");return;}
    const trip = trips.find(t => t.id === id);
    if (trip) setDeleteConfirm(trip);
  };

  // Step 2: User confirms → archive (90-day soft delete)
  const confirmDelete = () => {
    if (!deleteConfirm) return;
    setArchive(prev => [{
      trip: deleteConfirm,
      archivedAt: Date.now()
    }, ...prev]);
    setTrips(prev => prev.filter(t => t.id !== deleteConfirm.id));
    setDeleteConfirm(null);
    setSelectedTrip(null);
  };
  const updateTrip = updated => {
    if(productivity.claims.some(c=>c.tripIds.includes(String(updated.id)))){alert("Remove or correct the reimbursement claim before editing this trip.");return false;}
    try {const valid=normalizeTrip(updated);updated={...valid,id:updated.id,createdAt:updated.createdAt};}catch(e){alert(e.message);return false;}
    const next=trips.map(t=>t.id===updated.id?updated:t);try{localStorage.setItem('mv_trips',JSON.stringify(next));}catch(e){alert('Device storage is full. Changes were not saved.');return false;}setTrips(next);
    setSelectedTrip(updated);return true;
  };
  const restoreFromArchive = id => {
    const item = archive.find(a => a.trip.id === id);
    if (!item) return;
    setTrips(prev => [item.trip, ...prev]);
    setArchive(prev => prev.filter(a => a.trip.id !== id));
  };
  const purgeFromArchive = id => {
    setArchive(prev => prev.filter(a => a.trip.id !== id));
  };
  const startTrial = () => {
    if(trialEndsAt){alert('Trial already used on this device.');return;}
    const ends = Date.now() + (1+bonusMonths)*30 * 24 * 60 * 60 * 1000;
    setPlan('trial');
    setTrialEndsAt(ends);
    setShowPaywall(false);
  };
  const subscribePro = () => alert('Paid subscriptions are not available yet. No charge has been made.');
  const SCREEN_TITLES = {
    home: 'MileVault',
    trips: 'My Trips',
    add: 'New Trip',
    import: 'Import Trips',
    reports: 'Reports',
    benefits: 'Benefits',
    settings: 'Settings',
    admin: 'Admin',
    tracking: 'Tracking',
    tripEnd: 'Save Trip'
  };
  const tabForScreen = ['home', 'trips', 'reports', 'benefits', 'settings'].includes(screen) ? screen : prevScreen;
  const appInner = /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      height: '100%',
      overflowY: 'hidden',
      background: dark ? '#1C1C1E' : '#F2F2F7'
    }
  }, screen === 'tracking' && /*#__PURE__*/React.createElement(TrackingScreen, {
    accent: accent,
    initialRoute: recovering?startupRoute:null,
    onTripEnd: data => {
      setTripEndData(data);
      setScreen('tripEnd');
    },
    onCancel: () => {setRecovering(false);setScreen('home')}
  }), screen === 'tripEnd' && tripEndData && /*#__PURE__*/React.createElement(TripEndScreen, {
    accent: accent,
    tripData: tripEndData,
    onSave: trip => {
      if(!handleAddSave(trip)) return;
      clearRoute();setRecovering(false);setTripEndData(null);
      setScreen('trips');
    },
    onDiscard: () => {
      clearRoute();setRecovering(false);setTripEndData(null);
      setScreen('home');
    }
  }), screen === 'home' && /*#__PURE__*/React.createElement("div", {
    style: {
      height: '100%',
      overflowY: 'auto'
    }
  }, /*#__PURE__*/React.createElement(HomeScreen, {
    trips: visibleTrips,
    accent: accent,
    onAddTrip: () => {if(!canAddTrip){setShowPaywall(true);return;}setPrevScreen('home');setScreen('add');},
    onViewAll: () => setScreen('trips'),
    onTripPress: setSelectedTrip,
    onStartTrip: () => canAddTrip ? setScreen('tracking') : setShowPaywall(true),
    onDeleteTrip: requestDelete,
    productivity:React.createElement(ProductivityHome,{state:productivity,trips,now,onOpen:openProductivity})
  })), screen==='productivity'&&React.createElement(ProductivityScreen,{state:productivity,trips,now,onUpdate:saveProductivity,onSave:handleAddSave,onBatch:batchUpdate,onClose:()=>setScreen('home'),initialTab:prodEntry.tab,routineId:prodEntry.id,initialDraft:prodEntry.draft}), screen === 'trips' && /*#__PURE__*/React.createElement("div", {
    style: {
      height: '100%',
      overflowY: 'auto'
    }
  }, /*#__PURE__*/React.createElement(TripsScreen, {
    trips: visibleTrips,
    accent: accent,
    onTripPress: setSelectedTrip,
    onAddTrip: () => handleTab('add'),
    onImport: () => handleTab('import'),
    onDeleteTrip: requestDelete
  })), screen === 'add' && /*#__PURE__*/React.createElement("div", {
    style: {
      height: '100%',
      overflowY: 'auto'
    }
  }, /*#__PURE__*/React.createElement(AddTripScreen, {
    accent: accent,
    allTrips: trips,
    onSave: handleAddSave,
    onClose: () => setScreen(prevScreen || 'home')
  })), screen === 'import' && /*#__PURE__*/React.createElement("div", {
    style: {
      height: '100%',
      overflowY: 'auto'
    }
  }, /*#__PURE__*/React.createElement(ImportScreen, {
    accent: accent,
    onSave: handleAddSave,
    onClose: () => setScreen('trips')
  })), screen === 'reports' && /*#__PURE__*/React.createElement("div", {
    style: {
      height: '100%',
      overflowY: 'auto'
    }
  }, /*#__PURE__*/React.createElement(ReportsScreen, {
    trips: trips,
    accent: accent,
    onTripPress: setSelectedTrip
  })), screen === 'benefits' && /*#__PURE__*/React.createElement("div", {
    style: {
      height: '100%',
      overflowY: 'auto'
    }
  }, /*#__PURE__*/React.createElement(BenefitsScreen, {
    accent: accent
  })), screen === 'settings' && /*#__PURE__*/React.createElement("div", {
    style: {
      height: '100%',
      overflowY: 'auto'
    }
  }, /*#__PURE__*/React.createElement(SettingsScreen, {
    accent: accent,
    dark: dark,
    onToggleDark: () => setDark(!dark),
    plan: effectivePlan,
    trialEndsAt: trialEndsAt,
    proUntil: proUntil,
    bonusMonths: bonusMonths,
    tripsThisMonth: tripsThisMonth,
    freeLimit: FREE_LIMIT,
    archiveCount: archive.length,
    user: user,
    onShowArchive: () => setShowArchive(true),
    onShowPaywall: () => setShowPaywall(true),
    onShowReferral: () => setShowReferral(true),
    onShowAdmin: () => setScreen('admin'),
    onShowBenefits: () => setScreen('benefits'),
    onShowDeveloper: () => setScreen('developer'),
    onShowBackup: () => setScreen('backup'),
    onShowEntities: () => setShowEntities(true),
    onSignOut: () => {
      localStorage.removeItem('mv_user');
      setScreen('home');
      setSelectedTrip(null);
      setUser(null);
    }
  })), screen==='backup'&&React.createElement(BackupPanel,{onClose:()=>setScreen('settings')}),screen==='developer'&&React.createElement(DeveloperScreen,{onBack:()=>setScreen('settings'),onAdmin:()=>setScreen('admin')}),screen === 'admin' && /*#__PURE__*/React.createElement(AdminScreen, {
    accent: accent,
    onBack: () => setScreen('settings')
  }), selectedTrip && /*#__PURE__*/React.createElement(TripDetail, {
    trip: selectedTrip,
    accent: accent,
    onClose: () => setSelectedTrip(null),
    onDelete: requestDelete,
    onUpdate: updateTrip
  }), showAddChoice && /*#__PURE__*/React.createElement(AddChoiceModal, {
    accent: accent,
    onTrack: () => {
      setShowAddChoice(false);
      setScreen('tracking');
    },
    onManual: () => {
      setShowAddChoice(false);
      setPrevScreen(screen);
      setScreen('add');
    },
    onClose: () => setShowAddChoice(false)
  }), deleteConfirm && /*#__PURE__*/React.createElement(DeleteConfirmModal, {
    trip: deleteConfirm,
    accent: accent,
    onCancel: () => setDeleteConfirm(null),
    onConfirm: confirmDelete
  }), showPaywall && /*#__PURE__*/React.createElement(PaywallModal, {
    accent: accent,
    tripsThisMonth: tripsThisMonth,
    freeLimit: FREE_LIMIT,
    bonusMonths: bonusMonths,
    onClose: () => setShowPaywall(false),
    onStartTrial: startTrial,
    onSubscribe: subscribePro,
    onShowReferral: () => {
      setShowPaywall(false);
      setShowReferral(true);
    }
  }), showReferral && /*#__PURE__*/React.createElement(ReferralModal, {
    accent: accent,
    bonusMonths: bonusMonths,
    onClose: () => setShowReferral(false),
    onAddBonus: () => setBonusMonths(b => b + 1)
  }), showArchive && /*#__PURE__*/React.createElement(ArchiveModal, {
    accent: accent,
    archive: archive,
    onClose: () => setShowArchive(false),
    onRestore: restoreFromArchive,
    onPurge: purgeFromArchive
  }), showEntities && /*#__PURE__*/React.createElement(BusinessEntitiesScreen, {
    accent: accent,
    onClose: () => setShowEntities(false),
    onUpdate: () => setBizVersion(v => v + 1)
  }), !selectedTrip && !['tracking', 'tripEnd','developer','admin','backup','productivity'].includes(screen) && /*#__PURE__*/React.createElement(TabBar, {
    active: tabForScreen,
    onTab: handleTab,
    accent: accent
  }));
  if (!user) {
    return /*#__PURE__*/React.createElement(RegistrationScreen, {
      accent: accent,
      onComplete: () => {
        // Preview/signup writes plan + seed trips to localStorage before App state updates.
        // Reload those values here so the free-tier gate and trip list stay in sync.
        const nextUser = loadUser();
        const billing = read('mv_state', {});
        if (billing.plan) setPlan(billing.plan);
        if (billing.trialEndsAt != null) setTrialEndsAt(billing.trialEndsAt);
        if (Number.isFinite(billing.bonusMonths)) setBonusMonths(billing.bonusMonths);
        if (billing.proUntil != null) setProUntil(billing.proUntil);
        try {
          const data = JSON.parse(localStorage.getItem('mv_trips') || '[]');
          if (Array.isArray(data)) {
            setTrips(data.filter(t => t && typeof t === 'object' && Number.isFinite(Number(t.miles))).map(t => ({
              ...t,
              miles: Number(t.miles),
              from: String(t.from || ''),
              to: String(t.to || ''),
              purpose: String(t.purpose || ''),
              notes: String(t.notes || '')
            })));
          }
        } catch {}
        setUser(nextUser);
      }
    });
  }
  const navItems=[['home','Home'],['trips','Trips'],['reports','Reports'],['productivity','Routines'],['benefits','Benefits'],['settings','Settings']];
  return React.createElement(PrefsContext.Provider,{value:{prefs,setPrefs}},React.createElement('div',{className:'vault-shell'},
    !isMobile&&React.createElement('aside',{className:'desktop-nav'},React.createElement('h1',null,'MileVault'),React.createElement('button',{className:'primary',onClick:()=>handleTab('add'),disabled:['tracking','tripEnd'].includes(screen)},'+ Log a trip'),navItems.map(([id,label])=>React.createElement('button',{key:id,className:screen===id?'selected':'',onClick:()=>id==='productivity'?openProductivity():handleTab(id),disabled:['tracking','tripEnd'].includes(screen)},label)),React.createElement('small',null,'Local vault · this device')),
    React.createElement('main',{className:'vault-main'},!['tracking','tripEnd','admin','developer','backup','import','productivity'].includes(screen)&&React.createElement('header',{className:'vault-heading'},React.createElement('h1',null,screen==='home'?'MileVault':SCREEN_TITLES[screen]||'MileVault')),React.createElement('div',{className:'vault-content'},appInner),React.createElement(IOSInstallPrompt,null))));

}

const _root = ReactDOM.createRoot(document.getElementById('root'));

_root.render(/*#__PURE__*/React.createElement(App, null));

requestAnimationFrame(() => {
  const splash = document.getElementById('mv-splash');
  if (splash) {
    splash.style.transition = 'opacity 0.35s ease';
    splash.style.opacity = '0';
    setTimeout(() => splash.remove(), 380);
  }
});
if(import.meta.env.PROD && 'serviceWorker' in navigator){
  navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js').catch(e=>console.warn('Offline setup failed',e));
}
