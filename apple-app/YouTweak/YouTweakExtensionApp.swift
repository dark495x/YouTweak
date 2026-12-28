import Foundation
import SwiftUI
import SafariServices

#if os(macOS)
import AppKit
#elseif os(iOS)
import UIKit
#endif

private let safariExtensionIdentifier = "com.yttweak.appleapp.Extension"
private let appVersion = bundleBuildInfoValue("CFBundleShortVersionString", fallback: "unknown")
private let buildNumber = bundleBuildInfoValue("CFBundleVersion", fallback: "unknown")
private let githubRepositoryURL = URL(string: "https://github.com/dark495x/YouTweak")!
private let appBuildDate = bundleBuildInfoValue("YTTweakBuildDate", fallback: "unknown")
private let appCommitID = bundleBuildInfoValue("YTTweakCommitID", fallback: "unknown")
private let appCommitURL = URL(
    string: bundleBuildInfoValue("YTTweakCommitURL", fallback: githubRepositoryURL.absoluteString)
) ?? githubRepositoryURL

#if os(macOS)
private func openInSafari(_ url: URL, label: String) {
    AppDebugLog.write("Opening \(label) in Safari: \(url.absoluteString)")
    NSWorkspace.shared.open(
        [url],
        withApplicationAt: URL(fileURLWithPath: "/Applications/Safari.app"),
        configuration: NSWorkspace.OpenConfiguration()
    ) { _, error in
        if let error {
            NSLog("Failed to open %@ in Safari: %@", label, error.localizedDescription)
        } else {
            AppDebugLog.write("Opening \(label) in Safari completed.")
        }
    }
}
#endif

private func bundleBuildInfoValue(_ key: String, fallback: String) -> String {
    guard let value = Bundle.main.object(forInfoDictionaryKey: key) as? String else {
        return fallback
    }

    let trimmedValue = value.trimmingCharacters(in: .whitespacesAndNewlines)
    if trimmedValue.isEmpty || trimmedValue.contains("$(") {
        return fallback
    }

    return trimmedValue
}

private enum AppDebugLog {
    static func write(_ message: String) {
        let line = "[YouTweak] \(message)"
        if let data = "\(line)\n".data(using: .utf8) {
            FileHandle.standardError.write(data)
        }
    }
}

private enum L10n {
    static let supportedLanguages = [
        "ar-SA",
        "bn-BD",
        "de-DE",
        "en-US",
        "es-ES",
        "fa-IR",
        "fr-FR",
        "hi-IN",
        "id-ID",
        "it-IT",
        "ja-JP",
        "ko-KR",
        "mr-IN",
        "ms-MY",
        "pa-PK",
        "pt-BR",
        "ru-RU",
        "ta-IN",
        "te-IN",
        "th-TH",
        "tr-TR",
        "uk-UA",
        "vi-VN",
        "zh-CN",
        "zh-TW",
    ]

    static let defaultLanguageCode = preferredLanguageCode()

    private static let fallbackLanguage = "zh-CN"
    private static let bundledStrings = Dictionary(
        uniqueKeysWithValues: supportedLanguages.compactMap { language -> (String, [String: String])? in
            guard let strings = loadStrings(for: language) else { return nil }
            return (language, strings)
        }
    )
    private static let fallbackStrings = bundledStrings[fallbackLanguage] ?? [:]

    static func t(_ key: String, language: String? = nil) -> String {
        let language = language ?? defaultLanguageCode
        return bundledStrings[language]?[key] ?? fallbackStrings[key] ?? key
    }

    static func format(_ key: String, language: String? = nil, _ arguments: CVarArg...) -> String {
        String(format: t(key, language: language), arguments: arguments)
    }

    private static func loadStrings(for language: String) -> [String: String]? {
        guard let url = Bundle.main.url(
            forResource: language,
            withExtension: "json",
            subdirectory: "assets/i18n"
        ) else {
            return nil
        }

        do {
            let data = try Data(contentsOf: url)
            return try JSONDecoder().decode([String: String].self, from: data)
        } catch {
            NSLog("Failed to load app localization %@: %@", language, error.localizedDescription)
            return nil
        }
    }

