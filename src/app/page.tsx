"use client";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import {
  ScanLine,
  Plus,
  ShieldCheck,
  AlertCircle,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import { JobDetails, type Draft } from "./_components/job-details";
import { SearchControls } from "./_components/search-controls";
import { JobResults } from "./_components/job-results";
import { Dialog, SkillTags } from "./_components/ui";
import { type Board } from "./jobs";

async function request(action: string, text = "", file?: File) {
  const form = new FormData();
  form.set("action", action);
  form.set("text", text);
  if (file) form.set("file", file);
  const response = await fetch("/api/jobs", { method: "POST", body: form });
  const data = (await response.json()) as Board & { error?: string };
  if (!response.ok) throw Error(data.error ?? "Request failed");
  return data;
}

export default function Home() {
  const [board, setBoard] = useState<Board>();
  const [busy, setBusy] = useState("read");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All jobs");
  const [selected, setSelected] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const running = useRef(false);
  const detail =
    selected === "add" ? "add" : board?.jobs.find((job) => job.id === selected);

  async function run(action: string, text = "", file?: File) {
    if (running.current) return;
    running.current = true;
    setBusy(action);
    setError("");
    try {
      if (action !== "read") await request(action, text, file);
      setBoard(await request("read"));
      if (action === "add") setSelected(null);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Request failed");
    } finally {
      running.current = false;
      setBusy("");
    }
  }
  useEffect(() => {
    void run("read");
  }, []);
  useEffect(() => {
    if (!board || busy || error) return;
    const needsAnalysis =
      board.cv &&
      board.model &&
      (!board.profile || board.jobs.some((job) => !job.reason));
    if (!needsAnalysis && !board.query) return;
    function advance(board: Board) {
      if (board.cv && board.model && !board.profile) void run("profile");
      else if (board.model && board.cv && board.jobs.some((job) => !job.reason))
        void run("match");
      else if (board.query && Date.now() - board.last >= 3600000)
        void run("scan");
    }
    const timer = setTimeout(
      () => advance(board),
      needsAnalysis ? 0 : Math.max(0, board.last + 3600000 - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [board, busy, error]);
  const jobs = board?.jobs ?? [];
  const pending = jobs.filter((job) => !job.reason).length;

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" href="/" aria-label="Scanners home">
            <span className="brand-icon">
              <ScanLine aria-hidden="true" />
            </span>
            scanners
            <span className="brand-divider" />
            <span className="brand-caption">Your next chapter</span>
          </Link>
          <span className="model-status" role="status">
            <span
              className={`status-dot${board?.model ? " status-dot--online" : ""}`}
            />
            {board?.model
              ? "Local AI connected"
              : board
                ? "Local AI offline"
                : error
                  ? "Connection failed"
                  : "Connecting…"}
          </span>
        </div>
      </header>
      <main id="main">
        <div className="page-heading">
          <div>
            <p className="eyebrow">A little clarity for your next move</p>
            <h1>Find work that fits.</h1>
            <p className="page-description">
              Your skills, your experience. A clearer view of where you match.
            </p>
          </div>
          <button
            className="button secondary add-job-button"
            onClick={() => setSelected("add")}
          >
            <Plus aria-hidden="true" />
            Add LinkedIn job
          </button>
        </div>
        {error && (
          <div className="notice notice--error" role="alert">
            <AlertCircle aria-hidden="true" />
            <p>{error}</p>
            <button
              className="button secondary"
              disabled={!!busy}
              onClick={() => void run("read")}
            >
              Retry connection
            </button>
          </div>
        )}
        {board && !board.model && !error && (
          <div className="notice">
            <AlertCircle aria-hidden="true" />
            <p>
              Local AI is offline. You can still collect jobs. Start Qwen 3.5 4B
              in Ollama to analyze your CV and match roles.
            </p>
            <button
              className="button secondary"
              disabled={!!busy}
              onClick={() => void run("read")}
            >
              Check connection
            </button>
          </div>
        )}
        <SearchControls
          board={board}
          busy={busy}
          onUpload={(file) => void run("cv", "", file)}
          onSearch={(query) => void run("scan", query)}
        />
        {board?.cv && (
          <section className="profile" aria-labelledby="skills-heading">
            <div className="profile-heading">
              <div>
                <Sparkles aria-hidden="true" />
                <h2 id="skills-heading">Skills from your CV</h2>
                {board.profile && (
                  <span className="count">{board.profile.length}</span>
                )}
              </div>
              <span className="helper">Used to understand your fit</span>
            </div>
            {board.profile ? (
              <SkillTags
                skills={board.profile}
                empty="No skills found. Try a CV with selectable text."
              />
            ) : (
              <p role="status">
                {error
                  ? "CV analysis paused. Retry the connection to continue."
                  : board.model
                    ? "Reading your skills locally…"
                    : "Your skills will appear when local AI is connected."}
              </p>
            )}
          </section>
        )}
        {board?.cv && pending > 0 && (
          <p className="matching-status" role="status">
            {busy === "match" && (
              <LoaderCircle className="spin" aria-hidden="true" />
            )}
            {board.model
              ? error
                ? "Matching paused"
                : "Analyzing your matches locally"
              : "Matching will resume when local AI is connected"}{" "}
            · {jobs.length - pending} of {jobs.length} analyzed
          </p>
        )}
        <JobResults
          jobs={jobs}
          filter={filter}
          onFilter={setFilter}
          onSelect={(job) => setSelected(job.id)}
          loading={!board && !!busy}
          failed={!board && !!error}
          hasCV={!!board?.cv}
        />
        <footer className="page-footer">
          <span>
            <ShieldCheck aria-hidden="true" />
            Your CV and analysis stay on this device.
          </span>
          <span>Made for your next move.</span>
        </footer>
      </main>
      {detail && (
        <Dialog
          title={detail === "add" ? "Add a LinkedIn job" : detail.title}
          subtitle={
            detail === "add"
              ? "Found something interesting? Save the description to compare it with your CV."
              : [detail.company, detail.location, detail.source]
                  .filter(Boolean)
                  .join(" · ")
          }
          wide={detail !== "add"}
          onClose={() => setSelected(null)}
        >
          {detail === "add" ? (
            <form
              className="add-job-form"
              onSubmit={(event) => {
                event.preventDefault();
                const text = (
                  new FormData(event.currentTarget).get("description") as string
                ).trim();
                if (text) void run("add", text);
              }}
            >
              <div className="dialog-body">
                <label htmlFor="description">Job description</label>
                <p className="helper" id="description-help">
                  Include the job title, company, and full description. Up to
                  30,000 characters.
                </p>
                <textarea
                  id="description"
                  name="description"
                  required
                  maxLength={30000}
                  aria-describedby="description-help"
                  placeholder="Job title and company&#10;&#10;Paste the full description here…"
                />
                {error && (
                  <p className="inline-error" role="alert">
                    {error}
                  </p>
                )}
              </div>
              <footer className="dialog-footer">
                <span className="helper">No LinkedIn connection needed</span>
                <button className="button" disabled={!!busy || !board}>
                  {busy === "add" ? "Adding job…" : "Add job"}
                  <Plus aria-hidden="true" />
                </button>
              </footer>
            </form>
          ) : (
            <JobDetails
              key={detail.id}
              job={detail}
              cv={board?.cv ?? ""}
              model={board?.model ?? false}
              drafts={drafts}
              setDrafts={setDrafts}
              draftKey={JSON.stringify([
                board?.cvKey,
                detail.id,
                detail.description,
              ])}
            />
          )}
        </Dialog>
      )}
    </>
  );
}
