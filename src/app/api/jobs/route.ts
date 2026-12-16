import { createHash } from "node:crypto";
import { z } from "zod";
import {
  preview,
  score,
  verifiedRating,
  type Board,
  type Job,
} from "~/app/jobs";
import {
  draftLetter,
  extractSkills,
  isModelOnline,
  matchJob,
} from "~/server/jobs/ai";
import { isSupportedCv, readCv } from "~/server/jobs/cv";
import {
  readState,
  saveJob,
  saveProfile,
  saveSettings,
} from "~/server/jobs/repository";
import { searchJobs } from "~/server/jobs/sources";
import type { JobActionInput } from "~/server/jobs/types";

const actionSchema = z.enum([
  "cv",
  "add",
  "scan",
  "profile",
  "letter",
  "match",
  "read",
]);
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const errorResponse = (message: string) =>
  Response.json({ error: message }, { status: 400 });

function hasValidOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return !origin || new URL(origin).host === request.headers.get("host");
}

async function parseInput(request: Request): Promise<JobActionInput> {
  const form = await request.formData();
  return {
    action: actionSchema.parse(form.get("action")),
    text: z
      .string()
      .parse(form.get("text") ?? "")
      .trim(),
    file: form.get("file") instanceof File ? (form.get("file") as File) : null,
  };
}

export async function POST(request: Request) {
  if (!hasValidOrigin(request)) return errorResponse("Invalid origin");
  let failure =
    "Cannot open local PostgreSQL. Check your database configuration.";
  try {
    const input = await parseInput(request);
    const state = await readState();

    if (input.action === "cv") {
      if (!isSupportedCv(input.file))
        throw new Error("Choose a PDF or TXT under 5 MB.");
      const text = await readCv(input.file);
      if (!text)
        throw new Error("Cannot read this CV. Try a text-based PDF or TXT.");
      await saveSettings({
        ...state.settings,
        cv: input.file.name,
        profile: undefined,
        text,
      });
    }
    if (input.action === "add") {
      if (!input.text || input.text.length > 30_000)
        throw new Error("Paste a description up to 30,000 characters.");
      const id = hash(input.text);
      if (!state.jobs.some((job) => job.id === id))
        await saveJob({
          id,
          source: "LinkedIn",
          title: input.text.split("\n")[0]?.slice(0, 80) ?? "",
          description: input.text,
          company: "",
          location: "",
        });
    }
    if (input.action === "scan") {
      const query = input.text || state.settings.query;
      if (!query) throw new Error("Enter a job search first.");
      failure = "JobTech search failed. Try again later.";
      for (const job of await searchJobs(query))
        if (
          !state.jobs.some(
            (saved) =>
              saved.id === job.id && saved.description === job.description,
          )
        )
          await saveJob(job);
      await saveSettings({ ...state.settings, query, last: Date.now() });
    }
    if (input.action === "profile" && state.settings.text) {
      failure =
        "CV scan failed. Check that Qwen 3.5 4B is running in Ollama, then refresh to retry.";
      await saveProfile(
        await extractSkills(state.settings.text),
        state.settings.text,
      );
    }
    if (input.action === "letter") {
      const job = state.jobs.find((item) => item.id === input.text);
      if (!job) throw new Error("Listing not found. Refresh and try again.");
      if (!state.settings.text) throw new Error("Upload a CV first.");
      failure = "Could not draft the letter. Check Ollama and try again.";
      return Response.json(await draftLetter(state.settings.text, job));
    }

    const version = hash(
      JSON.stringify([
        "ratings-v4",
        state.settings.text,
        state.settings.profile,
      ]),
    );
    const current: (Job & { version?: string })[] = state.jobs.map((job) => {
      const saved = job as Job & { version?: string };
      if (saved.version !== version) {
        const base = { ...saved };
        delete base.skills;
        delete base.seniority;
        delete base.reason;
        delete base.matched;
        delete base.gaps;
        delete base.requirements;
        delete base.responsibilities;
        return base;
      }
      return saved;
    });
    if (
      input.action === "match" &&
      state.settings.text &&
      state.settings.profile
    ) {
      const job = current.find((item) => !item.reason);
      if (job) {
        failure = "Matching failed. Check Ollama and retry.";
        const result = await matchJob(
          state.settings.text,
          job,
          state.settings.profile,
        );
        await saveJob({
          ...job,
          ...result,
          title: job.source === "LinkedIn" ? result.title : job.title,
          company: job.company || result.company,
          location: job.location || result.location,
          version,
        });
      }
    }
    if (input.action === "read") {
      const board: Board = {
        cv: state.settings.cv,
        cvKey: hash(state.settings.text),
        profile: state.settings.profile,
        query: state.settings.query,
        last: state.settings.last,
        jobs: current
          .map((job) =>
            preview(
              verifiedRating(job, state.settings.profile ?? []),
              state.settings.profile,
            ),
          )
          .sort((a, b) => score(b) - score(a)),
        model: await isModelOnline(),
      };
      return Response.json(board);
    }
    return Response.json({});
  } catch (error) {
    return errorResponse(
      error instanceof Error && error.message !== "JobTech search failed"
        ? error.message
        : failure,
    );
  }
}