    private static func preferredLanguageCode() -> String {
        for rawLanguage in Locale.preferredLanguages {
            let normalized = rawLanguage.replacingOccurrences(of: "_", with: "-")

            if supportedLanguages.contains(normalized) {
                return normalized
            }

            if normalized.hasPrefix("zh-Hant") || normalized.hasPrefix("zh-TW") || normalized.hasPrefix("zh-HK") {
                return "zh-TW"
            }

            if normalized.hasPrefix("zh-Hans") || normalized.hasPrefix("zh-CN") {
                return "zh-CN"
            }

            let languageCode = normalized.split(separator: "-").first.map(String.init) ?? normalized
            if languageCode == "zh" {
                return "zh-CN"
            }

            if languageCode == "pt" {
                return "pt-BR"
            }

            if let matchedLanguage = supportedLanguages.first(where: { $0.hasPrefix("\(languageCode)-") }) {
                return matchedLanguage
            }
        }

        return fallbackLanguage
    }
}

@main
struct YouTweakExtensionApp: App {
    #if os(macOS)
    @NSApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate
    #endif

    var body: some Scene {
        WindowGroup {
            YouTweakHomeView()
        }
        #if os(macOS)
        .windowStyle(.hiddenTitleBar)
        #endif
    }
}

#if os(macOS)
private final class AppDelegate: NSObject, NSApplicationDelegate {
    func applicationDidFinishLaunching(_ notification: Notification) {
        if let image = bundleIconImage {
            NSApplication.shared.applicationIconImage = image
        }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        true
    }

    private var bundleIconImage: NSImage? {
        let iconNames = ["CFBundleIconFile", "CFBundleIconName"]
            .compactMap { Bundle.main.object(forInfoDictionaryKey: $0) as? String }

        for iconName in iconNames {
            let resourceName = iconName.hasSuffix(".icns")
                ? String(iconName.dropLast(5))
                : iconName

            if let iconURL = Bundle.main.url(forResource: resourceName, withExtension: "icns"),
               let image = NSImage(contentsOf: iconURL) {
                return image
            }
        }

        return NSImage(named: NSImage.applicationIconName)
    }
}
#endif

private extension Color {
    init(rgb: UInt32) {
        self.init(.sRGB, red: Double(rgb >> 16) / 255, green: Double((rgb >> 8) & 0xff) / 255, blue: Double(rgb & 0xff) / 255)
    }
}

private extension ColorScheme {
    var ink: Color { Color(rgb: self == .dark ? 0xf5f4fa : 0x211d39) }
    var detail: Color { Color(rgb: self == .dark ? 0xa4a7ba : 0x676b7c) }
    var metadata: Color { Color(rgb: self == .dark ? 0x767a8f : 0x8b8fa3) }
    var shortcut: Color { Color(rgb: self == .dark ? 0xc8c4dc : 0x4a4366) }
    var accent: Color { Color(rgb: self == .dark ? 0xc48bff : 0x8d37ff) }
    var accentFill: Color { self == .dark ? Color(rgb: 0xb978ff).opacity(0.16) : Color(rgb: 0xf4eaff) }
    var success: Color { Color(rgb: self == .dark ? 0x34d399 : 0x16764f) }
    var successFill: Color { self == .dark ? success.opacity(0.15) : Color(rgb: 0xe4f7ee) }
}

private struct HomeBackground: View {
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let dark = theme == .dark
        ZStack {
            Color(rgb: dark ? 0x111019 : 0xfff8fa)
            EllipticalGradient(
                colors: [Color(rgb: dark ? 0xff4d8d : 0xfde2e8), .clear],
                center: UnitPoint(x: 0.08, y: 0.12), endRadiusFraction: 0.78
            )
            .opacity(dark ? 0.13 : 1)
            EllipticalGradient(
                colors: [Color(rgb: dark ? 0x8d57ff : 0xe7e2ff), .clear],
                center: UnitPoint(x: 0.92, y: 0.12), endRadiusFraction: 0.82
            )
            .opacity(dark ? 0.16 : 1)
            EllipticalGradient(
                colors: [Color(rgb: dark ? 0xb94089 : 0xffe8de), .clear],
                center: UnitPoint(x: 0.06, y: 0.92), endRadiusFraction: 0.82
            )
            .opacity(dark ? 0.12 : 1)
            EllipticalGradient(
                colors: [Color(rgb: dark ? 0x7966ff : 0xdce5ff), .clear],
                center: UnitPoint(x: 0.94, y: 0.90), endRadiusFraction: 0.86
            )
            .opacity(dark ? 0.15 : 1)
        }
        .ignoresSafeArea()
    }
}

