"use client";
import { useEffect, useState, useRef } from "react";
import {
  ScanLine,
  Upload,
  Search,
  Plus,
  FileText,
  Clock3,
  Radio,
  ChevronRight,
  X,
} from "lucide-react";
import { JobDetails, type Draft } from "./_components/job-details";
import { type Board, type Job, score } from "./jobs";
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
  const [board, set] = useState<Board>(),
    [busy, status] = useState(""),
    [error, report] = useState(""),
    [filter, select] = useState("All jobs"),
    [selected, show] = useState<Job | "add" | null>(null);
  const detail =
    selected === "add" ? "add" : board?.jobs.find((j) => j.id === selected?.id);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const upload = useRef<HTMLInputElement>(null);
  async function run(action: string, text = "", file?: File) {
    status(action);
    report("");
    try {
      if (action !== "read") await request(action, text, file);
      set(await request("read"));
      if (action === "add") show(null);
    } catch (e) {
      report(e instanceof Error ? e.message : "Request failed");
    } finally {
      status("");
    }
  }
  useEffect(() => {
    void run("read");
  }, []);
  useEffect(() => {
    if (!board || busy || error) return;
    function advance(board: Board) {
      if (board.cv && board.model && !board.profile) void run("profile");
      else if (board.model && board.cv && board.jobs.some((j) => !j.reason))
        void run("match");
      else if (board.query && Date.now() - board.last >= 3600000)
        void run("scan");
    }
    const timer = setTimeout(
      () => advance(board),
      board.cv &&
        board.model &&
        (!board.profile || board.jobs.some((j) => !j.reason))
        ? 0
        : Math.max(0, board.last + 3600000 - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [board, busy, error]);
  const jobs = board?.jobs ?? [],
    visible = jobs.filter((j) => filter === "All jobs" || j.source === filter);
  const locked = !!busy && busy !== "match";
  return (
    <>
      <header>
        <nav>
          <strong>
            <ScanLine /> Scanners
          </strong>
          <small>
            <i className={board?.model ? "online" : ""} />
            {board?.model
              ? "Qwen 3.5 · 4B"
              : board
                ? "Ollama offline"
                : "Connecting…"}
          </small>
        </nav>
      </header>
      <main>
        <section>
          <div>
            <h1>Job matches</h1>
            <p>Ranked against your current CV</p>
          </div>
          <button onClick={() => show("add")}>
            <Plus />
            Add LinkedIn job
          </button>
        </section>
        {error && (
          <aside>
            {error} <button onClick={() => void run("read")}>Refresh</button>
          </aside>
        )}
        <div className="controls">
          <div>
            <label>
              <FileText />
              Current CV
            </label>
            <input
              hidden
              type="file"
              accept=".pdf,.txt"
              ref={upload}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void run("cv", "", f);
                e.target.value = "";
              }}
            />
            <button
              className="secondary"
              disabled={locked}
              onClick={() => upload.current?.click()}
            >
              <Upload />
              {busy === "cv"
                ? "Reading…"
                : board?.cv?.length
                  ? board.cv
                  : "Upload CV"}
            </button>
            <p>
              {board?.cv
                ? "Upload again to replace"
                : "PDF or TXT · Up to 5 MB"}
            </p>
          </div>
          <form
            key={board?.query}
            onSubmit={(e) => {
              e.preventDefault();
              void run(
                "scan",
                new FormData(e.currentTarget).get("query") as string,
              );
            }}
          >
            <label htmlFor="query">
              <Radio />
              Arbetsförmedlingen
            </label>
            <section>
              <input
                id="query"
                name="query"
                required
                defaultValue={board?.query}
                placeholder="Job title or keyword"
              />
              <button disabled={locked}>
                <Search />
                {busy === "scan" ? "Scanning…" : "Scan jobs"}
              </button>
            </section>
            <p>
              <Clock3 />
              Hourly while open
              {board?.last
                ? " · Last scan " + new Date(board.last).toLocaleString()
                : " · Start with a search"}
            </p>
          </form>
        </div>
        {board?.cv && (
          <div className="profile" aria-live="polite">
            <strong>
              CV skills {board.profile && "· " + board.profile.length}
            </strong>
            {board.profile ? (
              board.profile.length ? (
                <div>
                  {board.profile.map((skill) => (
                    <span key={skill}>{skill}</span>
                  ))}
                </div>
              ) : (
                <p>
                  No skills detected. Check that the CV contains readable text.
                </p>
              )
            ) : (
              <p>
                {error
                  ? "Scan incomplete"
                  : board.model
                    ? "Scanning your CV locally…"
                    : "Start Ollama to scan your CV."}
              </p>
            )}
            {(!board.model || error) && (
              <button className="secondary" onClick={() => void run("read")}>
                Retry
              </button>
            )}
          </div>
        )}
        <section className="tabs">
          {["All jobs", "Arbetsförmedlingen", "LinkedIn"].map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              onClick={() => select(f)}
            >
              {f}{" "}
              <span>
                {jobs.filter((j) => f === "All jobs" || j.source === f).length}
              </span>
            </button>
          ))}
        </section>
        {board?.cv && jobs.some((j) => !j.reason) && (
          <p role="status">
            {board.model
              ? error
                ? "Matching paused"
                : "Matching locally"
              : "Ollama offline"}{" "}
            · {jobs.filter((j) => !!j.reason).length}/{jobs.length} rated
            {jobs.some((j) => j.estimate !== undefined) &&
              " · ~ indicates estimated keyword coverage"}
          </p>
        )}
        <div className="results">
          <div className="row headings">
            <span>#</span>
            <span>Position</span>
            <span>Source</span>
            <span>Skills</span>
            <span>Seniority</span>
          </div>
          {visible.map((j) => (
            <button key={j.id} className="row" onClick={() => show(j)}>
              <span>{score(j) < 0 ? "–" : jobs.indexOf(j) + 1}</span>
              <div>
                <b>{j.title}</b>
                <p>{[j.company, j.location].filter(Boolean).join(" · ")}</p>
              </div>
              <span>{j.source}</span>
              {[j.skills, j.seniority].map((n, k) => (
                <span key={k}>
                  {k === 0 && j.estimate !== undefined ? (
                    <b className="rating">~{j.estimate}/10</b>
                  ) : n === undefined ? (
                    "Pending"
                  ) : n === null ? (
                    "Unknown"
                  ) : (
                    <b className="rating">{n}/10</b>
                  )}
                </span>
              ))}
              <ChevronRight />
            </button>
          ))}
          {!visible.length && (
            <article>
              <div className="radar">
                <Radio />
              </div>
              <h2>
                {!board
                  ? "Loading jobs…"
                  : jobs.length
                    ? "No jobs from this source"
                    : "No jobs yet"}
              </h2>
              <p>
                {!board?.cv ? "Upload your CV to enable matching. " : ""}Scan
                Arbetsförmedlingen or add a LinkedIn description.
              </p>
            </article>
          )}
        </div>
      </main>
      {detail && (
        <dialog
          className={detail === "add" ? "" : "jobDialog"}
          aria-labelledby="dialog-title"
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onCancel={() => show(null)}
          onClick={(e) => {
            if (e.target !== e.currentTarget) return;
            const box = e.currentTarget.getBoundingClientRect();
            if (
              e.clientX < box.left ||
              e.clientX > box.right ||
              e.clientY < box.top ||
              e.clientY > box.bottom
            )
              show(null);
          }}
        >
          <section className="dialogTitle">
            <div>
              <h2 id="dialog-title">
                {detail === "add" ? "Add LinkedIn job" : detail.title}
              </h2>
              {detail !== "add" && (
                <p>
                  {[detail.company, detail.location, detail.source]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>
            <button
              className="secondary"
              aria-label="Close"
              onClick={() => show(null)}
            >
              <X />
            </button>
          </section>
          {detail === "add" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void run(
                  "add",
                  new FormData(e.currentTarget).get("description") as string,
                );
              }}
            >
              <textarea
                required
                name="description"
                placeholder="Paste the job title, company and full description…"
                maxLength={30000}
              />
              {error && <p>{error}</p>}
              <button disabled={locked}>Add job</button>
            </form>
          ) : (
            <JobDetails
              job={detail}
              cv={board?.cv ?? ""}
              drafts={drafts}
              setDrafts={setDrafts}
              draftKey={JSON.stringify([
                board?.cvKey,
                detail.id,
                detail.description,
              ])}
            />
          )}
        </dialog>
      )}
    </>
  );
}
