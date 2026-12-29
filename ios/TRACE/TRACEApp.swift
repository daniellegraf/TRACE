import SwiftUI
import UniformTypeIdentifiers
import CryptoKit

@main
struct TRACEApp: App {
    var body: some Scene {
        WindowGroup {
            TabView {
                TraceWebView()
                    .tabItem { Label("TRACE", systemImage: "signature") }
                OriginalFileCheck()
                    .tabItem { Label("File check", systemImage: "checkmark.shield") }
            }
            .preferredColorScheme(.dark)
        }
    }
}

/// A genuinely native, offline integrity utility. Never presents a matching
/// file hash as a verified signature, authorship, copyright or AI assessment.
struct OriginalFileCheck: View {
    @State private var choosing = false
    @State private var expected = ""
    @State private var observed = ""
    @State private var message = ""
    @State private var busy = false
    @State private var filename = ""

    private var normalized: String? {
        var value = expected.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        if value.hasPrefix("sha256:") { value.removeFirst(7) }
        return value.utf8.count == 64 && value.utf8.allSatisfy {
            (48...57).contains($0) || (97...102).contains($0)
        } ? value : nil
    }
    var body: some View {
        NavigationStack {
            Form {
                Section("Original artwork") {
                    Text("Select the original file to calculate its SHA-256 without uploading it.")
                    Button { choosing = true } label: { Label("Choose original", systemImage: "doc") }
                        .disabled(busy)
                    if busy { ProgressView("Calculating…") }
                    if !filename.isEmpty { Text(filename).foregroundStyle(.secondary) }
                    if !message.isEmpty { Text(message).foregroundStyle(.secondary) }
                    if !observed.isEmpty {
                        Text(observed).font(.footnote.monospaced()).textSelection(.enabled)
                        ShareLink(item: observed) { Label("Share file hash", systemImage: "square.and.arrow.up") }
                    }
                }
                Section("Compare to a TRACE image hash") {
                    TextField("64-character SHA-256", text: $expected, axis: .vertical)
                        .autocapitalization(.none).autocorrectionDisabled(true)
                        .font(.footnote.monospaced())
                    if !expected.isEmpty && normalized == nil { Text("Enter a valid SHA-256 image hash.").foregroundStyle(.orange) }
                    if let normalized, !observed.isEmpty {
                        Label(normalized == observed ? "File bytes match" : "File bytes differ",
                              systemImage: normalized == observed ? "checkmark.circle" : "xmark.circle")
                            .foregroundStyle(normalized == observed ? Color.green : Color.red)
                    }
                    Text("This compares exact file bytes only. Use TRACE's Verify view to validate a signed proof.")
                        .font(.footnote).foregroundStyle(.secondary)
                }
                Section("Device vault") {
                    Text("This app and Safari use separate local storage. Export an encrypted TRACE backup in your existing browser, then import it in this app before creating a new signing identity.")
                    Link("Open data disclosure", destination: URL(string:"https://traceverify.site/privacy")!)
                }
            }
            .navigationTitle("File integrity")
        }
        .fileImporter(isPresented:$choosing, allowedContentTypes:[.image]) { result in
            observed = ""; message = ""; filename = ""; busy = true
            switch result {
            case .failure(let error):
                busy = false; message = error.localizedDescription
            case .success(let url):
                filename = url.lastPathComponent
                Task {
                    do {
                        observed = try await Task.detached(priority:.userInitiated) { try hashFile(url) }.value
                    } catch { message = "Could not read the file. Try selecting it again." }
                    busy = false
                }
            }
        }
    }
}

private func hashFile(_ url: URL) throws -> String {
    let access = url.startAccessingSecurityScopedResource()
    defer { if access { url.stopAccessingSecurityScopedResource() } }
    let file = try FileHandle(forReadingFrom: url)
    defer { try? file.close() }
    var digest = SHA256()
    while let chunk = try file.read(upToCount: 1024 * 1024), !chunk.isEmpty { digest.update(data: chunk) }
    return digest.finalize().map { String(format:"%02x", $0) }.joined()
}