private struct PanelBackground: View {
    let primary: Bool
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

    var body: some View {
        let dark = theme == .dark
        let shape = RoundedRectangle(cornerRadius: 24, style: .continuous)
        let tint = dark ? Color(rgb: primary ? 0x1e1b2c : 0x191625) : .white
        let opacity = dark ? (primary ? 0.82 : 0.62) : (primary ? 0.86 : 0.72)
        let edge = dark
            ? [Color.white.opacity(0.14), .white.opacity(0.07)]
            : [Color.white.opacity(0.95), theme.ink.opacity(primary ? 0.08 : 0.055)]
        shape.fill(.ultraThinMaterial)
            .overlay(shape.fill(tint.opacity(reduceTransparency ? 1 : opacity)))
            .overlay(shape.strokeBorder(LinearGradient(colors: edge, startPoint: .top, endPoint: .bottom), lineWidth: 1))
            .shadow(
                color: dark ? .black.opacity(primary ? 0.24 : 0.14) : theme.ink.opacity(primary ? 0.08 : 0.055),
                radius: primary ? 18 : 12, y: primary ? 8 : 4
            )
    }
}

private struct YouTweakHomeView: View {
    @Environment(\.colorScheme) private var theme
    #if DEBUG
    @State private var languageCode = L10n.defaultLanguageCode
    #else
    private let languageCode = L10n.defaultLanguageCode
    #endif

    var body: some View {
        GeometryReader { geometry in
            #if os(macOS)
            let split = true
            let roomy = false
            let compact = false
            let width: CGFloat = 716
            #else
            let size = geometry.size
            let portrait = size.width >= 600 && size.height >= size.width
            let split = size.width >= 760 && size.width > size.height
            let roomy = portrait || (split && size.height >= 600)
            let compact = size.height < 500
            let width = split ? min(size.width * 0.84, 860)
                : portrait ? min(size.width * 0.66, 580) : max(0, min(size.width - 40, 580))
            #endif
            ScrollView(.vertical, showsIndicators: false) {
                Group {
                    if split {
                        HStack(spacing: roomy ? 32 : 24) {
                            VStack(spacing: compact ? 20 : 48) {
                                BrandHeader(languageCode: languageCode, roomy: roomy)
                                BuildInfoFooterView()
                            }
                            .frame(width: (width - (roomy ? 32 : 24)) * 0.37)
                            actions(roomy: roomy, compact: compact)
                        }
                    } else {
                        VStack(spacing: roomy ? 42 : 28) {
                            BrandHeader(languageCode: languageCode, roomy: roomy)
                            actions(roomy: roomy, compact: compact)
                            BuildInfoFooterView()
                        }
                    }
                }
                .frame(width: width)
                .padding(.vertical, compact ? 10 : 20)
                .frame(maxWidth: .infinity, minHeight: geometry.size.height)
            }
            #if os(iOS)
            .scrollBounceBehavior(.basedOnSize)
            #endif
        }
        #if DEBUG
        .safeAreaInset(edge: .top, spacing: 0) {
            DebugLanguagePicker(languageCode: $languageCode)
        }
        #endif
        .foregroundStyle(theme.ink)
        .background(HomeBackground())
        #if os(macOS)
        .ignoresSafeArea()
        .frame(idealWidth: 780, idealHeight: 470)
        .background(WindowConfigurator())
        #endif
        .environment(\.layoutDirection, .leftToRight)
    }

