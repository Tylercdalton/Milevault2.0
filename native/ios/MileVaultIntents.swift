// Add to the Capacitor iOS app target. iOS 17+; Xcode validation required.
import AppIntents
import Foundation

struct RoutineRecord: Codable { let id: String; let name: String }
struct VaultCommand: Codable { let id: String; let kind: String; let routineId: String?; let roundTrip: Bool }
enum VaultQueue {
    static let defaults = UserDefaults.standard
    static func read<T: Decodable>(_ key: String, as type: T.Type, fallback: T) -> T {
        guard let data = defaults.data(forKey: key), let value = try? JSONDecoder().decode(type, from: data) else { return fallback }
        return value
    }
    static func write<T: Encodable>(_ value: T, key: String) throws { defaults.set(try JSONEncoder().encode(value), forKey: key) }
    static func routines() -> [RoutineRecord] { read("mv.native.routines", as: [RoutineRecord].self, fallback: []) }
    static func pending() -> [VaultCommand] { read("mv.native.commands", as: [VaultCommand].self, fallback: []) }
    @MainActor static func enqueue(kind: String, routineId: String? = nil, roundTrip: Bool = false) throws {
        var commands = pending()
        commands.append(VaultCommand(id: UUID().uuidString, kind: kind, routineId: routineId, roundTrip: roundTrip))
        try write(commands, key: "mv.native.commands")
    }
}

struct VaultRoutine: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Mileage routine"
    static var defaultQuery = VaultRoutineQuery()
    let id: String
    let name: String
    var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(name)") }
}
struct VaultRoutineQuery: EntityStringQuery {
    func entities(for identifiers: [String]) async throws -> [VaultRoutine] {
        VaultQueue.routines().filter { identifiers.contains($0.id) }.map { VaultRoutine(id: $0.id, name: $0.name) }
    }
    func suggestedEntities() async throws -> [VaultRoutine] {
        VaultQueue.routines().map { VaultRoutine(id: $0.id, name: $0.name) }
    }
    func entities(matching string: String) async throws -> [VaultRoutine] {
        VaultQueue.routines().filter { $0.name.localizedCaseInsensitiveContains(string) }.map { VaultRoutine(id: $0.id, name: $0.name) }
    }
}

struct LogRoutineIntent: AppIntent {
    static var title: LocalizedStringResource = "Review a mileage routine"
    static var description = IntentDescription("Prepare a saved routine for confirmation. No trip is saved until you review it.")
    static var openAppWhenRun = true
    @Parameter(title: "Routine") var routine: VaultRoutine
    @Parameter(title: "Add return leg", default: false) var roundTrip: Bool
    @MainActor func perform() async throws -> some IntentResult & ProvidesDialog {
        try VaultQueue.enqueue(kind: "routine", routineId: routine.id, roundTrip: roundTrip)
        return .result(dialog: "Review the trip in MileVault before saving.")
    }
}
struct ReviewMileageIntent: AppIntent {
    static var title: LocalizedStringResource = "Review missed trips"
    static var openAppWhenRun = true
    @MainActor func perform() async throws -> some IntentResult {
        try VaultQueue.enqueue(kind: "review")
        return .result()
    }
}
struct StartMileageIntent: AppIntent {
    static var title: LocalizedStringResource = "Start a GPS trip"
    static var openAppWhenRun = true
    @MainActor func perform() async throws -> some IntentResult {
        try VaultQueue.enqueue(kind: "tracking")
        return .result()
    }
}
struct MileVaultShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: LogRoutineIntent(), phrases: ["Log \(\.$routine) in \(.applicationName)"], shortTitle: "Log routine", systemImageName: "car")
        AppShortcut(intent: ReviewMileageIntent(), phrases: ["Review trips in \(.applicationName)"], shortTitle: "Review trips", systemImageName: "checklist")
        AppShortcut(intent: StartMileageIntent(), phrases: ["Start GPS in \(.applicationName)"], shortTitle: "Start GPS", systemImageName: "location")
    }
}
