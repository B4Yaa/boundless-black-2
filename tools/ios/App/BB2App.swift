import UIKit
import WebKit
import UniformTypeIdentifiers

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        let w = UIWindow(frame: UIScreen.main.bounds)
        w.rootViewController = BB2Controller()
        w.makeKeyAndVisible()
        window = w
        return true
    }
}

// Serve only bundled documentation. Directory URLs retain the existing website routing.
final class LocalAssets: NSObject, WKURLSchemeHandler {
    private let root: URL
    init(root: URL) { self.root = root.standardizedFileURL.resolvingSymlinksInPath(); super.init() }
    static func local(_ url: URL) -> Bool { url.scheme == "bb2" && url.host == "localhost" && url.port == nil && url.user == nil && url.password == nil }
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, Self.local(url), (task.request.httpMethod ?? "GET") == "GET" else {
            task.didFailWithError(URLError(.unsupportedURL)); return
        }
        let raw = url.path
        guard !raw.contains("\\"), !raw.contains("\0"), !raw.split(separator: "/").contains("..") else {
            task.didFailWithError(URLError(.noPermissionsToReadFile)); return
        }
        var file = root.appendingPathComponent(String(raw.drop(while: { $0 == "/" })))
        var directory: ObjCBool = false
        if FileManager.default.fileExists(atPath: file.path, isDirectory: &directory), directory.boolValue {
            file.appendPathComponent("index.html")
        }
        file = file.standardizedFileURL.resolvingSymlinksInPath()
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.fileDoesNotExist)); return
        }
        let ext = file.pathExtension.lowercased()
        let mime = ["js":"application/javascript","mjs":"application/javascript","json":"application/json","css":"text/css","html":"text/html","svg":"image/svg+xml","woff2":"font/woff2"][ext] ?? UTType(filenameExtension: ext)?.preferredMIMEType ?? "application/octet-stream"
        let headers = ["Content-Type": mime + (["js","mjs","json","css","html","svg","txt"].contains(ext) ? "; charset=utf-8" : ""), "Content-Length": String(data.count), "Access-Control-Allow-Origin": "*", "Cache-Control":"no-cache"]
        guard let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers) else {
            task.didFailWithError(URLError(.badServerResponse)); return
        }
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class BB2Controller: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, UIDocumentPickerDelegate {
    private var web: WKWebView?
    private var dark = true
    private var exportDirectory: URL?
    override var preferredStatusBarStyle: UIStatusBarStyle { dark ? .lightContent : .darkContent }
    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.082, green: 0.09, blue: 0.11, alpha: 1)
        guard let site = Bundle.main.resourceURL?.appendingPathComponent("site"), FileManager.default.fileExists(atPath: site.appendingPathComponent("docs/index.html").path) else {
            showError("Bundled documentation is missing."); return
        }
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.setURLSchemeHandler(LocalAssets(root: site), forURLScheme: "bb2")
        config.userContentController.add(self, name: "bb2Native")
        config.userContentController.addUserScript(WKUserScript(source: """
            Object.defineProperty(window, 'BB2Android', {value: Object.freeze({setAppTheme: mode => window.webkit.messageHandlers.bb2Native.postMessage({type:'theme',mode})})});
            """, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        // Fail closed: never load the app if the network blocking rules cannot be installed.
        let rules = """
        [{"trigger":{"url-filter":"^https?://"},"action":{"type":"block"}},{"trigger":{"url-filter":"^wss?://"},"action":{"type":"block"}}]
        """
        WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "bb2-offline-v1", encodedContentRuleList: rules) { [weak self] list, _ in
            DispatchQueue.main.async {
                guard let self = self else { return }
                guard let list = list else { self.showError("Unable to initialize offline mode."); return }
                config.userContentController.add(list)
                let w = WKWebView(frame: .zero, configuration: config)
                w.navigationDelegate = self
                w.uiDelegate = self
                w.isOpaque = false
                w.backgroundColor = self.view.backgroundColor
                w.scrollView.backgroundColor = self.view.backgroundColor
                w.scrollView.contentInsetAdjustmentBehavior = .never
                w.allowsBackForwardNavigationGestures = true
                w.translatesAutoresizingMaskIntoConstraints = false
                self.view.addSubview(w)
                let safe = self.view.safeAreaLayoutGuide
                NSLayoutConstraint.activate([w.leadingAnchor.constraint(equalTo: safe.leadingAnchor), w.trailingAnchor.constraint(equalTo: safe.trailingAnchor), w.topAnchor.constraint(equalTo: safe.topAnchor), w.bottomAnchor.constraint(equalTo: safe.bottomAnchor)])
                self.web = w
                w.load(URLRequest(url: URL(string: "bb2://localhost/docs/")!))
            }
        }
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url.map(LocalAssets.local) == true && action.targetFrame != nil ? .allow : .cancel)
    }
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url, LocalAssets.local(url) { webView.load(navigationAction.request) }
        return nil
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        guard presentedViewController == nil else { completionHandler(); return }
        let alert = UIAlertController(title: "BB2 Docs", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(alert, animated: true)
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        guard presentedViewController == nil else { completionHandler(false); return }
        let alert = UIAlertController(title: "BB2 Docs", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(alert, animated: true)
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let url = message.frameInfo.request.url, LocalAssets.local(url), let body = message.body as? [String: Any] else { return }
        if body["type"] as? String == "theme" {
            dark = body["mode"] as? String != "light"
            let c = dark ? UIColor(red: 0.082, green: 0.09, blue: 0.11, alpha: 1) : UIColor(red: 0.957, green: 0.965, blue: 0.98, alpha: 1)
            view.backgroundColor = c; web?.backgroundColor = c; web?.scrollView.backgroundColor = c
            setNeedsStatusBarAppearanceUpdate()
        } else if body["type"] as? String == "export" {
            guard let name = body["name"] as? String, name.count <= 180, let encoded = body["data"] as? String, encoded.utf8.count <= 22369624, let data = Data(base64Encoded: encoded), data.count <= 16777216, presentedViewController == nil else { showError("Unable to export file."); return }
            let safe = name.replacingOccurrences(of: "[^A-Za-z0-9._ -]", with: "_", options: .regularExpression)
            guard !safe.isEmpty, safe != ".", safe != ".." else { showError("Invalid filename."); return }
            let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
            do {
                try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: false)
                let file = dir.appendingPathComponent(safe)
                try data.write(to: file, options: .atomic)
                exportDirectory = dir
                let picker = UIDocumentPickerViewController(forExporting: [file], asCopy: true)
                picker.delegate = self
                present(picker, animated: true)
            } catch { try? FileManager.default.removeItem(at: dir); showError("Unable to export file.") }
        }
    }
    private func cleanupExport() { if let dir = exportDirectory { try? FileManager.default.removeItem(at: dir) }; exportDirectory = nil }
    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { cleanupExport() }
    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) { cleanupExport() }
    private func showError(_ message: String) {
        guard presentedViewController == nil else { return }
        let alert = UIAlertController(title: "BB2 Docs", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default))
        present(alert, animated: true)
    }
}