    private func actions(roomy: Bool, compact: Bool) -> some View {
        VStack(spacing: roomy ? 24 : (compact ? 12 : 16)) {
            #if os(iOS)
            SetupSteps(languageCode: languageCode, roomy: roomy)
            #else
            SafariSettingsView(languageCode: languageCode)
            #endif
            FooterLinksView(languageCode: languageCode, roomy: roomy)
        }
        .frame(maxWidth: .infinity)
    }
}

#if DEBUG
private struct DebugLanguagePicker: View {
    @Binding var languageCode: String
    @Environment(\.colorScheme) private var theme

    var body: some View {
        Picker("Language", selection: $languageCode) {
            ForEach(L10n.supportedLanguages, id: \.self) { language in
                Text(verbatim: language).tag(language)
            }
        }
        .labelsHidden()
        .pickerStyle(.menu)
        .controlSize(.small)
        .lineLimit(1)
        .fixedSize()
        .frame(minWidth: 110)
        .tint(theme.accent)
        .padding(4)
        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 9))
        .padding(.vertical, 4)
        .frame(maxWidth: .infinity)
    }
}
#endif

private struct BrandHeader: View {
    let languageCode: String
    let roomy: Bool
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let dark = theme == .dark
        #if os(macOS)
        let iconSize: CGFloat = 88
        let titleSize: CGFloat = 34
        #else
        let iconSize: CGFloat = roomy ? 112 : 80
        let titleSize: CGFloat = roomy ? 36 : 28
        #endif
        let tile = RoundedRectangle(cornerRadius: roomy ? 26 : 20, style: .continuous)
        VStack(spacing: 0) {
            ExtensionIconView(size: iconSize * 0.84, cornerRadius: 14)
                .frame(width: iconSize, height: iconSize)
                .background(tile.fill(Color(rgb: dark ? 0x292639 : 0xffffff)))
                .overlay(tile.strokeBorder(dark ? .white.opacity(0.16) : theme.ink.opacity(0.08), lineWidth: 1))
                .shadow(color: dark ? .black.opacity(0.28) : theme.ink.opacity(0.085), radius: 4, y: 3)
                .background {
                    RadialGradient(
                        colors: [Color(rgb: 0xff4d8d), Color(rgb: 0xa84dff).opacity(0.53), .clear],
                        center: .center, startRadius: iconSize * 0.26, endRadius: iconSize * 1.24
                    )
                    .opacity(dark ? 0.20 : 0.18)
                    .frame(width: iconSize * 2.5, height: iconSize * 2.5)
                }
                .accessibilityHidden(true)
                .padding(.bottom, 20)

            HStack(spacing: 0) {
                Text(verbatim: "You").tracking(-0.5)
                Text(verbatim: "Tweak").tracking(-0.5)
                    .foregroundStyle(LinearGradient(
                        colors: [Color(rgb: 0xff4d8d), Color(rgb: dark ? 0xbf7cff : 0xa84dff)],
                        startPoint: .leading, endPoint: .trailing
                    ))
            }
            .font(.system(size: titleSize, weight: .bold, design: .rounded))
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("YouTweak")
            .accessibilityAddTraits(.isHeader)

            Text(L10n.t("home.subtitle", language: languageCode))
                .font(.system(size: roomy ? 16 : 15))
                .foregroundStyle(theme.detail)
                .padding(.top, 7)
        }
        .multilineTextAlignment(.center)
        .fixedSize(horizontal: false, vertical: true)
    }
}

#if os(iOS)
private struct SetupSteps: View {
    let languageCode: String
    let roomy: Bool
    @Environment(\.colorScheme) private var theme
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    private var inset: CGFloat { roomy ? 22 : 16 }

    var body: some View {
        VStack(spacing: 0) {
            step(1, icon: "puzzlepiece.extension.fill", key: "enable", anchor: "safari-enable")
            Rectangle()
                .fill(theme == .dark ? .white.opacity(0.09) : theme.ink.opacity(0.08))
                .frame(height: 1)
                .padding(.leading, inset + 40 + 12)
                .padding(.trailing, inset)
            step(2, icon: "slider.horizontal.3", key: "authorize", anchor: "safari-setting")
        }
        .padding(.vertical, roomy ? 6 : 0)
        .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
        .background(PanelBackground(primary: true))
    }

