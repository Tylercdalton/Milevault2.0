// Widget extension target ONLY. Register milevault://review and milevault://tracking in app.
import WidgetKit
import SwiftUI
struct MileVaultEntry: TimelineEntry { let date: Date }
struct MileVaultProvider: TimelineProvider {
    func placeholder(in context: Context) -> MileVaultEntry { .init(date:Date()) }
    func getSnapshot(in context: Context, completion: @escaping (MileVaultEntry) -> Void) { completion(.init(date:Date())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<MileVaultEntry>) -> Void) {
        completion(Timeline(entries:[.init(date:Date())],policy:.never))
    }
}
struct MileVaultWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind:"MileVaultShortcuts",provider:MileVaultProvider()) { _ in
            VStack(alignment:.leading,spacing:12) {
                Text("MileVault").font(.headline)
                Link(destination:URL(string:"milevault://tracking")!) { Label("Start GPS",systemImage:"location.fill") }
                Link(destination:URL(string:"milevault://review")!) { Label("Review trips",systemImage:"checklist") }
            }.containerBackground(.background,for:.widget)
        }.configurationDisplayName("MileVault").description("Open tracking or missed trips.")
            .supportedFamilies([.systemMedium])
    }
}
