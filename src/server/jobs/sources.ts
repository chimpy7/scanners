import { z } from "zod";
import type { Job } from "~/app/jobs";

const jobSearchResponse = z.object({
  hits: z.array(
    z.object({
      id: z.string(),
      headline: z.string(),
      description: z.object({ text: z.string().nullish() }),
      employer: z.object({ name: z.string().nullish() }),
      workplace_address: z
        .object({ municipality: z.string().nullish() })
        .nullish(),
    }),
  ),
});

export async function searchJobs(query: string): Promise<Job[]> {
  const response = await fetch(
    "https://jobsearch.api.jobtechdev.se/search?limit=10&sort=pubdate-desc&q=" +
      encodeURIComponent(query),
    { cache: "no-store", signal: AbortSignal.timeout(15_000) },
  );
  if (!response.ok) throw new Error("JobTech search failed");

  const { hits } = jobSearchResponse.parse(await response.json());
  return hits.flatMap((hit) => {
    if (!hit.description.text) return [];
    return [
      {
        id: "af-" + hit.id,
        title: hit.headline,
        company: hit.employer.name ?? "",
        location: hit.workplace_address?.municipality ?? "",
        description: hit.description.text,
        source: "Arbetsförmedlingen",
        url:
          "https://arbetsformedlingen.se/platsbanken/annonser/" +
          encodeURIComponent(hit.id),
      },
    ];
  });
}