    private func step(_ number: Int, icon: String, key: String, anchor: String) -> some View {
        Button {
            UIApplication.shared.open(documentationURL("help/ios.md#\(anchor)", language: languageCode))
        } label: {
            HStack(spacing: 12) {
                Image(systemName: icon)
                    .font(.system(size: 19, weight: .medium))
                    .foregroundStyle(theme.accent)
                    .frame(width: 40, height: 40)
                    .background(theme.accentFill, in: RoundedRectangle(cornerRadius: 11, style: .continuous))
                    .accessibilityHidden(true)
                    .overlay(alignment: .bottomTrailing) {
                        Text(verbatim: String(number))
                            .font(.system(size: 10, weight: .bold, design: .rounded))
                            .foregroundStyle(.white)
                            .frame(width: 16, height: 16)
                            .background(Color(rgb: 0x8035df), in: Circle())
                            .offset(x: 3, y: 3)
                    }
                VStack(alignment: .leading, spacing: 4) {
                    Text(L10n.t("ios.title.\(key)", language: languageCode))
                        .font(.headline)
                        .foregroundStyle(theme.ink)
                    Text(L10n.t("ios.instruction.\(key)", language: languageCode))
                        .font(.subheadline)
                        .lineSpacing(3)
                        .foregroundStyle(theme.detail)
                }
                .multilineTextAlignment(.leading)
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity, alignment: .leading)
                if !dynamicTypeSize.isAccessibilitySize {
                    Image(systemName: "arrow.up.right")
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(theme.accent)
                        .frame(width: 26, height: 26)
                        .background(theme.accent.opacity(0.08), in: Circle())
                        .accessibilityHidden(true)
                }
            }
            .padding(.horizontal, inset)
            .padding(.vertical, 14)
            .contentShape(Rectangle())
        }
        .buttonStyle(StepButtonStyle())
        .accessibilityAddTraits(.isLink)
    }
}

private struct StepButtonStyle: ButtonStyle {
    @Environment(\.colorScheme) private var theme

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .background(theme.accent.opacity(configuration.isPressed ? 0.08 : 0))
            .animation(.easeOut(duration: 0.12), value: configuration.isPressed)
    }
}
#elseif os(macOS)
private struct WindowConfigurator: NSViewRepresentable {
    final class WindowAnchor: NSView {
        override func viewDidMoveToWindow() {
            super.viewDidMoveToWindow()
            DispatchQueue.main.async { [weak self] in
                self?.configureWindow()
            }
        }

        private func configureWindow() {
            guard let window else { return }
            window.titleVisibility = .hidden
            window.titlebarAppearsTransparent = true
            window.titlebarSeparatorStyle = .none
            window.styleMask.insert(.fullSizeContentView)
            window.styleMask.remove(.resizable)
            window.isMovableByWindowBackground = true
            let size = NSSize(width: 780, height: 470)
            window.minSize = size
            window.maxSize = size
            window.setFrame(NSRect(origin: window.frame.origin, size: size), display: true)
            window.center()
        }
    }

    func makeNSView(context: Context) -> NSView { WindowAnchor() }
    func updateNSView(_ nsView: NSView, context: Context) {}
}

private struct SafariSettingsView: View {
    let languageCode: String
    @Environment(\.colorScheme) private var theme
    @State private var statusText: String?
    @State private var isOpeningSafari = false
    @State private var isEnabled: Bool?
    @State private var request = 0

