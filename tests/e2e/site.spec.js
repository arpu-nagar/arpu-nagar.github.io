const { test, expect } = require("@playwright/test");

const pages = [
  { path: "/", name: "homepage" },
  { path: "/about/", name: "about" },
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
  await expect(page.getByRole("link", { name: "Email" }).first()).toHaveAttribute("href", "mailto:arpu.nagar@gmail.com");

  const portrait = page.locator(".hero-portrait img");
  await expect(portrait).toHaveAttribute("fetchpriority", "high");
  await expect(portrait).toHaveAttribute("alt", "Portrait of Arpan Nagar");

  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Writing" }).click();
  await expect(page).toHaveURL(/\/blog\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Writing" })).toBeVisible();

  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "About" }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "A quieter record of the work" })).toBeVisible();

  await page.getByRole("link", { name: "The Three Body Problem" }).count();
  await page.goto("/blog/");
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
  await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Work" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "About" })).toBeVisible();

  await page.goto("/blog/");
  await expect(page.locator(".wordmark")).toBeVisible();
  await expect(page.locator(".wordmark")).toHaveText("Arpan Nagar");

  await page.goto("/about/");
  await expect(page.locator(".wordmark")).toBeVisible();

  await page.goto("/blog/2024/three-body-problem/");
  await expect(page.locator(".wordmark")).toBeVisible();
});

test("homepage chapters are editorial prose with technical notes and logos", async ({ page }) => {
  const problems = await collectProblems(page);
  await page.goto("/");

  await expect(page.getByText("Architecting global product platforms and applied AI at Tesla.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Global Platforms & Applied AI" })).toBeVisible();
  await page.getByRole("heading", { name: "Modernization & Real-Time Data" }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("heading", { name: "Modernization & Real-Time Data" })).toBeVisible();
  await page.getByRole("heading", { name: "Research & Public Work" }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("heading", { name: "Research & Public Work" })).toBeVisible();
  await expect(page.locator("main ul, main ol, main li")).toHaveCount(0);
  await expect(page.locator(".impact-strip, .system-tabs, .work-grid, .stack-tags")).toHaveCount(0);

  await expect(page.locator(".logo-lockup .org-mark")).toHaveCount(5);
  await expect(page.locator(".chapter .org-mark")).toHaveCount(4);
  await expect(page.locator('.chapter .org-mark[title="Tesla"] img')).toHaveCount(1);
  await expect(page.locator('.chapter .org-mark[title="Oracle"] img')).toHaveCount(1);
  await expect(page.locator('.chapter .org-mark[title="University of Florida"] img')).toHaveCount(1);
  await expect(page.locator('.chapter .org-mark[title="Manipal Institute of Technology"] img')).toHaveCount(1);
  await expect(page.locator('.logo-lockup .org-mark[title="Standard Chartered"] img')).toHaveCount(1);

  const notes = page.locator("details.tech-note");
  await expect(notes).toHaveCount(3);
  for (let i = 0; i < 3; i += 1) {
    await notes.nth(i).locator("summary").click();
  }

  const logos = page.locator(".org-logo, .tech-logo");
  const logoCount = await logos.count();
  expect(logoCount).toBeGreaterThan(8);
  for (let i = 0; i < logoCount; i += 1) {
    const logo = logos.nth(i);
    await logo.scrollIntoViewIfNeeded();
    const box = await logo.boundingBox();
    expect(box, `logo ${i} should have a box`).toBeTruthy();
    expect(box.width).toBeGreaterThan(8);
    expect(box.height).toBeGreaterThan(8);
    const loaded = await logo.evaluate((img) => img.complete && img.naturalWidth > 0 && img.naturalHeight > 0);
    expect(loaded, `logo ${i} should load uncropped`).toBeTruthy();
  }

  const chapterLogo = page.locator(".chapter .org-mark-lg .org-logo").first();
  const chapterLogoBox = await chapterLogo.boundingBox();
  expect(chapterLogoBox.height).toBeGreaterThanOrEqual(32);

  await expect(notes.first()).toHaveAttribute("open", "");
  await expect(page.getByText("The serving path is REST and event-driven Kafka")).toBeVisible();
  await expect(notes.first().locator(".tech-item")).toHaveCount(9);
  await expect(notes.first().getByText("Go", { exact: true })).toBeVisible();
  await expect(notes.first().locator(".tech-item img")).toHaveCount(9);
  const techLogoBox = await notes.first().locator(".tech-item .tech-logo").first().boundingBox();
  expect(techLogoBox.height).toBeGreaterThanOrEqual(20);
  await notes.nth(1).locator("summary").click();
  await expect(notes.nth(1).getByText("Java", { exact: true })).toBeVisible();
  await expect(notes.nth(1).getByText("Spring Boot", { exact: true })).toBeVisible();

  await expect(notes.nth(1).getByText("Python", { exact: true })).toBeVisible();
  await notes.nth(2).locator("summary").click();
  await expect(notes.nth(2).getByText("PyTorch", { exact: true })).toBeVisible();
  await expect(notes.nth(2).getByText("React Native", { exact: true })).toBeVisible();

  await expect(page.getByText("4.0")).toHaveCount(0);
  await expect(page.getByText("10,000+")).toHaveCount(0);
  await expect(page.getByText("GPA")).toHaveCount(0);

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
  expect(problems.pageErrors).toEqual([]);
  expect(problems.consoleErrors.filter((text) => !/googletagmanager|google-analytics|gtag|favicon/i.test(text))).toEqual([]);
});

