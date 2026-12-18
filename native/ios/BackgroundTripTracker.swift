// Native background GPS for driving trips.
// Requires: Location (When In Use + Always), UIBackgroundModes location,
// NSLocation*UsageDescription strings, and Capacitor plugin registration.
// Does not invent mileage from motion, calendar, or straight-line gaps.
import CoreLocation
import Foundation

@objc final class BackgroundTripTracker: NSObject, CLLocationManagerDelegate {
    static let shared = BackgroundTripTracker()

    private let manager = CLLocationManager()
    /// All mutable trip state is read/written only on this queue.
    private let queue = DispatchQueue(label: "milevault.gps", qos: .userInitiated)
    private let storeKey = "mv.native.activeRoute"
    private let maxAccuracyMeters: CLLocationAccuracy = 65
    /// Matches web MAX_SPEED (~145 mph). Fixed meter jumps drop normal highway segments.
    private let maxSpeedMetersPerSecond: CLLocationSpeed = 65
    private let maxGapSeconds: TimeInterval = 45
    private let maxStaleSeconds: TimeInterval = 30
    private let maxFutureSeconds: TimeInterval = 5

    private var sessionId: String?
    private var segments: [[CLLocation]] = [[]]
    private var meters: CLLocationDistance = 0
    private var gaps = 0
    private var lastAccepted: CLLocation?
    /// After an impossible-speed rejection, the next valid fix re-anchors without bridging meters.
    private var breakPending = false
    private var startedAt: Date?
    private var paused = false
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
        queue.async { self.listeners.append(handler) }
    }

    func start() throws -> [String: Any] {
        let status = manager.authorizationStatus
        if status == .notDetermined {
            manager.requestAlwaysAuthorization()
        } else if status != .authorizedAlways && status != .authorizedWhenInUse {
            throw NSError(domain: "MileVaultGPS", code: 1, userInfo: [NSLocalizedDescriptionKey: "Location permission required"])
        }
        let snap: [String: Any] = try queue.sync {
            if sessionId != nil { return snapshot() }
            sessionId = UUID().uuidString
            segments = [[]]
            meters = 0
            gaps = 0
            lastAccepted = nil
            breakPending = false
            startedAt = Date()
            paused = false
            persistLocked()
            return snapshot()
        }
        manager.startUpdatingLocation()
        emit("started", snap)
        return snap
    }

    func stop() -> [String: Any] {
        manager.stopUpdatingLocation()
        let out: [String: Any] = queue.sync {
            let snap = snapshot(ended: true)
            clearPersistLocked()
            sessionId = nil
            paused = false
            lastAccepted = nil
            breakPending = false
            segments = [[]]
            meters = 0
            gaps = 0
            return snap
        }
        emit("stopped", out)
        return out
    }

    func pause() {
        let alreadyPaused: Bool = queue.sync { paused && sessionId != nil }
        if alreadyPaused { return }
        manager.stopUpdatingLocation()
        let snap: [String: Any] = queue.sync {
            guard sessionId != nil else { return snapshot() }
            paused = true
            // Drop anchor so distance while paused is never credited on resume.
            lastAccepted = nil
            breakPending = true
            if !segments.isEmpty { segments.append([]) }
            persistLocked()
            return snapshot()
        }
        emit("paused", snap)
    }

    func resume() {
        let active: Bool = queue.sync {
            guard sessionId != nil else { return false }
            paused = false
            lastAccepted = nil
            breakPending = true
            return true
        }
        guard active else { return }
        manager.startUpdatingLocation()
        emit("resumed", queue.sync { snapshot() })
    }

    func restoreIfNeeded() -> [String: Any]? {
        guard let data = UserDefaults.standard.data(forKey: storeKey),
              let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let id = json["id"] as? String, !id.isEmpty else { return nil }

        let snap: [String: Any] = queue.sync {
            sessionId = id
            meters = json["meters"] as? Double ?? 0
            gaps = json["gaps"] as? Int ?? 0
            paused = json["paused"] as? Bool ?? false
            breakPending = json["breakPending"] as? Bool ?? false
            if let iso = json["startedAt"] as? String {
                startedAt = ISO8601DateFormatter().date(from: iso)
            }
            segments = decodeSegments(json["segments"])
            lastAccepted = decodeLocation(json["lastAccepted"])
            return snapshot()
        }
        emit("restored", snap)
        if !(json["paused"] as? Bool ?? false) {
            manager.startUpdatingLocation()
        }
        return snap
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        emit("auth", ["status": authLabel(manager.authorizationStatus)])
        let shouldRun: Bool = queue.sync {
            sessionId != nil && !paused && (manager.authorizationStatus == .authorizedAlways || manager.authorizationStatus == .authorizedWhenInUse)
        }
        if shouldRun {
            manager.startUpdatingLocation()
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        queue.async { [weak self] in
            guard let self, self.sessionId != nil, !self.paused else { return }
            for location in locations {
                self.ingest(location)
            }
            self.persistLocked()
            self.emitLocked("update", self.snapshot())
        }
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        emit("error", ["message": error.localizedDescription])
    }

    private func ingest(_ location: CLLocation) {
        guard location.horizontalAccuracy >= 0, location.horizontalAccuracy <= maxAccuracyMeters else { return }
        let age = -location.timestamp.timeIntervalSinceNow
        if age > maxStaleSeconds || location.timestamp.timeIntervalSinceNow > maxFutureSeconds { return }
        // Keep lastAccepted across jump rejection so out-of-order / delayed fixes stay rejected.
        if let last = lastAccepted, location.timestamp <= last.timestamp { return }

        if breakPending {
            breakPending = false
            if segments.isEmpty || segments.last?.isEmpty == false { segments.append([]) }
            segments[segments.count - 1].append(location)
            lastAccepted = location
            return
        }

        if let last = lastAccepted {
            let dt = location.timestamp.timeIntervalSince(last.timestamp)
            let dist = location.distance(from: last)
            // Impossible speed: count a gap and require the next fix to re-anchor (no meters).
            if dt > 0 && (dist / dt) > maxSpeedMetersPerSecond {
                gaps += 1
                breakPending = true
                return
            }
            if dt > maxGapSeconds {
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
        let always = manager.authorizationStatus == .authorizedAlways
        return [
            "id": sessionId ?? "",
            "meters": meters,
            "miles": meters / 1609.344,
            "gaps": gaps,
            "points": segments.reduce(0) { $0 + $1.count },
            "segments": coords,
            "startedAt": ISO8601DateFormatter().string(from: startedAt ?? Date()),
            "ended": ended,
            "paused": paused,
            "backgroundCapable": always
        ]
    }

    private func persistLocked() {
        guard let sessionId else { return }
        var payload: [String: Any] = [
            "id": sessionId,
            "meters": meters,
            "gaps": gaps,
            "paused": paused,
            "breakPending": breakPending,
            "startedAt": ISO8601DateFormatter().string(from: startedAt ?? Date()),
            "segments": segments.map { seg in seg.map { ["lat": $0.coordinate.latitude, "lon": $0.coordinate.longitude] } }
        ]
        if let last = lastAccepted {
            payload["lastAccepted"] = encodeLocation(last)
        }
        if let data = try? JSONSerialization.data(withJSONObject: payload) {
            UserDefaults.standard.set(data, forKey: storeKey)
        }
    }

    private func clearPersistLocked() {
        UserDefaults.standard.removeObject(forKey: storeKey)
    }

    private func encodeLocation(_ location: CLLocation) -> [String: Any] {
        [
            "lat": location.coordinate.latitude,
            "lon": location.coordinate.longitude,
            "accuracy": location.horizontalAccuracy,
            // Epoch seconds keep sub-second precision across restore.
            "t": location.timestamp.timeIntervalSince1970
        ]
    }

    private func decodeLocation(_ raw: Any?) -> CLLocation? {
        guard let dict = raw as? [String: Any],
              let lat = dict["lat"] as? Double,
              let lon = dict["lon"] as? Double else { return nil }
        let accuracy = dict["accuracy"] as? Double ?? 20
        let when: Date
        if let epoch = dict["t"] as? Double {
            when = Date(timeIntervalSince1970: epoch)
        } else if let iso = dict["t"] as? String {
            let fmt = ISO8601DateFormatter()
            fmt.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
            if let parsed = fmt.date(from: iso) {
                when = parsed
            } else if let parsed = ISO8601DateFormatter().date(from: iso) {
                when = parsed
            } else {
                return nil
            }
        } else {
            // Legacy checkpoints without timestamps: clear the anchor so the next fix starts a gap.
            return nil
        }
        return CLLocation(
            coordinate: CLLocationCoordinate2D(latitude: lat, longitude: lon),
            altitude: 0,
            horizontalAccuracy: accuracy,
            verticalAccuracy: -1,
            timestamp: when
        )
    }

    private func decodeSegments(_ raw: Any?) -> [[CLLocation]] {
        guard let rows = raw as? [[Any]] else { return [[]] }
        let decoded: [[CLLocation]] = rows.map { seg in
            seg.compactMap { point -> CLLocation? in
                if let dict = point as? [String: Any],
                   let lat = dict["lat"] as? Double,
                   let lon = dict["lon"] as? Double {
                    return CLLocation(latitude: lat, longitude: lon)
                }
                if let pair = point as? [Double], pair.count >= 2 {
                    return CLLocation(latitude: pair[0], longitude: pair[1])
                }
                return nil
            }
        }
        return decoded.isEmpty ? [[]] : decoded
    }

    /// Safe from any thread. Never call `queue.sync` from inside `queue` work.
    private func emit(_ name: String, _ body: [String: Any]) {
        queue.async { self.emitLocked(name, body) }
    }

    private func emitLocked(_ name: String, _ body: [String: Any]) {
        let handlers = listeners
        DispatchQueue.main.async { handlers.forEach { $0(name, body) } }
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