    private func refreshStatus(attempt: Int = 0) {
        isEnabled = nil
        request += 1
        SFSafariExtensionManager.getStateOfSafariExtension(withIdentifier: safariExtensionIdentifier) { [request] state, error in
            guard request == self.request else { return }
            if let state, error == nil {
                isEnabled = state.isEnabled
            } else if attempt < 2 {
                // Safari may still be registering the extension on first launch or after an update.
                DispatchQueue.main.asyncAfter(deadline: .now() + (attempt == 0 ? 0.35 : 0.85)) {
                    guard request == self.request else { return }
                    refreshStatus(attempt: attempt + 1)
                }
            } else {
                AppDebugLog.write("Safari extension state unavailable: \(String(describing: error))")
            }
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 10) {
                Text(isEnabled == true ? "YouTweak · Safari" : L10n.t("mac.instruction.enable", language: languageCode))
                    .font(.system(size: 17, weight: .semibold))
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: .infinity, alignment: .leading)
                if let isEnabled {
                    HStack(spacing: 6) {
                        Circle().frame(width: 6, height: 6)
                        Text(L10n.t(isEnabled ? "mac.status.enabled" : "mac.status.disabled", language: languageCode))
                            .font(.system(size: 11, weight: .semibold))
                    }
                    .foregroundStyle(isEnabled ? theme.success : theme.accent)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 5)
                    .background(isEnabled ? theme.successFill : theme.accentFill, in: Capsule())
                    .fixedSize()
                }
            }
            Text(L10n.t(isEnabled == true ? "mac.instruction.enabled" : "mac.instruction.authorize", language: languageCode))
                .font(.system(size: 13))
                .foregroundStyle(theme.detail)
                .lineSpacing(3)

            Button {
                isOpeningSafari = true
                statusText = nil
                SFSafariApplication.showPreferencesForExtension(withIdentifier: safariExtensionIdentifier) { error in
                    DispatchQueue.main.async {
                        isOpeningSafari = false
                        if let error {
                            statusText = L10n.format("status.openSafariPreferencesFailed", language: languageCode, error.localizedDescription)
                        } else {
                            NSApplication.shared.terminate(nil)
                        }
                    }
                }
            } label: {
                Label(L10n.t("button.openExtensionSettings", language: languageCode), systemImage: "safari")
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(theme == .dark ? theme.accent : Color(rgb: 0x7135b5))
                    .multilineTextAlignment(.center)
                    .lineLimit(2)
                    .minimumScaleFactor(0.85)
                    .padding(.horizontal, 12)
                    .frame(maxWidth: .infinity)
                    .frame(height: 44)
                    .contentShape(Rectangle())
            }
            .buttonStyle(HomeButtonStyle(kind: .settings))
            .disabled(isOpeningSafari)
            .padding(.top, 4)

            if let statusText {
                Text(statusText)
                    .foregroundStyle(.red)
            }
        }
        .fixedSize(horizontal: false, vertical: true)
        .padding(22)
        .background(PanelBackground(primary: true))
        .onAppear { refreshStatus() }
        .onReceive(NotificationCenter.default.publisher(for: NSApplication.didBecomeActiveNotification)) { _ in
            refreshStatus()
        }
    }
}
#endif

private struct ExtensionIconView: View {
    let size: CGFloat
    let cornerRadius: CGFloat

    var body: some View {
        Group {
            #if os(macOS)
            if let image = extensionIconImage {
                Image(nsImage: image)
                    .resizable()
                    .interpolation(.high)
                    .scaledToFit()
            } else {
                fallbackIcon
            }
            #else
            if let image = extensionIconImage {
                Image(uiImage: image)
                    .resizable()
                    .interpolation(.high)
                    .scaledToFit()
            } else {
                fallbackIcon
            }
            #endif
        }
        .frame(width: size, height: size)
        .clipShape(RoundedRectangle(cornerRadius: cornerRadius, style: .continuous))
    }

    private var fallbackIcon: some View {
        RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
            .fill(Color(rgb: 0xff4d8d))
    }

    #if os(macOS)
    private var extensionIconImage: NSImage? {
        ExtensionIconSource.nsImage
    }
    #else
    private var extensionIconImage: UIImage? {
        ExtensionIconSource.uiImage
    }
    #endif
}

private enum ExtensionIconSource {
    #if os(macOS)
    static var nsImage: NSImage? {
        for iconURL in iconURLs {
            if let image = NSImage(contentsOf: iconURL) {
                return image
            }
        }

        return NSImage(named: NSImage.applicationIconName)
    }
    #elseif os(iOS)
    static var uiImage: UIImage? {
        for iconURL in iconURLs {
            if let image = UIImage(contentsOfFile: iconURL.path) {
                return image
            }
        }

        return nil
    }
    #endif

