# TRACE Advanced Origin Scan

All new artwork badge creation goes through Winston's documented
`POST /v2/advanced-image-detection` endpoint with `{ "image_url": "..." }`.
The original bytes are streamed through the existing short-lived opaque TRACE URL.
Winston charges 500 API credits for a successful advanced scan, versus 300 for
the basic developer API. No automated backfill or rescan of historical proofs is
performed, and opening a public Verify page does not consume scan credits.

The v2 TRACE Origin contract preserves the provider's final Human/AI-Generated
label, confidence and authenticity assessment, plus an allowlisted set of
forensic-tool IDs. Low confidence maps to Inconclusive. No percentages are
invented; the advanced contract returns null for numeric probabilities. Provider
authenticity and visual signals remain separate from cryptographic verification.
Raw forensic text, image metadata and temporary artifact URLs are not published.

A server-authenticated receipt binds the categorical report, request ID and original
file hash. For receipt stability, configure optional `TRACE_ORIGIN_ATTESTATION_SECRET`
as a long random server-side secret. If unset, TRACE uses its existing server-side
Supabase secret key or Winston key. Avoid rotating the receipt secret while unpublished
new proofs are pending. Historical v1 signed proofs remain supported.

Existing `WINSTONAI_API_KEY` is used (developer API, not web-app login).
No database migration is required. `TRACE_WINSTON_TIMEOUT_MS` defaults to 75s;
existing environment overrides remain honored. Keep the existing scan budgets
under review because credits per scan increase.

## Validation

- `npm test`: legacy score normalization, glyph regressions, frontend contract,
  signed receipt checks, real multipart route with an isolated fake provider,
  original-byte verification and duplicate-request prevention.
- `npm run test:browser`: existing browser glyph smoke.
- Before a production rollout, run one real Advanced Scan with the authorized
  developer key and verify the corresponding new signed badge and public Verify
  page. This costs 500 credits. Do not retroactively label old proofs as Advanced.

API reference: https://docs.gowinston.ai/api-reference/openapi.json
