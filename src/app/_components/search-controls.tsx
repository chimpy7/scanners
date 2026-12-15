import { useRef } from "react";
import { ArrowUpRight, Clock3, FileText, Search, Upload } from "lucide-react";
import type { Board } from "../jobs";

export function SearchControls({
  board,
  busy,
  onUpload,
  onSearch,
}: {
  board?: Board;
  busy: string;
  onUpload: (file: File) => void;
  onSearch: (query: string) => void;
}) {
  const upload = useRef<HTMLInputElement>(null);
  const locked = !!busy;
  return (
    <div className="controls">
      <section className="control-card cv-card" aria-labelledby="cv-heading">
        <div className="card-heading">
          <span className="card-icon">
            <FileText aria-hidden="true" />
          </span>
          <div>
            <h2 id="cv-heading">Your CV</h2>
            <p>The starting point for your matches</p>
          </div>
          {board?.cv && <span className="connected-label">Added</span>}
        </div>
        <input
          hidden
          type="file"
          accept=".pdf,.txt"
          aria-label="Upload CV"
          ref={upload}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onUpload(file);
            event.target.value = "";
          }}
        />
        <button
          className="button secondary upload-button"
          disabled={locked || !board}
          onClick={() => upload.current?.click()}
          title={board?.cv}
        >
          <Upload aria-hidden="true" />
          <span className="filename">
            {busy === "cv"
              ? "Reading your CV…"
              : board?.cv.length
                ? board.cv
                : "Upload your CV"}
          </span>
          {board?.cv && <ArrowUpRight aria-hidden="true" />}
        </button>
        <p className="helper">
          {board?.cv
            ? "Select to replace · Matches update with your CV"
            : "Text-based PDF or TXT · Up to 5 MB"}
        </p>
      </section>
      <section className="control-card" aria-labelledby="search-heading">
        <div className="card-heading">
          <span className="card-icon">
            <Search aria-hidden="true" />
          </span>
          <div>
            <h2 id="search-heading">Find your next role</h2>
            <p>Search listings on Arbetsförmedlingen</p>
          </div>
        </div>
        <form
          key={board?.query}
          onSubmit={(event) => {
            event.preventDefault();
            const query = (
              new FormData(event.currentTarget).get("query") as string
            ).trim();
            if (query) onSearch(query);
          }}
        >
          <label className="sr-only" htmlFor="query">
            Job title or keyword
          </label>
          <div className="search-fields">
            <input
              id="query"
              name="query"
              required
              defaultValue={board?.query}
              placeholder="Job title or keyword"
            />
            <button className="button" disabled={locked || !board}>
              <Search aria-hidden="true" />
              {busy === "scan" ? "Searching…" : "Search jobs"}
            </button>
          </div>
        </form>
        <p className="helper scan-schedule">
          <Clock3 aria-hidden="true" />
          <span>
            Refreshes hourly while open
            {board?.last ? (
              <>
                {" "}
                · Last searched{" "}
                <time dateTime={new Date(board.last).toISOString()}>
                  {new Date(board.last).toLocaleString(undefined, {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              </>
            ) : (
              ""
            )}
          </span>
        </p>
      </section>
    </div>
  );
}