    private static var iconURLs: [URL] {
        [
            bundledExtensionIconURL,
            outputIconURL,
        ].compactMap { $0 }
    }

    private static var outputIconURL: URL? {
        guard let iconsDirectory = outputIconsDirectory else { return nil }
        return preferredIconURL(in: iconsDirectory)
    }

    private static var outputIconsDirectory: URL? {
        let outputName: String
        #if DEBUG
        outputName = "safari-mv2-dev"
        #else
        outputName = "safari-mv2"
        #endif

        for projectRoot in localProjectRootCandidates {
            let iconsDirectory = projectRoot
                .appendingPathComponent(".output", isDirectory: true)
                .appendingPathComponent(outputName, isDirectory: true)
                .appendingPathComponent("icons", isDirectory: true)

            if FileManager.default.fileExists(atPath: iconsDirectory.path) {
                return iconsDirectory
            }
        }

        return nil
    }

    private static var bundledExtensionIconURL: URL? {
        guard let plugInsURL = Bundle.main.builtInPlugInsURL else { return nil }
        let extensionURL = plugInsURL.appendingPathComponent("YouTweakExtension.appex")
        guard let iconsDirectory = Bundle(url: extensionURL)?
            .resourceURL?
            .appendingPathComponent("icons", isDirectory: true)
        else {
            return nil
        }

        return preferredIconURL(in: iconsDirectory)
    }

    private static var localProjectRootCandidates: [URL] {
        var roots: [URL] = []
        let startURLs = [
            URL(fileURLWithPath: FileManager.default.currentDirectoryPath, isDirectory: true),
            Bundle.main.executableURL,
            Bundle.main.bundleURL,
            Bundle.main.resourceURL,
        ].compactMap { $0 }

        for startURL in startURLs {
            var currentURL = startURL

            for _ in 0..<12 {
                if currentURL.lastPathComponent == "apple-app" {
                    roots.append(currentURL.deletingLastPathComponent())
                    break
                }

                let parentURL = currentURL.deletingLastPathComponent()
                if parentURL.path == currentURL.path {
                    break
                }
                currentURL = parentURL
            }
        }

        return roots.reduce(into: []) { uniqueRoots, root in
            if !uniqueRoots.contains(where: { $0.standardizedFileURL == root.standardizedFileURL }) {
                uniqueRoots.append(root)
            }
        }
    }

    private static func preferredIconURL(in iconsDirectory: URL) -> URL? {
        for iconSize in ["1024", "512", "256", "128", "64", "48", "32", "16"] {
            let url = iconsDirectory.appendingPathComponent("\(iconSize).png")
            if FileManager.default.fileExists(atPath: url.path) {
                return url
            }
        }

        return nil
    }
}

private func documentationURL(_ path: String, language: String) -> URL {
    let directory: String
    if language.hasPrefix("zh") {
        directory = "docs/zh-cn/"
    } else if language.hasPrefix("ja") {
        directory = "docs/ja/"
    } else if path.hasPrefix("help/") {
        directory = "docs/en/"
    } else {
        directory = ""
    }
    return URL(string: "\(githubRepositoryURL.absoluteString)/blob/main/\(directory)\(path)")!
}

private struct HomeButtonStyle: ButtonStyle {
    enum Kind { case settings, shortcut, version }

    let kind: Kind
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var hovered = false

    func makeBody(configuration: Configuration) -> some View {
        let active = hovered || configuration.isPressed
        let tile = RoundedRectangle(cornerRadius: 12, style: .continuous)
        configuration.label
            .foregroundStyle(active ? theme.accent : (kind == .version ? theme.detail : theme.shortcut))
            .background {
                if kind == .settings {
                    tile.fill(theme.accentFill)
                        .overlay(tile.fill(theme.accent.opacity(configuration.isPressed ? 0.12 : (hovered ? 0.06 : 0))))
                        .overlay(tile.strokeBorder(theme.accent.opacity(0.16), lineWidth: 1))
                } else if kind == .shortcut {
                    let resting = theme == .dark ? Color.white.opacity(0.05) : theme.ink.opacity(0.032)
                    let highlighted = theme == .dark ? Color(rgb: 0xb978ff).opacity(0.18) : theme.accentFill
                    tile.fill(active ? highlighted : resting)
                }
            }
            .scaleEffect(configuration.isPressed && !reduceMotion ? 0.985 : 1)
            .animation(.easeOut(duration: 0.14), value: hovered)
            .animation(.easeOut(duration: 0.10), value: configuration.isPressed)
            #if os(macOS)
            .onHover { inside in
                guard hovered != inside else { return }
                hovered = inside
                if inside {
                    NSCursor.pointingHand.push()
                } else {
                    NSCursor.pop()
                }
            }
            .onDisappear {
                if hovered {
                    hovered = false
                    NSCursor.pop()
                }
            }
            #endif
    }
}

