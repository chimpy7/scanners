import type { Job } from "~/app/jobs";

export type JobSettings = {
  cv: string;
  text: string;
  query: string;
  last: number;
  profile?: string[];
};

export type StoredState = {
  settings: JobSettings;
  jobs: Job[];
};

export type JobAction =
  "cv" | "add" | "scan" | "profile" | "letter" | "match" | "read";

export type JobActionInput = {
  action: JobAction;
  text: string;
  file: File | null;
};
