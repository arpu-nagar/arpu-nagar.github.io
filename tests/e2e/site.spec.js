const { test, expect } = require("@playwright/test");

const pages = [
  { path: "/", name: "homepage" },
  { path: "/blog/", name: "writing index" },
  { path: "/blog/2024/three-body-problem/", name: "three body problem" },
  { path: "/blog/2023/cali-dec-23/", name: "california adventures" },
];

async function collectProblems(page) {
  const consoleErrors = [];
  const pageErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));
  return { consoleErrors, pageErrors };
}

for (const entry of pages) {
  test(`${entry.name} renders without errors or overflow`, async ({ page }) => {
    const problems = await collectProblems(page);
    const response = await page.goto(entry.path, { waitUntil: "networkidle" });
    expect(response, `${entry.path} should respond`).toBeTruthy();
    expect(response.ok()).toBeTruthy();

    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toBeVisible();

    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      return {
        scrollWidth: doc.scrollWidth,
        clientWidth: doc.clientWidth,
      };
    });
    expect(overflow.scrollWidth, "page should not overflow horizontally").toBeLessThanOrEqual(overflow.clientWidth + 1);

    const images = page.locator("img");
    const count = await images.count();
    for (let i = 0; i < count; i += 1) {
      const image = images.nth(i);
      await expect(image).toHaveAttribute("alt", /.+/);
      await expect(image).toHaveAttribute("width", /\d+/);
      await expect(image).toHaveAttribute("height", /\d+/);
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(async () => image.evaluate((img) => img.complete && img.naturalWidth > 0), {
          message: `image ${i} on ${entry.path} should load`,
        })
        .toBeTruthy();
    }

    expect(problems.pageErrors, problems.pageErrors.join("\n")).toEqual([]);
    const unexpected = problems.consoleErrors.filter((text) => {
      return !/googletagmanager|google-analytics|gtag|favicon/i.test(text);
    });
    expect(unexpected, unexpected.join("\n")).toEqual([]);
  });
}

test("homepage navigation, resume, and portrait", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Arpan Nagar" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Resume PDF" }).first()).toHaveAttribute("href", "/assets/Arpan_Nagar_Resume.pdf");
  await expect(page.getByRole("link", { name: "GitHub" }).first()).toHaveAttribute("href", "https://github.com/arpu-nagar");
  await expect(page.getByRole("link", { name: "LinkedIn" }).first()).toHaveAttribute("href", "https://www.linkedin.com/in/arpan-nagar-231815152");
  await expect(page.getByRole("link", { name: "Email" }).first()).toHaveAttribute("href", "mailto:arpannagar@ufl.edu");

  const portrait = page.locator(".hero-portrait img");
  await expect(portrait).toHaveAttribute("fetchpriority", "high");
  await expect(portrait).toHaveAttribute("alt", "Portrait of Arpan Nagar");

  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Writing" }).click();
  await expect(page).toHaveURL(/\/blog\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Writing" })).toBeVisible();

  await page.getByRole("link", { name: "The Three Body Problem" }).click();
  await expect(page).toHaveURL(/\/blog\/2024\/three-body-problem\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "The Three Body Problem" })).toBeVisible();

  const resume = await request.get("/assets/Arpan_Nagar_Resume.pdf");
  expect(resume.ok()).toBeTruthy();
  expect(resume.headers()["content-type"]).toMatch(/pdf/);
  const body = await resume.body();
  expect(body.subarray(0, 4).toString()).toBe("%PDF");
});

test("homepage omits the wordmark and other pages keep it", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".wordmark")).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();

  await page.goto("/blog/");
  await expect(page.locator(".wordmark")).toBeVisible();
  await expect(page.locator(".wordmark")).toHaveText("Arpan Nagar");

  await page.goto("/blog/2024/three-body-problem/");
  await expect(page.locator(".wordmark")).toBeVisible();
});

test("systems explorer, impact strip, and project filters are interactive", async ({ page }) => {
  const problems = await collectProblems(page);
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 2, name: "Systems & Impact" })).toBeVisible();
  await expect(page.getByText("Architecting global product platforms and applied AI at Tesla.")).toBeVisible();

  await page.getByRole("button", { name: /400\+ hrs\/wk Saved/ }).click();
  await expect(page.getByRole("tab", { name: "SKU & Pricing" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { name: "SOX-compliant AI data definition layer" })).toBeVisible();

  await page.getByRole("tab", { name: "Agentic Triage" }).click();
  await expect(page.getByRole("tab", { name: "Agentic Triage" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "Prometheus Metrics" }).click();
  await expect(page.getByRole("heading", { name: "Prometheus metrics" })).toBeVisible();

  await page.getByRole("tab", { name: "Oracle Modernization" }).click();
  await page.getByRole("button", { name: "Before" }).click();
  await expect(page.getByRole("heading", { name: "Before" })).toBeVisible();
  await expect(page.getByText("The application was a legacy Java servlet app.")).toBeVisible();
  await page.getByRole("button", { name: "After" }).click();
  await expect(page.getByText("cutting application load time by more than 75%")).toBeVisible();

  await page.getByRole("tab", { name: "Vaccine Notifier" }).click();
  await page.getByRole("button", { name: /AWS SES alerts/ }).click();
  await expect(page.getByRole("heading", { name: "Email delivery" })).toBeVisible();

  await page.getByRole("tab", { name: "SKU & Pricing" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Agentic Triage" })).toHaveAttribute("aria-selected", "true");

  await page.getByRole("button", { name: "AI & ML" }).click();
  await expect(page.getByRole("heading", { name: "Plasma-field compression" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "ENACT" })).toBeHidden();
  await page.getByRole("button", { name: "Recognition" }).click();
  await expect(page.getByRole("heading", { name: "Contests" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Progressive Rock Classifier" })).toBeHidden();
  await page.getByRole("button", { name: "All" }).click();
  await expect(page.getByRole("heading", { name: "ENACT" })).toBeVisible();

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
  expect(problems.pageErrors).toEqual([]);
  expect(problems.consoleErrors.filter((text) => !/googletagmanager|google-analytics|gtag|favicon/i.test(text))).toEqual([]);
});

test("writing images below the fold are lazy", async ({ page }) => {
  await page.goto("/blog/2023/cali-dec-23/");
  const images = page.locator(".article-body img");
  const count = await images.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i += 1) {
    await expect(images.nth(i)).toHaveAttribute("loading", "lazy");
  }
});
