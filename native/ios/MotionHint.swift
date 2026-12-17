// Optional foreground hint. No distance is ever fabricated from motion.
// Add NSMotionUsageDescription and visible consent before starting.
import CoreMotion
import Foundation
final class MotionHint {
    private let manager = CMMotionActivityManager()
    private var previous = false
    func start(onDrivingHint:@escaping () -> Void) {
        guard CMMotionActivityManager.isActivityAvailable() else { return }
        manager.startActivityUpdates(to:.main) { [weak self] activity in
            guard let self, let activity else { return }
            let driving = activity.automotive && activity.confidence != .low
            if driving && !self.previous { onDrivingHint() }
            self.previous=driving
        }
    }
    func stop() { manager.stopActivityUpdates(); previous=false }
}
