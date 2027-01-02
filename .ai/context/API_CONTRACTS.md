# 🔌 API Contracts

The route files and their tests are authoritative; this page only says where to look.

| Route | Purpose | Contract |
|---|---|---|
| `POST /api/ai/optimize` | AI Coach chat and CV proposals | Body `{ messages, cvData }`, contact fields masked by the client (`lib/ai-client.ts`). Response `{ content, proposedChanges?, groundingReport?, groundingStatus? }`. See [AI_PROMPTS.md](../../docs/AI_PROMPTS.md) |
| `POST /api/ai/import-pdf` | PDF to CV data | Multipart `file`, response `{ data }` |
| `POST /api/ai/tldr` | Summary of one experience or project | [AI_PROMPTS.md, section 5](../../docs/AI_PROMPTS.md) |
| `POST /api/ai/analyze-ats` | ATS check | [ATS_RULES.md](../../docs/ATS_RULES.md#api-contract) |
| `POST /api/stats/increment` | Anonymous counter | Body `{ metric: "cv_created" }`, always 204 |
| `GET /api/health` | Uptime check | `{ status: "ok" }` |

Errors are `{ error: string }` with a 4xx or 5xx status.
