import { ArrowDownWideNarrow, ChevronRight, Radio, Search } from "lucide-react";
import { type Job, score } from "../jobs";
import { Score } from "./ui";

const sources = ["All jobs", "Arbetsförmedlingen", "LinkedIn"];
export function JobResults({
  jobs,
  filter,
  onFilter,
  onSelect,
  loading,
  failed,
  hasCV,
}: {
  jobs: Job[];
  filter: string;
  onFilter: (source: string) => void;
  onSelect: (job: Job) => void;
  loading: boolean;
  failed: boolean;
  hasCV: boolean;
}) {
  const visible = jobs.filter(
    (job) => filter === "All jobs" || job.source === filter,
  );
  return (
    <section className="jobs-section" aria-labelledby="jobs-heading">
      <div className="results-heading">
        <div>
          <h2 id="jobs-heading">
            Your opportunities <span className="count">{jobs.length}</span>
          </h2>
          <p>Open a role to explore the match and draft a cover letter.</p>
        </div>
        <span className="sort-label">
          <ArrowDownWideNarrow aria-hidden="true" />
          Best match first
        </span>
      </div>
      <div
        className="source-filters"
        role="group"
        aria-label="Filter jobs by source"
      >
        {sources.map((source) => (
          <button
            key={source}
            aria-pressed={filter === source}
            onClick={() => onFilter(source)}
          >
            {source}
            <span>
              {
                jobs.filter(
                  (job) => source === "All jobs" || job.source === source,
                ).length
              }
            </span>
          </button>
        ))}
      </div>
      <div className="results" aria-busy={loading}>
        {!!visible.length && (
          <div className="job-row headings" aria-hidden="true">
            <span>#</span>
            <span>Role & company</span>
            <span>Source</span>
            <span>Skill match</span>
            <span>Seniority</span>
            <span />
          </div>
        )}
        <ul className="job-list">
          {visible.map((job) => (
            <li key={job.id}>
              <button className="job-row" onClick={() => onSelect(job)}>
                <span className="job-rank">
                  {score(job) < 0 ? "–" : jobs.indexOf(job) + 1}
                </span>
                <span className="job-position">
                  <span className="job-title">{job.title}</span>
                  <span className="job-meta">
                    {[job.company, job.location].filter(Boolean).join(" · ") ||
                      "Details available in the listing"}
                  </span>
                </span>
                <span className="job-source">
                  <span
                    className={`source-dot${job.source === "LinkedIn" ? " source-dot--linkedin" : ""}`}
                  />
                  {job.source}
                </span>
                <span className="job-score">
                  <span className="mobile-score-label">Skill match</span>
                  <Score value={job.skills} estimate={job.estimate} />
                </span>
                <span className="job-score">
                  <span className="mobile-score-label">Seniority</span>
                  <Score value={job.seniority} />
                </span>
                <ChevronRight className="job-chevron" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        {!visible.length && (
          <div className="empty-state" role="status">
            <span className="empty-icon">
              {jobs.length ? (
                <Search aria-hidden="true" />
              ) : (
                <Radio aria-hidden="true" />
              )}
            </span>
            <h3>
              {loading
                ? "Loading your opportunities…"
                : failed
                  ? "Couldn’t load your jobs"
                  : jobs.length
                    ? "No jobs from this source yet"
                    : "Your next opportunity starts here"}
            </h3>
            <p>
              {loading
                ? "Getting your saved jobs and CV ready."
                : failed
                  ? "Use the retry button above to reconnect."
                  : jobs.length
                    ? "Search Arbetsförmedlingen or paste a LinkedIn listing to add jobs from this source."
                    : hasCV
                      ? "Your CV is ready. Search for a role above or add a LinkedIn job to start comparing."
                      : "Upload your CV for personal match scores, then search for a role or add a LinkedIn job."}
            </p>
            {!!jobs.length && (
              <button
                className="button secondary"
                onClick={() => onFilter("All jobs")}
              >
                Show all jobs
              </button>
            )}
            {!loading && !failed && !jobs.length && (
              <div className="empty-steps">
                <span>
                  <b>1</b> Add your CV
                </span>
                <span>
                  <b>2</b> Find a role
                </span>
                <span>
                  <b>3</b> Explore the match
                </span>
              </div>
            )}
          </div>
        )}
      </div>
      {!!visible.length && (
        <p className="score-guide">
          Scores are out of 10. Unknown means there isn’t enough information. A
          ~ marks a temporary keyword estimate.
        </p>
      )}
    </section>
  );
}
