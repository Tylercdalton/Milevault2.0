// Native background GPS for driving trips.
// Requires: Location (When In Use + Always), UIBackgroundModes location,
// NSLocation*UsageDescription strings, and Capacitor plugin registration.
// Does not invent mileage from motion, calendar, or straight-line gaps.
import CoreLocation
import Foundation

@objc final class BackgroundTripTracker: NSObject, CLLocationManagerDelegate {
    static let shared = BackgroundTripTracker()

    private let manager = CLLocationManager()
    private let queue = DispatchQueue(label: "milevault.gps", qos: .utility)
    private let storeKey = "mv.native.activeRoute"
    private let maxAccuracyMeters: CLLocationAccuracy = 65
    private let maxJumpMeters: CLLocationDistance = 250
    private let maxGapSeconds: TimeInterval = 45

    private(set) var sessionId: String?
    private var segments: [[CLLocation]] = [[]]
    private var meters: CLLocationDistance = 0
    private var gaps = 0
    private var lastAccepted: CLLocation?
    private var startedAt: Date?
    private var listeners: [(String, [String: Any]) -> Void] = []

    private override init() {
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyBestForNavigation
        manager.distanceFilter = 8
        manager.activityType = .automotiveNavigation
        manager.pausesLocationUpdatesAutomatically = false
        manager.allowsBackgroundLocationUpdates = true
        manager.showsBackgroundLocationIndicator = true
    }

    func onEvent(_ handler: @escaping (String, [String: Any]) -> Void) {
        listeners.append(handler)
    }

    func start() throws -> [String: Any] {
        if sessionId != nil { return snapshot() }
        let status = manager.authorizationStatus
        if status == .notDetermined {
            manager.requestAlwaysAuthorization()
        } else if status != .authorizedAlways && status != .authorizedWhenInUse {
            throw NSError(domain: "MileVaultGPS", code: 1, userInfo: [NSLocalizedDescriptionKey: "Location permission required"])
        }
        sessionId = UUID().uuidString
        segments = [[]]
        meters = 0
        gaps = 0
        lastAccepted = nil
        startedAt = Date()
        manager.startUpdatingLocation()
        persist()
        emit("started", snapshot())
        return snapshot()
    }

    func stop() -> [String: Any] {
        manager.stopUpdatingLocation()
        let out = snapshot(ended: true)
        clearPersist()
        sessionId = nil
        emit("stopped", out)
        return out
    }

    func pause() {
        manager.stopUpdatingLocation()
        if !segments.isEmpty { segments.append([]) }
        persist()
        emit("paused", snapshot())
    }

    func resume() {
        guard sessionId != nil else { return }
        manager.startUpdatingLocation()
        emit("resumed", snapshot())
    }

    func restoreIfNeeded() -> [String: Any]? {
        guard let data = UserDefaults.standard.data(forKey: storeKey),
              let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let id = json["id"] as? String else { return nil }
        sessionId = id
        meters = json["meters"] as? Double ?? 0
        gaps = json["gaps"] as? Int ?? 0
        if let iso = json["startedAt"] as? String {
            startedAt = ISO8601DateFormatter().date(from: iso)
        }
        emit("restored", snapshot())
        manager.startUpdatingLocation()
        return snapshot()
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        emit("auth", ["status": authLabel(manager.authorizationStatus)])
        if sessionId != nil, manager.authorizationStatus == .authorizedAlways || manager.authorizationStatus == .authorizedWhenInUse {
            manager.startUpdatingLocation()
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        queue.async { [weak self] in
            guard let self, self.sessionId != nil else { return }
            for location in locations {
                self.ingest(location)
            }
            self.persist()
            self.emit("update", self.snapshot())
        }
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        emit("error", ["message": error.localizedDescription])
    }

    private func ingest(_ location: CLLocation) {
        guard location.horizontalAccuracy >= 0, location.horizontalAccuracy <= maxAccuracyMeters else { return }
        if let last = lastAccepted {
            let dt = location.timestamp.timeIntervalSince(last.timestamp)
            let dist = location.distance(from: last)
            if dt > maxGapSeconds || dist > maxJumpMeters {
                gaps += 1
                segments.append([])
                lastAccepted = location
                segments[segments.count - 1].append(location)
                return
            }
            meters += dist
        }
        if segments.isEmpty { segments = [[]] }
        segments[segments.count - 1].append(location)
        lastAccepted = location
    }

    private func snapshot(ended: Bool = false) -> [String: Any] {
        let coords = segments.map { seg in seg.map { [$0.coordinate.latitude, $0.coordinate.longitude] } }
        return [
            "id": sessionId ?? "",
            "meters": meters,
            "miles": meters / 1609.344,
            "gaps": gaps,
            "points": segments.reduce(0) { $0 + $1.count },
            "segments": coords,
            "startedAt": ISO8601DateFormatter().string(from: startedAt ?? Date()),
            "ended": ended,
            "backgroundCapable": true
        ]
    }

    private func persist() {
        guard let sessionId else { return }
        let payload: [String: Any] = [
            "id": sessionId,
            "meters": meters,
            "gaps": gaps,
            "startedAt": ISO8601DateFormatter().string(from: startedAt ?? Date())
        ]
        if let data = try? JSONSerialization.data(withJSONObject: payload) {
            UserDefaults.standard.set(data, forKey: storeKey)
        }
    }

    private func clearPersist() {
        UserDefaults.standard.removeObject(forKey: storeKey)
    }

    private func emit(_ name: String, _ body: [String: Any]) {
        DispatchQueue.main.async { self.listeners.forEach { $0(name, body) } }
    }

    private func authLabel(_ status: CLAuthorizationStatus) -> String {
        switch status {
        case .authorizedAlways: return "always"
        case .authorizedWhenInUse: return "whenInUse"
        case .denied: return "denied"
        case .restricted: return "restricted"
        case .notDetermined: return "notDetermined"
        @unknown default: return "unknown"
        }
    }
}