test("sound toggle, tactile click handler, and mute persistence", async ({ page }) => {
  const problems = await collectProblems(page);
  await page.addInitScript(() => {
    window.__audioStarts = 0;
    const Original = window.AudioContext || window.webkitAudioContext;
    if (!Original) return;
    const Wrapped = function (...args) {
      const ctx = new Original(...args);
      const originalCreate = ctx.createBufferSource.bind(ctx);
      ctx.createBufferSource = () => {
        const source = originalCreate();
        const originalStart = source.start.bind(source);
        source.start = (...startArgs) => {
          window.__audioStarts += 1;
          return originalStart(...startArgs);
        };
        return source;
      };
      return ctx;
    };
    Wrapped.prototype = Original.prototype;
    window.AudioContext = Wrapped;
    window.webkitAudioContext = Wrapped;
  });

  await page.goto("/");
  const toggle = page.locator("[data-sound-toggle]");
  await expect(toggle).toHaveText("Sound On");
  await page.getByRole("link", { name: "Resume PDF" }).first().click();
  await page.goto("/");
  await page.locator("details.tech-note summary").first().click();
  const starts = await page.evaluate(() => window.__audioStarts || 0);
  expect(starts).toBeGreaterThan(0);

  await toggle.click();
  await expect(toggle).toHaveText("Muted");
  const stored = await page.evaluate(() => window.localStorage.getItem("an-sound"));
  expect(stored).toBe("off");

  await page.reload();
  await expect(page.locator("[data-sound-toggle]")).toHaveText("Muted");
  expect(problems.pageErrors).toEqual([]);
  expect(problems.consoleErrors.filter((text) => !/googletagmanager|google-analytics|gtag|favicon/i.test(text))).toEqual([]);
});

test("about page bios copy with confirmation", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/about/");
  await expect(page.locator('.org-mark[title="Standard Chartered"] img')).toHaveCount(1);
  await expect(page.locator('.org-mark[title="Tesla"] img')).toHaveCount(2);
  const aboutLogoBox = await page.locator(".timeline .org-mark-lg .org-logo").first().boundingBox();
  expect(aboutLogoBox.height).toBeGreaterThanOrEqual(32);
  await page.getByRole("button", { name: "Copy short bio" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  const shortClip = await page.evaluate(() => navigator.clipboard.readText());
  expect(shortClip).toContain("Arpan Nagar is a Software Engineer at Tesla");
  await page.getByRole("button", { name: "Copy long bio" }).click();
  const longClip = await page.evaluate(() => navigator.clipboard.readText());
  expect(longClip.split(/\s+/).length).toBeGreaterThan(120);
});

test("markdown mirrors and llms files are served", async ({ request }) => {
  for (const path of ["/index.md", "/about.md", "/llms.txt", "/llms-full.txt", "/robots.txt", "/sitemap.xml"]) {
    const response = await request.get(path);
    expect(response.ok(), `${path} should return 200`).toBeTruthy();
    const text = await response.text();
    expect(text.length).toBeGreaterThan(40);
  }
  const home = await request.get("/");
  const html = await home.text();
  expect(html).toContain('type="text/markdown"');
  expect(html).toContain("/index.md");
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
