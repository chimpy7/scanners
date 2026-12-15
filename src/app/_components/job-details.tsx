import { useState, type Dispatch, type SetStateAction } from "react";
import {
  ArrowUpRight,
  Copy,
  FilePenLine,
  RefreshCw,
  Check,
} from "lucide-react";
import type { Job } from "../jobs";
import { Score, SkillTags } from "./ui";

export type Draft = { text: string; loading?: boolean; error?: string };
type Drafts = Record<string, Draft>;
const views = ["Match", "Job description", "Cover letter"] as const;

export function JobDetails({
  job,
  cv,
  model,
  drafts,
  setDrafts,
  draftKey,
}: {
  job: Job;
  cv: string;
  model: boolean;
  drafts: Drafts;
  setDrafts: Dispatch<SetStateAction<Drafts>>;
  draftKey: string;
}) {
  const [view, setView] = useState<(typeof views)[number]>("Match");
  const [copied, setCopied] = useState(false);
  const draft = drafts[draftKey] ?? { text: "" };
  function update(value: Draft) {
    setDrafts((previous) => ({ ...previous, [draftKey]: value }));
  }
  async function generate() {
    setCopied(false);
    update({ text: draft.text, loading: true });
    const body = new FormData();
    body.set("action", "letter");
    body.set("text", job.id);
    try {
      const response = await fetch("/api/jobs", { method: "POST", body });
      const data = (await response.json()) as {
        letter?: string;
        error?: string;
      };
      if (!response.ok || !data.letter)
        throw Error(data.error ?? "No draft returned. Please retry.");
      update({ text: data.letter });
    } catch (error) {
      update({
        text: draft.text,
        error:
          error instanceof Error ? error.message : "Could not generate letter.",
      });
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft.text);
      setCopied(true);
    } catch {
      update({ ...draft, error: "Select the letter and copy it manually." });
    }
  }
  const count = (job.matched?.length ?? 0) + (job.gaps?.length ?? 0);
  return (
    <>
      <div className="job-views" role="group" aria-label="Job details view">
        {views.map((name) => (
          <button
            key={name}
            aria-pressed={name === view}
            onClick={() => setView(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <div
        key={view}
        className="job-content"
        role="region"
        aria-label={view}
        tabIndex={0}
      >
        {view === "Match" && (
          <>
            <div className="metrics">
              <div>
                Skill match
                <Score value={job.skills} estimate={job.estimate} />
                <small>
                  {job.estimate !== undefined
                    ? "Keyword estimate"
                    : count
                      ? (job.matched?.length ?? 0) +
                        " of " +
                        count +
                        " skills matched"
                      : "Based on your CV"}
                </small>
              </div>
              <div>
                Seniority
                <Score value={job.seniority} />
                <small>
                  {job.seniority === null
                    ? "Level not specified"
                    : "Experience and responsibility"}
                </small>
              </div>
            </div>
            <h3>How you fit</h3>
            <div>
              {job.reason ??
                (cv
                  ? model
                    ? "Waiting for local analysis…"
                    : "Connect local AI to analyze this match."
                  : "Upload your CV to see your match.")}
            </div>
            {job.matched && (
              <>
                <h3>Matching skills</h3>
                <SkillTags
                  skills={job.matched}
                  tone="match"
                  empty="None identified"
                />
              </>
            )}
            {job.gaps && (
              <>
                <h3>Not shown in your CV</h3>
                <SkillTags
                  skills={job.gaps}
                  tone="gap"
                  empty="No gaps identified"
                />
              </>
            )}
          </>
        )}
        {view === "Job description" && (
          <>
            {job.responsibilities && (
              <>
                <h3>Responsibilities</h3>
                {job.responsibilities}
              </>
            )}
            {job.requirements && (
              <>
                <h3>Requirements</h3>
                {job.requirements}
              </>
            )}
            <h3>Original listing</h3>
            <div style={{ whiteSpace: "pre-wrap" }}>{job.description}</div>
          </>
        )}
        {view === "Cover letter" && (
          <>
            <h3>
              Cover letter
              {job.company && job.company !== "Unknown"
                ? " for " + job.company
                : ""}
            </h3>
            <p>
              {cv
                ? "Based on " +
                  cv +
                  " and this listing. Review the draft before sending."
                : "Upload a CV to generate a letter."}
            </p>
            <textarea
              className="letter"
              aria-label="Cover letter draft"
              placeholder="Generate a tailored letter or start writing here…"
              value={draft.text}
              readOnly={draft.loading}
              onChange={(e) => {
                setCopied(false);
                update({ text: e.target.value });
              }}
            />
            <small role="status">
              {draft.loading
                ? "Ollama is writing your letter locally…"
                : "Edits stay here until you refresh the page."}
            </small>
            {!model && cv && (
              <p className="inline-error">
                Connect local AI to generate a letter. You can still write your
                own draft.
              </p>
            )}
            {draft.error && (
              <p className="inline-error" role="alert">
                {draft.error}
              </p>
            )}
          </>
        )}
      </div>
      <footer className="dialog-footer">
        {view === "Cover letter" ? (
          <>
            <button
              className="button secondary"
              disabled={!cv || !model || draft.loading}
              onClick={() => void generate()}
            >
              <RefreshCw />
              {draft.loading
                ? "Writing…"
                : draft.text
                  ? "Regenerate"
                  : "Generate letter"}
            </button>
            <button
              className="button"
              disabled={!draft.text.trim() || draft.loading}
              onClick={() => void copy()}
            >
              {copied ? <Check /> : <Copy />}
              {copied ? "Copied" : "Copy letter"}
            </button>
          </>
        ) : (
          <>
            {job.url && (
              <a href={job.url} target="_blank" rel="noreferrer">
                View listing <ArrowUpRight />
              </a>
            )}
            <button className="button" onClick={() => setView("Cover letter")}>
              <FilePenLine />
              Write cover letter
            </button>
          </>
        )}
      </footer>
    </>
  );
}
