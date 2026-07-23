# Final Review Agent Release Checklist

Last updated: 2026-07-23

## Current Answer

The local demo MVP is ready now.

The production MVP can be shipped after real environment variables are configured, database migrations are applied to Neon, and the Vercel deployment passes smoke checks.

Expected remaining hands-on time:

- Local demo handoff: 10 minutes.
- Production deployment with ready keys/accounts: 1-2 hours.
- Production deployment if accounts, domains, or API keys still need setup: half a day.

## What Is Already Working

- Course workspace with dual-pane study layout.
- Upload entry, course document list, Markdown chunk preview, source-aware chunks, and citation targeting UI.
- Email OTP auth through Better Auth and Resend, with password and credential login disabled.
- Drizzle schema for users, courses, documents, chunks, RAPTOR nodes, conversations, questions, submissions, and wrong answers.
- PDF, DOCX, PPTX, and Markdown conversion into cleaned Markdown chunks.
- RAPTOR tree builder with clustering, summary nodes, child chunk links, and child node links.
- Retrieval over both leaf chunks and RAPTOR summary nodes.
- DeepSeek client for RAPTOR summaries, QA, streaming answers, question generation, and grading.
- Jina Embeddings v3 client for chunk, node, and query embeddings.
- AI question bank flow: generate questions, submit answers, grade, save wrong answers.
- Wrong answer notebook flow: load saved wrong answers and retry them as new practice.
- Vercel deployment health endpoint at `/api/health`.

## Fast Demo Path

Run:

```powershell
npm.cmd run demo:start
```

This checks:

- The sample macroeconomics PDF folder exists.
- A real National Income Accounting PDF can be parsed.
- Real parsed chunks can build a multi-level RAPTOR tree without cloud keys.
- Retrieval returns both leaf chunks and RAPTOR summary nodes.
- The course workspace opens and switches AI modes in Playwright.

Then it starts the app. Open:

```text
http://localhost:3000
```

## Production Ship Path

1. Configure real values in `.env.local`.
2. Configure the same required values in Vercel Environment Variables.
3. Apply Neon migrations:

```powershell
npm.cmd run db:migrate
```

4. Run preflight:

```powershell
npm.cmd run deploy:preflight
```

5. Run AI provider smoke once with real DeepSeek and Jina keys:

```powershell
npm.cmd run ai:smoke
```

6. Deploy to Vercel.
7. Run production smoke:

```powershell
npm.cmd run deploy:smoke -- https://your-app.vercel.app
```

## Required Production Environment Variables

```text
DATABASE_URL
BETTER_AUTH_SECRET
BETTER_AUTH_URL
RESEND_API_KEY
EMAIL_FROM
DEEPSEEK_API_KEY
JINA_API_KEY
BLOB_READ_WRITE_TOKEN
```

## Remaining Risks

- Production AI behavior still needs one real DeepSeek/Jina run with actual keys.
- Vercel Blob private access must be checked with a real uploaded file.
- Resend deliverability depends on sender/domain setup.
- Neon migration must run against the real production database before user testing.

## Definition Of Product Complete

The project is product-complete for this student MVP when:

- `npm.cmd run deploy:preflight` passes locally with real env values.
- `npm.cmd run ai:smoke` passes with real DeepSeek and Jina keys.
- The app deploys to Vercel without build errors.
- `npm.cmd run deploy:smoke -- https://your-app.vercel.app` passes.
- A user can log in by email OTP.
- A user can upload one course PDF.
- The system can build RAPTOR nodes for that course.
- AI QA returns cited answers from retrieved course context.
- AI question generation, grading, wrong answer saving, and retry all work once on production.
