# Project structure and data storage

This document is the quick reference for making changes in Scanners. It describes where code belongs and which data is persistent, temporary, or sent to a local/external service.

## Repository map

```text
scanners/
├── src/
│   ├── app/                         Next.js UI and the jobs API route
│   │   ├── _components/             Reusable client-side dashboard components
│   │   ├── api/jobs/route.ts        POST endpoint for all job actions
│   │   ├── jobs.ts                  Job, Board, scoring, preview, and rating types/helpers
│   │   ├── layout.tsx               App shell and document metadata
│   │   └── page.tsx                 Dashboard page and client state
│   ├── server/
│   │   ├── storage.ts               PGlite/PostgreSQL connection and table initialization
│   │   └── jobs/
│   │       ├── ai.ts                Local Ollama skill extraction, matching, and letters
│   │       ├── cv.ts                PDF/TXT validation and text extraction
│   │       ├── repository.ts        Read/write operations for persisted state
│   │       ├── sources.ts            JobTech search and external listing normalization
│   │       └── types.ts              Persisted state and API action types
│   └── styles/globals.css            Global layout and component styles
├── public/                          Static assets served as-is
├── tests/                            Playwright UI tests
├── .github/                          Repository automation/configuration
├── .scanners/                        Local PGlite database files; generated and ignored
├── .next/                            Next.js build/cache output; generated and ignored
├── test-results/                     Playwright output; generated and ignored
├── APP_CONTEXT.md                    Product behavior and privacy context
├── README.md                         User/developer setup and usage guide
├── dev.cjs                           Development-server helper
├── package.json                      Scripts and dependencies
├── tsconfig.json                     TypeScript aliases and compiler settings
└── .env.example                      Example environment configuration
```

Keep the boundaries above when changing code:

- UI behavior belongs in `src/app`, with reusable UI in `src/app/_components`.
- Domain types and pure ranking/display logic belong in `src/app/jobs.ts`.
- Database access belongs in `src/server/storage.ts` and `src/server/jobs/repository.ts`.
- Input validation and orchestration for browser requests belong in `src/app/api/jobs/route.ts`.
- Integrations belong in their focused server module: `cv.ts`, `ai.ts`, or `sources.ts`.
- Do not commit `.scanners`, `.next`, test output, `.env`, or other generated/local data.

