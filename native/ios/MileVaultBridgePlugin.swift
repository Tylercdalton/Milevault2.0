// Register using a CAPBridgeViewController subclass (see handoff).
import Capacitor
import EventKit
import UserNotifications
import Foundation

@objc(MileVaultBridgePlugin)
public class MileVaultBridgePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "MileVaultBridgePlugin"
    public let jsName = "MileVaultBridge"
    public let pluginMethods: [CAPPluginMethod] = [
        .init(name:"setRoutines", returnType: CAPPluginReturnPromise),
        .init(name:"pending", returnType: CAPPluginReturnPromise),
        .init(name:"ack", returnType: CAPPluginReturnPromise),
        .init(name:"listCalendars", returnType: CAPPluginReturnPromise),
        .init(name:"calendarEvents", returnType: CAPPluginReturnPromise),
        .init(name:"scheduleReminders", returnType: CAPPluginReturnPromise)
    ]
    private let store = EKEventStore()
    @objc func setRoutines(_ call: CAPPluginCall) {
        do {
            let rows = call.getArray("routines", JSObject.self) ?? []
            let routines = rows.compactMap { row -> RoutineRecord? in
                guard let id = row["id"] as? String, let name = row["name"] as? String else { return nil }
                return RoutineRecord(id: id, name: name)
            }
            try VaultQueue.write(routines, key:"mv.native.routines"); call.resolve()
        } catch { call.reject("Cannot save routines", nil, error) }
    }
    @objc func pending(_ call: CAPPluginCall) {
        let commands = VaultQueue.pending().map { c -> [String: Any] in
            ["id":c.id, "kind":c.kind, "routineId":c.routineId ?? "", "roundTrip":c.roundTrip]
        }
        call.resolve(["commands":commands])
    }
    @objc func ack(_ call: CAPPluginCall) {
        do { try VaultQueue.write(VaultQueue.pending().filter { $0.id != call.getString("id") }, key:"mv.native.commands"); call.resolve() }
        catch { call.reject("Cannot clear command", nil, error) }
    }
    @objc func listCalendars(_ call: CAPPluginCall) {
        Task { @MainActor in
            do {
                guard try await store.requestFullAccessToEvents() else { call.reject("Calendar access denied"); return }
                call.resolve(["calendars":store.calendars(for:.event).map{["id":$0.calendarIdentifier,"title":$0.title]}])
            } catch { call.reject("Calendar access unavailable", nil, error) }
        }
    }
    @objc func calendarEvents(_ call: CAPPluginCall) {
        Task { @MainActor in
            guard EKEventStore.authorizationStatus(for:.event) == .fullAccess else { call.reject("Calendar permission required"); return }
            let ids = call.getArray("ids", String.self) ?? []
            let calendars = store.calendars(for:.event).filter { ids.contains($0.calendarIdentifier) }
            guard !calendars.isEmpty else { call.resolve(["events":[]]); return }
            let now = Date(), start = Calendar.current.date(byAdding:.day,value:-45,to:now)!
            let iso = ISO8601DateFormatter(), day = DateFormatter()
            day.locale = Locale(identifier:"en_US_POSIX"); day.dateFormat = "yyyy-MM-dd"; day.calendar = Calendar(identifier:.gregorian)
            let rows = store.events(matching:store.predicateForEvents(withStart:start,end:now,calendars:calendars)).filter{ !$0.isAllDay && $0.status != .canceled && $0.endDate <= now }.map { e -> [String: String] in
                ["id":(e.eventIdentifier ?? e.calendarItemIdentifier)+":"+iso.string(from:e.startDate),"title":e.title ?? "", "location":e.location ?? "", "date":day.string(from:e.startDate),"end":iso.string(from:e.endDate)]
            }
            call.resolve(["events":rows])
        }
    }
    @objc func scheduleReminders(_ call: CAPPluginCall) {
        Task { @MainActor in
            do {
                let center = UNUserNotificationCenter.current()
                guard try await center.requestAuthorization(options:[.alert,.sound,.badge]) else { call.reject("Notifications denied"); return }
                let previous = await center.pendingNotificationRequests()
                center.removePendingNotificationRequests(withIdentifiers:previous.map(\.identifier).filter{$0.hasPrefix("mv.routine.")})
                let iso = ISO8601DateFormatter()
                let rows = call.getArray("reminders", JSObject.self) ?? []
                for row in rows.prefix(60) {
                    guard let id = row["id"] as? String, let date = row["date"] as? String,
                        let when = iso.date(from:date.replacingOccurrences(of:#"\.\d{3}Z$"#, with:"Z", options:.regularExpression)), when > Date() else { continue }
                    let content = UNMutableNotificationContent()
                    content.title = "Did you log your trip?"
                    content.body = "Open MileVault to check your scheduled routine."
                    content.sound = .default
                    let trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(1, when.timeIntervalSinceNow), repeats:false)
                    try await center.add(UNNotificationRequest(identifier:"mv.routine."+id,content:content,trigger:trigger))
                }
                call.resolve()
            } catch { call.reject("Reminder scheduling failed", nil, error) }
        }
    }
}
