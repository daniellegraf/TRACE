import SwiftUI
import WebKit
import UIKit

private let traceHome = URL(string:"https://traceverify.site/")!

/// The canonical TRACE service remains on its original HTTPS origin. Never
/// inject credentials, weaken TLS, clear site data or move signing into JS.
struct TraceWebView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> TraceWebController { TraceWebController() }
    func updateUIViewController(_ controller: TraceWebController, context: Context) {}
}

final class TraceWebController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    private let web = WKWebView(frame:.zero, configuration: {
        let config=WKWebViewConfiguration()
        config.websiteDataStore = .default()
        return config
    }())
    private let progress = UIActivityIndicatorView(style:.large)
    private let retry = UIButton(type:.system)
    private var temporaryDownloads: [ObjectIdentifier:URL] = [:]
    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        web.navigationDelegate=self
        web.uiDelegate=self
        web.isOpaque=false
        web.backgroundColor = .black
        web.translatesAutoresizingMaskIntoConstraints=false
        progress.translatesAutoresizingMaskIntoConstraints=false
        progress.color = .white
        progress.hidesWhenStopped=true
        retry.translatesAutoresizingMaskIntoConstraints=false
        retry.setTitle("TRACE is unavailable. Tap to try again.",for:.normal)
        retry.backgroundColor = .black
        retry.tintColor = .white
        retry.titleLabel?.numberOfLines=0
        retry.isHidden=true
        retry.addTarget(self,action:#selector(reloadPage),for:.touchUpInside)
        view.addSubview(web); view.addSubview(progress); view.addSubview(retry)
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo:view.safeAreaLayoutGuide.topAnchor),
            web.bottomAnchor.constraint(equalTo:view.safeAreaLayoutGuide.bottomAnchor),
            web.leadingAnchor.constraint(equalTo:view.leadingAnchor),
            web.trailingAnchor.constraint(equalTo:view.trailingAnchor),
            progress.centerXAnchor.constraint(equalTo:view.centerXAnchor),
            progress.centerYAnchor.constraint(equalTo:view.centerYAnchor),
            retry.centerYAnchor.constraint(equalTo:view.centerYAnchor),
            retry.leadingAnchor.constraint(equalTo:view.leadingAnchor,constant:24),
            retry.trailingAnchor.constraint(equalTo:view.trailingAnchor,constant:-24)
        ])
        reloadPage()
    }
    @objc private func reloadPage() {
        retry.isHidden=true;progress.startAnimating()
        if web.url == nil { web.load(URLRequest(url:traceHome)) } else { web.reload() }
    }
    private func allowed(_ url: URL?) -> Bool {
        guard let url else {return false}
        return url.scheme == "https" && url.host == traceHome.host && (url.port == nil || url.port == 443)
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy)->Void) {
        let url=action.request.url
        if allowed(url) || (action.shouldPerformDownload && url?.scheme == "blob") {
            decisionHandler(action.shouldPerformDownload ? .download : .allow)
        } else {
            decisionHandler(.cancel)
            // External content never shares TRACE's signing WebView origin.
            if action.navigationType == .linkActivated, let url, url.scheme == "https" {
                UIApplication.shared.open(url)
            }
        }
    }
    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy)->Void) {
        if allowed(response.response.url) || response.response.url?.scheme == "blob" {
            decisionHandler(response.canShowMIMEType ? .allow : .download)
        } else { decisionHandler(.cancel) }
    }
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url=navigationAction.request.url {
            if allowed(url) { webView.load(navigationAction.request) }
            else if navigationAction.navigationType == .linkActivated && url.scheme == "https" { UIApplication.shared.open(url) }
        }
        return nil
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        progress.stopAnimating(); retry.isHidden=true
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { failed(error) }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { failed(error) }
    private func failed(_ error: Error) {
        progress.stopAnimating()
        if (error as NSError).code != NSURLErrorCancelled { retry.isHidden=false }
    }

    // Explicit, per-scan permission is a real native modal in WKWebView.
    // Rejected or unshown prompts fail closed and never grant scan permission.
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool)->Void) {
        guard allowed(frame.request.url), presentedViewController == nil, view.window != nil else {completionHandler(false);return}
        let alert=UIAlertController(title:"TRACE",message:message,preferredStyle:.alert)
        alert.addAction(UIAlertAction(title:"Cancel",style:.cancel){_ in completionHandler(false)})
        alert.addAction(UIAlertAction(title:"Allow / OK",style:.default){_ in completionHandler(true)})
        present(alert,animated:true)
    }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ()->Void) {
        guard allowed(frame.request.url), presentedViewController == nil, view.window != nil else {completionHandler();return}
        let alert=UIAlertController(title:"TRACE",message:message,preferredStyle:.alert)
        alert.addAction(UIAlertAction(title:"OK",style:.default){_ in completionHandler()})
        present(alert,animated:true)
    }
    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?)->Void) {
        guard allowed(frame.request.url), presentedViewController == nil, view.window != nil else {completionHandler(nil);return}
        let alert=UIAlertController(title:"TRACE",message:prompt,preferredStyle:.alert)
        alert.addTextField { $0.text=defaultText }
        alert.addAction(UIAlertAction(title:"Cancel",style:.cancel){_ in completionHandler(nil)})
        alert.addAction(UIAlertAction(title:"OK",style:.default){_ in completionHandler(alert.textFields?.first?.text)})
        present(alert,animated:true)
    }

    func webView(_ webView:WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate=self }
    func webView(_ webView:WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate=self }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?)->Void) {
        guard allowed(response.url) || response.url?.scheme == "blob" else {completionHandler(nil);return}
        let safeName=(suggestedFilename as NSString).lastPathComponent
        guard !safeName.isEmpty, safeName != ".", safeName != ".." else {completionHandler(nil);return}
        let directory=FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString,isDirectory:true)
        do {
            try FileManager.default.createDirectory(at:directory,withIntermediateDirectories:true)
            let destination=directory.appendingPathComponent(safeName)
            temporaryDownloads[ObjectIdentifier(download)]=destination
            completionHandler(destination)
        } catch {completionHandler(nil)}
    }
    func downloadDidFinish(_ download: WKDownload) {
        guard let url=temporaryDownloads.removeValue(forKey:ObjectIdentifier(download)) else { return }
        guard view.window != nil, presentedViewController == nil else {
            try? FileManager.default.removeItem(at:url.deletingLastPathComponent());return
        }
        let sheet=UIActivityViewController(activityItems:[url],applicationActivities:nil)
        sheet.popoverPresentationController?.sourceView=view
        sheet.popoverPresentationController?.sourceRect=CGRect(x:view.bounds.midX,y:view.bounds.midY,width:1,height:1)
        sheet.completionWithItemsHandler={_,_,_,_ in try? FileManager.default.removeItem(at:url.deletingLastPathComponent())}
        present(sheet,animated:true)
    }
    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        if let url=temporaryDownloads.removeValue(forKey:ObjectIdentifier(download)) {try? FileManager.default.removeItem(at:url.deletingLastPathComponent())}
    }
}
