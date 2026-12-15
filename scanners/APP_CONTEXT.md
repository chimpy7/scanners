# Scanners: personal job discovery

Scanners is a single-user app for deciding which jobs are worth a closer look. It compares job descriptions with the user's current CV or resume and shows the strongest matches first. On request, local Ollama drafts an editable cover letter from the active CV and selected listing. Drafts stay in page memory until reload. Nothing is sent to employers, and the app does not track or submit applications.

## How jobs enter the app

- **Arbetsförmedlingen:** Automatically fetch listings through the official JobTech JobSearch API. The scan frequency is not yet set.
- **LinkedIn:** The user scans a job description and provides it to the app. The app extracts job details from that content without using LinkedIn's API. The scan format is not yet set.

For both sources, keep the original description and extract the title, employer, location, responsibilities, required and preferred skills, and seniority where available. Leave unstated details unknown.

## Matching and ranking

1. The user uploads a CV or resume. It becomes the active profile for matching.
2. Use the user's local Ollama instance for semantic search. Compare the meaning of the work and experience described, not just exact keywords. The current model is Qwen 3.5 4B.
3. Rank jobs from both sources together. Show each criterion separately on every result row so the user can see why a job ranks where it does.
4. When the active CV changes, re-evaluate stored jobs against the new CV.

Example result (illustrative scores):

| Rank | Job | Skill match | Seniority match |
| ---: | --- | ---: | ---: |
| 1 | Backend developer | 9/10 | 10/10 |
| 2 | Senior backend developer | 9/10 | 6/10 |

Skill match compares the role's requirements with skills demonstrated in the CV. Seniority match compares the expected responsibility and experience with the user's background. If the description gives no indication of seniority, show **Unknown** rather than 0/10. Additional criteria and the weighting used to order results remain open.

## First release defaults

Run `npm run dev` and open the localhost address printed by Next.js. Upload a text-based PDF or TXT CV. Paste LinkedIn descriptions or run a keyword search to fetch the ten newest JobTech results. The dashboard repeats the last search hourly while open. Ranking uses the mean of available scores, with unscored jobs last. Qwen compares the texts directly, using up to the first 9,000 characters of each.

## Local data and privacy

CV text, listings and results stay local. By default the app uses embedded PostgreSQL (PGlite) in `.scanners/`. To use a server managed in pgAdmin instead, set `DATABASE_URL=postgresql://USER:PASSWORD@127.0.0.1:5432/DATABASE` in `.env.local` with an existing database and restart. Choose before importing data: the two stores are separate. Ollama runs locally; only the search query goes to JobTech.
