# TRACE iOS native source scaffold — **not a signed or validated app**

A new **separate, uncompiled candidate**, not a replacement for any existing
iOS project. No previous native TRACE project was found in the repository or
Library title searches. The web release branch contains the independently
tested production-source fixes; this scaffold is for related iPhone work.

## Features
- Same TRACE production HTTPS origin in a persistent WKWebView data store.
  No ATS exceptions, injected credentials, key extraction, storage clear,
  mock scan or certificate bypass. External HTTPS links are opened outside
  the signing view.
- Native **File integrity**: streaming SHA-256 of a user-selected image,
  computed offline, shareable hash, match/difference comparison with a pasted
  TRACE image hash. This is intentionally not a signature verifier or an
  authorship/AI assessment.
- Native confirm/alert/prompt support, file download sharing and retry UI.
  This permits the web release candidate's per-scan permission dialog.
- Original opaque TRACE 1024px app logo, unchanged.

## Before archiving

Use Xcode 26+ with the iOS 26+ SDK on macOS. This project targets iPhone with
iOS 16 minimum, using only Apple SwiftUI, CryptoKit, UIKit and WebKit.
The bundle identifier `com.humblelabs.trace` is provisional; reconcile any
pre-existing App Store Connect bundle identifier and choose the actual
developer team, provisioning and build/version. Do not silently change a
registered bundle ID or overwrite a signed build.

```sh
xcodebuild -project TRACE.xcodeproj -scheme TRACE -configuration Release \
  -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' \
  CODE_SIGNING_ALLOWED=NO build
```

Open project in Xcode and validate native Swift compilation and asset catalog.
Then run on a physical iPhone: first launch/relaunch, offline file hash against
a known vector, font/viewport/keyboard/safe areas, auth, encrypted backup
export/import, permission decline (no image upload), accepted fixture scan,
signed proof and QR, public verification, export PNG and JSON with Files/share
sheet, failed network and retry, external links, and persistence after app
backgrounding. Do not use a production creator account for destructive tests.

**Safari and this native app have separate web storage.** Before first launch,
export an encrypted TRACE backup in Safari and import it in this app. Never
clear Safari storage or rotate the signing key merely to install the new app.
The scaffold loads the live website as-is; do not allow external review before
the tested web candidate, account deletion operations and final privacy/support
policy are actually deployed and verified. Existing privacy/consent route and
new web code are not live yet.

The project has no third-party native SDK. Inspect required-reason API
manifest/privacy-report output from the actual archive and add all applicable
declarations; App Store Connect privacy questions must account for the remote
TRACE service, Supabase and Winston as well as native code. Artwork processing
and associated data deletion are documented separately in
`../TRACE_APP_STORE_RELEASE_RC.md`. A web view plus native utility does not
guarantee approval under Apple's minimum-functionality rule.

Linux checks validated Info.plist, Xcode scheme XML, opaque image dimensions and
project references. Swift compile, signing, TestFlight and device behavior could
not be verified here because macOS/Xcode are unavailable. This is source only.
