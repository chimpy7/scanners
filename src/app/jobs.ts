export type Job = {
  estimate?: number;
  id: string;
  source: string;
  description: string;
  title: string;
  company: string;
  location: string;
  url?: string;
  skills?: number | null;
  seniority?: number | null;
  reason?: string;
  matched?: string[];
  gaps?: string[];
  requirements?: string;
  responsibilities?: string;
};
// Quick keyword coverage only; Qwen replaces it with a contextual rating.
const terms =
  "javascript|typescript|react|vue|angular|next.js|node.js|java|python|c#|c++|.net|php|sql|postgresql|mongodb|docker|kubernetes|aws|azure|git|linux|html|css|figma|excel|power bi|sap|cnc|rust|kotlin|scala|swift|terraform|spring boot".split(
    "|",
  );
function contains(text: string, term: string) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(
    "(?<![\\p{L}\\d])" + escaped + "(?![\\p{L}\\d])",
    "iu",
  ).test(text);
}
export function preview(job: Job, profile?: string[]): Job {
  if (job.skills !== undefined || !profile?.length) return job;
  const cv = profile.join("\n");
  const mentioned = terms.filter((t) =>
    contains(job.title + " " + job.description, t),
  );
  if (!mentioned.length) return job;
  const matched = mentioned.filter((t) => contains(cv, t));
  return {
    ...job,
    matched,
    estimate: Math.round((10 * matched.length) / mentioned.length),
  };
}
// Qwen can echo the entire profile. Don't count unrelated technologies as hits.
export function verifiedRating(job: Job, profile: string[]): Job {
  if (!job.reason || !job.matched || !job.gaps) return job;
  const listing = job.title + " " + job.description;
  const copied = job.matched.length === profile.length;
  const matched = job.matched.filter((skill) => {
    if (contains(listing, skill)) return true;
    const tools = terms.filter((t) => contains(skill, t));
    if (tools.length) return tools.some((t) => contains(listing, t));
    return !copied;
  });
  const total = matched.length + job.gaps.length;
  return {
    ...job,
    matched,
    skills: total ? Math.round((10 * matched.length) / total) : null,
  };
}
export type Board = {
  cvKey: string;
  cv: string;
  profile?: string[];
  query: string;
  last: number;
  jobs: Job[];
  model: boolean;
};
export function score(job: Job) {
  if (job.estimate !== undefined) return job.estimate;
  const values = [job.skills, job.seniority].filter(
    (n): n is number => typeof n === "number",
  );
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : -1;
}
