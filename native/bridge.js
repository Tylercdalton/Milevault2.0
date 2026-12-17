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
  scheduleReminders:reminders=>native.scheduleReminders({reminders})
 };
}
