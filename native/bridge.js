// Copy into src after installing @capacitor/core and registering the native plugin.
// Import before main.js renders. The web build intentionally has no native dependency.
import { Capacitor, registerPlugin } from '@capacitor/core';
if (Capacitor.getPlatform()==='ios') {
 const native=registerPlugin('MileVaultBridge');
 window.MileVaultNative={
  setRoutines:routines=>native.setRoutines({routines}),
  pending:()=>native.pending().then(x=>x.commands),
  ack:id=>native.ack({id}),
  listCalendars:()=>native.listCalendars().then(x=>x.calendars),
  calendarEvents:ids=>native.calendarEvents({ids}).then(x=>x.events),
  scheduleReminders:reminders=>native.scheduleReminders({reminders}),
  // Background CoreLocation trip session (lock screen / minimized). Web Safari cannot do this.
  startGpsTrip:()=>native.startGpsTrip(),
  stopGpsTrip:()=>native.stopGpsTrip(),
  pauseGpsTrip:()=>native.pauseGpsTrip(),
  resumeGpsTrip:()=>native.resumeGpsTrip(),
  restoreGpsTrip:()=>native.restoreGpsTrip(),
  onGps:handler=>{
   const pending=native.addListener('gps', ev=>handler?.(ev?.event, ev?.trip||{}));
   return ()=>{Promise.resolve(pending).then(h=>h?.remove?.()).catch(()=>{});};
  },
  backgroundGps:true
 };
}
