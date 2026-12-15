import { test, expect, type Page } from "@playwright/test";
import type { Board, Job } from "../src/app/jobs";

const job: Job = {
  id: "sample-role",
  title:
    "Senior frontend developer — accessible digital services and design systems",
  company: "Example Digital Services & Research",
  location: "Stockholm · Hybrid",
  source: "Arbetsförmedlingen",
  url: "https://example.com/job",
  description:
    "Build accessible services with React and TypeScript. Collaborate with designers and researchers.\n\n".repeat(
      25,
    ),
  skills: 9,
  seniority: 6,
  reason:
    "Your React and TypeScript experience matches the technical requirements. The role also asks for experience leading a team.",
  matched: ["React", "TypeScript", "Accessible interface design"],
  gaps: ["Team leadership"],
};
const board: Board = {
  cv: "Alex_Andersson_Frontend_Developer_Resume_English_December_2026_Final.pdf",
  cvKey: "sample-cv",
  profile: [
    "React",
    "TypeScript",
    "Figma",
    "PostgreSQL",
    "Accessibility",
    "Swedish",
    "English",
  ],
  query: "frontend developer",
  last: Date.now(),
  model: true,
  jobs: [
    job,
    {
      ...job,
      id: "second",
      title: "Product designer",
      source: "LinkedIn",
      skills: 7,
      seniority: null,
    },
  ],
};

async function mockBoard(page: Page, data = board) {
  await page.route("**/api/jobs", (route) => route.fulfill({ json: data }));
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Search jobs", exact: true }),
  ).toBeEnabled();
}

async function fits(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const overflow = await page
    .locator("main *, dialog *")
    .evaluateAll((elements) =>
      elements
        .filter((element) => {
          const node = element as HTMLElement;
          const style = getComputedStyle(node);
          if (
            !node.getClientRects().length ||
            style.overflowX !== "visible" ||
            node.tagName === "SVG"
          )
            return false;
          return (
            node.clientWidth > 0 && node.scrollWidth > node.clientWidth + 2
          );
        })
        .map((node) => `${node.tagName}.${node.className}`),
    );
  expect(overflow).toEqual([]);
  const dialog = page.getByRole("dialog");
  if (await dialog.count()) {
    const box = await dialog.boundingBox();
    const viewport = page.viewportSize()!;
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height + 1);
    await expect(
      page.getByRole("button", { name: "Close dialog" }),
    ).toBeInViewport();
    await expect(dialog.locator(".dialog-footer")).toBeInViewport();
  }
}

for (const [width, height] of [
  [320, 740],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
  [844, 390],
  [640, 480],
]) {
  test(`layouts and dialogs fit ${width}×${height}`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: width!, height: height! });
    await mockBoard(page);
    await fits(page);
    await page.screenshot({
      path: testInfo.outputPath("dashboard.png"),
      fullPage: true,
    });
    await page.locator("button.job-row").first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await fits(page);
    await page.screenshot({ path: testInfo.outputPath("match.png") });
    await page
      .getByRole("button", { name: "Job description", exact: true })
      .click();
    await fits(page);
    await page
      .getByRole("button", { name: "Cover letter", exact: true })
      .click();
    await fits(page);
    await page
      .getByRole("textbox", { name: "Cover letter draft" })
      .fill("A draft that stays when you close the dialog.");
    await page.getByRole("button", { name: "Close dialog" }).click();
    await expect(page.locator("button.job-row").first()).toBeFocused();
    await page
      .getByRole("button", { name: "Add LinkedIn job", exact: true })
      .click();
    await fits(page);
    await page.screenshot({ path: testInfo.outputPath("add-job.png") });
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Add LinkedIn job", exact: true }),
    ).toBeFocused();
  });
}

test("filters, unknown scores, keyboard focus and draft persistence", async ({
  page,
}) => {
  await mockBoard(page);
  await page.getByRole("button", { name: "LinkedIn 1", exact: true }).click();
  await expect(page.locator("button.job-row")).toHaveCount(1);
  await expect(page.locator("button.job-row")).toContainText("Unknown");
  await page.locator("button.job-row").click();
  await expect(
    page.getByRole("button", { name: "Close dialog" }),
  ).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  expect(
    await page.evaluate(() => !!document.activeElement?.closest("dialog")),
  ).toBe(true);
  await page.getByRole("button", { name: "Cover letter", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Cover letter draft" })
    .fill("My edited draft");
  await page.keyboard.press("Escape");
  await page.locator("button.job-row").click();
  await page.getByRole("button", { name: "Cover letter", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Cover letter draft" }),
  ).toHaveValue("My edited draft");
});

test("empty source and offline states explain the next action", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await mockBoard(page, { ...board, model: false, jobs: [job] });
  await expect(
    page.getByText("Local AI offline", { exact: true }),
  ).toBeVisible();
  await fits(page);
  await page.getByRole("button", { name: "LinkedIn 0", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "No jobs from this source yet" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Show all jobs" }).click();
  await page.locator("button.job-row").click();
  await page.getByRole("button", { name: "Cover letter", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Generate letter" }),
  ).toBeDisabled();
  await expect(
    page.getByRole("textbox", { name: "Cover letter draft" }),
  ).toBeEditable();
});

test("first use and connection errors stay readable", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await mockBoard(page, {
    ...board,
    cv: "",
    profile: undefined,
    jobs: [],
    query: "",
  });
  await expect(
    page.getByRole("heading", { name: "Your next opportunity starts here" }),
  ).toBeVisible();
  await fits(page);
  await page.route("**/api/jobs", (route) =>
    route.fulfill({
      status: 500,
      json: { error: "Cannot connect to local storage. Please try again." },
    }),
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Couldn’t load your jobs" }),
  ).toBeVisible();
  await fits(page);
});

test("search, upload, add job and generation send the expected inputs", async ({
  page,
}) => {
  const actions: string[] = [];
  await page.route("**/api/jobs", async (route) => {
    const data = route.request().postData() ?? "";
    actions.push(data);
    await route.fulfill({
      json: data.includes('name="action"\r\n\r\nletter')
        ? { letter: "A generated cover letter for the selected role." }
        : board,
    });
  });
  await page.goto("/");
  await page
    .getByRole("textbox", { name: "Job title or keyword" })
    .fill("  designer  ");
  await page.getByRole("button", { name: "Search jobs", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Search jobs", exact: true }),
  ).toBeEnabled();
  expect(
    actions.some((data) => data.includes('name="text"\r\n\r\ndesigner\r\n')),
  ).toBe(true);
  await page.getByLabel("Upload CV", { exact: true }).setInputFiles({
    name: "sample.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Sample CV"),
  });
  await expect(
    page.getByRole("button", { name: "Search jobs", exact: true }),
  ).toBeEnabled();
  expect(actions.some((data) => data.includes('filename="sample.txt"'))).toBe(
    true,
  );
  await page
    .getByRole("button", { name: "Add LinkedIn job", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Job description" })
    .fill("Designer at Example Company\nDesign accessible interfaces.");
  await page.getByRole("button", { name: "Add job", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(
    actions.some((data) => data.includes("Designer at Example Company")),
  ).toBe(true);
  await page.locator("button.job-row").first().click();
  await page.getByRole("button", { name: "Cover letter", exact: true }).click();
  await page.getByRole("button", { name: "Generate letter" }).click();
  await expect(
    page.getByRole("textbox", { name: "Cover letter draft" }),
  ).toHaveValue("A generated cover letter for the selected role.");
});
