# 🧱 Backend & Data Structure

There is no database of user CVs: the CV lives in the browser (Zustand, persisted in `localStorage`) and in exported JSON files.

- **CV schema**: `CVState` in `state/types.ts`.
- **API routes**: [API_CONTRACTS.md](API_CONTRACTS.md).
- **Server data**: aggregate counters only, in `data/stats.json` (`lib/stats.ts`).
- **PII masking**: the AI Coach client replaces name, email, phone and links before sending (`lib/pii-masker.ts`). Uploaded PDFs are not masked.
- **Rate limiting**: in process memory (`lib/rate-limit.ts`).