private struct FooterLinksView: View {
    let languageCode: String
    let roomy: Bool
    @ScaledMetric(relativeTo: .footnote) private var labelSize: CGFloat = 13

    var body: some View {
        LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: 3), spacing: 10) {
            link("functions", icon: "book", to: documentationURL("FUNCTIONS.md", language: languageCode))
            link("changelog", icon: "clock.arrow.circlepath", to: documentationURL("CHANGELOG.md", language: languageCode))
            link("reportIssue", icon: "bubble.left", to: githubRepositoryURL.appendingPathComponent("issues"))
            link("github", icon: "chevron.left.forwardslash.chevron.right", to: githubRepositoryURL)
            link("website", icon: "globe", to: URL(string: "https://pineapple.youtweak.org")!)
            link("privacy", icon: "hand.raised", to: URL(string: "https://pineapple.youtweak.org/privacy")!)
        }
        .padding(roomy ? 20 : 12)
        .background(PanelBackground(primary: false))
    }

    private func link(_ key: String, icon: String, to url: URL) -> some View {
        let title = L10n.t("footer.\(key)", language: languageCode)
        let size = min(labelSize, 14) + (roomy ? 1 : 0)
        let slotHeight: CGFloat = roomy ? 32 : 29
        return Button {
            #if os(macOS)
            openInSafari(url, label: title)
            #else
            UIApplication.shared.open(url)
            #endif
        } label: {
            VStack(spacing: 0) {
                Image(systemName: icon)
                    .font(.system(size: roomy ? 20 : 18, weight: .medium))
                    .frame(height: slotHeight)
                    // Balance the taller symbol against the label without moving the text baseline.
                    .offset(y: 3)
                    .accessibilityHidden(true)
                Text(title)
                    .font(.system(size: size, weight: .medium))
                    .multilineTextAlignment(.center)
                    .lineLimit(2)
                    .minimumScaleFactor(0.82)
                    .allowsTightening(true)
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(height: slotHeight)
            }
            .frame(maxWidth: .infinity)
            .padding(.horizontal, 4)
            .padding(.vertical, roomy ? 14 : 12)
            .contentShape(Rectangle())
        }
        .buttonStyle(HomeButtonStyle(kind: .shortcut))
        .accessibilityAddTraits(.isLink)
    }
}

private struct BuildInfoFooterView: View {
    @Environment(\.colorScheme) private var theme
    @Environment(\.colorSchemeContrast) private var contrast

    var body: some View {
        Button {
            #if os(macOS)
            openInSafari(appCommitURL, label: "build info link")
            #else
            UIApplication.shared.open(appCommitURL)
            #endif
        } label: {
            VStack(spacing: 5) {
                Text(verbatim: "v\(appVersion) (\(buildNumber)) · \(appCommitID)")
                    .font(.system(size: 12, weight: .medium))
                Text(verbatim: appBuildDate)
                    .font(.system(size: 11))
                    .foregroundStyle(contrast == .increased ? theme.detail : theme.metadata.opacity(0.75))
            }
            .monospacedDigit()
            .multilineTextAlignment(.center)
            .fixedSize(horizontal: false, vertical: true)
            .frame(minHeight: 44)
            .contentShape(Rectangle())
        }
        .buttonStyle(HomeButtonStyle(kind: .version))
        .accessibilityAddTraits(.isLink)
    }
}
