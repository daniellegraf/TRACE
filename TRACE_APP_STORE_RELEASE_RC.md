# TRACE App Store release candidate — 29 December 2026

This is a non-production candidate based on the V52 Advanced Origin code. It
does not alter existing signing keys, signature payloads, origin thresholds,
public proof IDs, production database or data. No paid Winston scan was used.

## Implemented and verified

- A fresh explicit user choice before transmitting each original image to
  Winston AI. It explains original embedded metadata, retention and that the
  provider does not prove authorship. Rejecting permission stops before fetch.
- Clear JPEG/PNG/WebP input support and HEIC guidance rather than paid invalid
  uploads. Existing exact original-byte SHA-256 integrity remains intact.
- Protect against choosing a different image during analysis/signing and
  mistakenly exporting or socially uploading the currently selected image for
  an older proof. Any fallback selected file must match the signed image hash.
- Fix Supabase IPv4 fallback responses to respect bodyless HTTP HEAD/204/205/304.
- In-app data disclosure and link at `/privacy`. It documents current technical
  behavior; it is **not a final reviewed privacy policy**.
- Add an explicit password-confirmed, authenticated, durable idempotent account
  deletion request workflow and additive migration. It only records requests
  and is disabled by default; it does not delete any record automatically.

## Account deletion activation gate (not production-ready)

Apple requires account deletion to be available from within an account and
associated content to be removed unless there is a specific legal reason to
retain it. A signed proof is not by itself a legal retention justification.
Before enabling this flow:
1. Review the migration `migrations/20261229_account_deletion_requests.sql`
   against a staging Supabase project. Verify service-only privileges and RLS.
2. Agree on and document the full deletion/retention policy and a monitored,
   owner-operated queue with a responsible reviewer, actual completion within
   the configured time (1–30 days), and confirmation sent to the requester.
3. In staging, test a synthetic user's full deletion: linked profile, works,
   collections, interactions, comments, notifications, product events,
   artwork objects under their storage prefix, relevant Winston reports,
   and auth account/session. Confirm foreign-key dependencies and cascading
   actions from the actual schema first. Confirm which public proof data and
   signed personal content must be deleted, or can legally be retained, and
   how public Verify communicates removal. A revoked/deleted proof must not
   silently appear active. Never rewrite a signed blob.
4. Only after the process is operational set
   `TRACE_ACCOUNT_DELETION_ENABLED=true` and
   `TRACE_ACCOUNT_DELETION_DAYS=<the verified completion timeframe>`.
   Existing account handling and production storage remain untouched until
   separately tested deployment. Test queue completion and notification with
   a synthetic account, never the owner's or another real account.

## Remaining release gates

- Publicly reachable final TRACE privacy policy and support contact URL;
  owner confirmation of actual data retention/deletion, hosting/analytics
  practices, international processing and Winston developer API agreement.
  Winston's own policy explains image/report retention; TRACE must verify its
  developer/API retention controls before promising deletion and disclose
  that handling accurately.
- UGC review: TRACE already has report/block endpoints, but verify that reporting
  works for every relevant content type, implement/verify objectionable-content
  filtering and moderation queue with timely response, and publish contact
  information. Do not rely on AI origin classification for content moderation.
- Apple App Store Connect details: privacy responses (images, account info,
  UGC, activity), age rating, trader status for EU as applicable, support URL,
  review demo account and screenshot metadata, export compliance declaration
  for cryptographic functions. No test accounts have been created in production.
- Actual Xcode 26 or newer build against iOS 26 SDK or newer, signing/team setup,
  validation, TestFlight, and physical iPhone test. No native TRACE Xcode source
  was found in the pre-existing repo/Library package. If supplied, reconcile
  its original bundle identifier and app storage before replacing it.
- A web app alone may not satisfy review guideline 4.2 (minimum functionality);
  native source/build and meaningful native experience are separate release
  gates, not implied by the web code passing tests.

## Test status

`npm test`: all established 37 origin/glyph tests, static checks and stubbed
Winston HTTP route, plus the new privacy front-end harness and account deletion
HTTP route using a fake Supabase server. No real credentials or paid calls.
`npm run test:glyph`: 16 glyph regression checks.
`npm run test:browser`: full page mobile viewport and glyph browser tests require
a functioning Playwright Chromium binary. The current Linux container's
Chromium symlink is broken and download returned HTTP 403; browser validation
must run on CI or another environment. No claim of iOS validation.

Official sources: Apple [Review Guidelines](https://developer.apple.com/app-store/review/guidelines/),
[Account deletion requirements](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/),
[SDK requirements](https://developer.apple.com/support/upcoming-requirements/requirement-20260428a/),
[Winston privacy policy](https://gowinston.ai/privacy-policy/),
[Supabase user management](https://supabase.com/docs/guides/auth/managing-user-data).
