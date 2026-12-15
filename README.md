# Scanners

Scanners is a personal job search app that helps you decide which roles are worth applying for. It brings Swedish and English job listings from Arbetsförmedlingen and LinkedIn into one ranked list and compares them with your current CV. You can see which skills match, where the employer expects more experience, and what your CV doesn’t mention.

## How it works

1. **Build your profile.** Upload a text-based PDF or TXT CV. Qwen 3.5 4B runs locally through Ollama to extract skills, tools, and languages. You can review the extracted list before searching. Replacing the CV triggers a new assessment of saved jobs.
2. **Collect listings.** Search Arbetsförmedlingen through the JobTech API. Scanners fetches the ten newest results and repeats the search hourly while the dashboard is open. For LinkedIn, paste the job description directly. No LinkedIn account connection is required.
3. **Compare roles.** The dashboard shows separate scores out of 10 for skills and seniority. Open a listing to review the matching skills, possible gaps, and reasoning alongside the original advertisement.
4. **Draft a cover letter.** Choose a role and generate an editable letter in the language of the listing. The local model uses your CV and the job description to connect your experience to the employer’s needs. Review and copy the draft before refreshing the page. Scanners never submits an application.

## Reading the scores

A role might score **8/10 for skills** and **3/10 for seniority**. You may know most of the tools the employer uses, but the role could call for more experience leading projects than your CV shows.

The skills score is the rounded share of identified skills that match your CV, scaled to 10. The model assesses seniority separately. Scanners ranks jobs by the average of the available scores. **Unknown** means there wasn’t enough information to score that category; it doesn’t count as zero. A **~** marks a temporary keyword estimate while the local model works.

These scores help prioritize your reading, not predict hiring decisions. A gap means the app didn’t find evidence in your CV, not that you lack the skill. Check the original listing and review generated text for accuracy.

## Run locally

From the directory containing this README, with Node.js, npm and Ollama installed:

```sh
npm ci
ollama pull qwen3.5:4b
npm run dev
```

Keep Ollama running on port 11434. Open [Scanners](http://127.0.0.1:3000) and upload a CV of up to 5 MB. Press Ctrl+C in the terminal to stop the app.

## Storage and privacy

No database setup is required. The embedded PostgreSQL database in `.scanners/` contains private CV text and job data. Do not share it. To use a separate local PostgreSQL server, see [.env.example](.env.example). Switching stores does not transfer data.

Job searches send the query to JobTech, not your CV. This app has no user authentication and is intended for localhost only.

## Development

Run `npm run check` for lint and type checks and `npm run build` for a production build. See [app context](APP_CONTEXT.md) for design decisions.

Run `npx playwright install chromium firefox` once, then `npm run test:ui` for browser checks. The suite starts the local app (or uses one already running), supplies sample API responses, and leaves saved CVs and jobs untouched. It checks eight window sizes from 320px to 1920px, short landscape windows, text overflow, dialog focus and scrolling, source filters, draft persistence, empty/offline/error states, and form submissions. Screenshots are saved under `test-results/`. These UI checks do not validate live JobTech or Ollama responses.

The dashboard uses separate search and results components, with shared score, skill-tag, and native dialog components in `src/app/_components/`. Colors, spacing, responsive layouts, and visible keyboard focus are defined in `src/styles/globals.css`; scores keep the same presentation in the results and job details.
