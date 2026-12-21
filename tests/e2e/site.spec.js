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

async function revealPrimaryNav(page) {
  const toggle = page.locator("[data-menu-toggle]");
  if (await toggle.isVisible()) {
    if ((await toggle.getAttribute("aria-expanded")) !== "true") {
      await toggle.click();
    }
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
  }
}

function primaryNav(page) {
  return page.getByRole("navigation", { name: "Primary" });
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
  await expect(page.locator(".hero-links").getByRole("link", { name: "Resume" })).toHaveAttribute("href", "/assets/Arpan_Nagar_Resume.pdf");
  await expect(page.locator(".hero-links").getByRole("link", { name: "GitHub" })).toHaveAttribute("href", "https://github.com/arpu-nagar");
  await expect(page.locator(".hero-links").getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", "https://www.linkedin.com/in/arpan-nagar-231815152");
  await expect(page.locator(".hero-links").getByRole("link", { name: "Email" })).toHaveAttribute("href", "mailto:arpu.nagar@gmail.com");
  await expect(page.locator(".hero .eyebrow")).toHaveCount(0);
  await expect(page.locator(".logo-lockup")).toHaveCount(0);

  const portrait = page.locator(".hero-portrait img");
  await expect(portrait).toHaveAttribute("fetchpriority", "high");
  await expect(portrait).toHaveAttribute("alt", "Portrait of Arpan Nagar");

  await revealPrimaryNav(page);
  await primaryNav(page).getByRole("link", { name: "Writing" }).click();
  await expect(page).toHaveURL(/\/blog\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Writing" })).toBeVisible();

  await revealPrimaryNav(page);
  await primaryNav(page).getByRole("link", { name: "About" }).click();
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

test("brand and primary navigation are present on every page", async ({ page }) => {
  for (const path of ["/", "/blog/", "/about/", "/blog/2024/three-body-problem/"]) {
    await page.goto(path);
    await expect(page.locator(".brand")).toBeVisible();
    await expect(page.locator(".brand-name")).toHaveText("Arpan Nagar");
    await revealPrimaryNav(page);
    await expect(primaryNav(page).getByRole("link", { name: "Work" })).toBeVisible();
    await expect(primaryNav(page).getByRole("link", { name: "Education" })).toBeVisible();
    await expect(primaryNav(page).getByRole("link", { name: "About" })).toBeVisible();
  }
});

test("homepage chapters are editorial prose with technical notes and logos", async ({ page }) => {
  const problems = await collectProblems(page);
  await page.goto("/");

  await expect(page.getByText("Architecting global product platforms and applied AI at Tesla.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Work", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Global Platforms & Applied AI" })).toBeVisible();
  await page.getByRole("heading", { name: "Modernization & Real-Time Data" }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("heading", { name: "Modernization & Real-Time Data" })).toBeVisible();
  await page.getByRole("heading", { name: "Education", exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("heading", { name: "Education", exact: true })).toBeVisible();
  await page.getByRole("heading", { name: "Projects", exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("heading", { name: "Projects", exact: true })).toBeVisible();
  await page.getByRole("heading", { name: "Research", exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("heading", { name: "Research", exact: true })).toBeVisible();
  await page.getByRole("heading", { name: "Highlights", exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("heading", { name: "Highlights", exact: true })).toBeVisible();
  await expect(page.locator("main ul, main ol, main li")).toHaveCount(0);
  await expect(page.locator(".impact-strip, .system-tabs, .work-grid, .stack-tags")).toHaveCount(0);

  await expect(page.locator(".logo-lockup")).toHaveCount(0);
  await expect(page.locator(".job .org-mark, .edu-card .org-mark")).toHaveCount(5);
  await expect(page.locator('.org-mark[title="Tesla"] img')).toHaveCount(1);
  await expect(page.locator('.org-mark[title="Oracle"] img')).toHaveCount(1);
  await expect(page.locator('.org-mark[title="University of Florida"] img')).toHaveCount(1);
  await expect(page.locator('.org-mark[title="Standard Chartered"] img')).toHaveCount(1);
  await expect(page.locator('.org-mark[title="Manipal Institute of Technology"] img')).toHaveCount(1);
  await expect(page.locator('.org-mark[title="Tesla"] .org-mark-label')).toHaveCount(0);
  await expect(page.locator('.org-mark[title="Oracle"] .org-mark-label')).toHaveCount(0);
  await expect(page.locator('.org-mark[title="University of Florida"] .org-mark-label')).toHaveCount(0);
  await expect(page.locator('.org-mark[title="Standard Chartered"] .org-mark-label')).toHaveCount(0);
  await expect(page.locator('.org-mark[title="Manipal Institute of Technology"] .org-mark-label')).toHaveCount(1);
  await expect(page.locator(".hero .eyebrow, .status-pill")).toHaveCount(0);
  await expect(page.getByText("I own the SKU configuration platform")).toHaveCount(0);
  await expect(page.getByText("I interned at Tesla from August 2024")).toHaveCount(0);
  await expect(page.getByText("I build and own the SKU configuration platform")).toBeVisible();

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

  const teslaLogoBox = await page.locator('.job .org-mark-tesla .org-logo').boundingBox();
  expect(teslaLogoBox.height).toBeGreaterThanOrEqual(78);
  expect(teslaLogoBox.height).toBeLessThanOrEqual(90);
  const oracleLogoBox = await page.locator('.job .org-mark-oracle .org-logo').boundingBox();
  expect(oracleLogoBox.width).toBeGreaterThanOrEqual(150);
  expect(oracleLogoBox.width).toBeLessThanOrEqual(180);

  await expect(page.locator("#work .stack").first().locator(".badge")).toHaveCount(9);
  await expect(page.locator("#work .stack").first().getByText("Go", { exact: true })).toBeVisible();
  const techLogoBox = await page.locator("#work .stack .tech-logo").first().boundingBox();
  expect(techLogoBox.height).toBeGreaterThanOrEqual(16);
  expect(techLogoBox.height).toBeLessThanOrEqual(20);

  await expect(notes.first()).toHaveAttribute("open", "");
  await expect(page.getByText("The serving path is REST and event-driven Kafka")).toBeVisible();
  await expect(page.locator("#oracle").getByText("Java", { exact: true })).toBeVisible();
  await expect(page.locator("#oracle").getByText("Spring Boot", { exact: true })).toBeVisible();
  await expect(page.locator("#research").getByText("PyTorch", { exact: true })).toBeVisible();
  await expect(page.locator("#research").getByText("React Native", { exact: true })).toBeVisible();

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
  await expect(toggle).toHaveAttribute("aria-label", "Mute click sound");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(toggle.locator(".icon-sound-on")).toBeVisible();
  await expect(toggle.locator(".icon-sound-off")).toBeHidden();
  await page.locator(".hero-links").getByRole("link", { name: "Resume" }).click();
  await page.goto("/");
  await page.locator("details.tech-note summary").first().click();
  const starts = await page.evaluate(() => window.__audioStarts || 0);
  expect(starts).toBeGreaterThan(0);

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-label", "Unmute click sound");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(toggle.locator(".icon-sound-off")).toBeVisible();
  await expect(toggle.locator(".icon-sound-on")).toBeHidden();
  const stored = await page.evaluate(() => window.localStorage.getItem("an-sound"));
  expect(stored).toBe("off");

  await page.reload();
  await expect(page.locator("[data-sound-toggle]")).toHaveAttribute("aria-pressed", "false");
  expect(problems.pageErrors).toEqual([]);
  expect(problems.consoleErrors.filter((text) => !/googletagmanager|google-analytics|gtag|favicon/i.test(text))).toEqual([]);
});

test("about page bios copy with confirmation", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/about/");
  await expect(page.locator('.org-mark[title="Standard Chartered"] img')).toHaveCount(1);
  await expect(page.locator('.org-mark[title="Tesla"] img')).toHaveCount(2);
  const aboutTeslaBox = await page.locator(".timeline .org-mark-tesla .org-logo").first().boundingBox();
  expect(aboutTeslaBox.height).toBeGreaterThanOrEqual(78);
  expect(aboutTeslaBox.height).toBeLessThanOrEqual(90);
  const aboutOracleBox = await page.locator(".timeline .org-mark-oracle .org-logo").first().boundingBox();
  expect(aboutOracleBox.width).toBeGreaterThanOrEqual(150);
  expect(aboutOracleBox.width).toBeLessThanOrEqual(180);
  await expect(page.locator('.timeline .org-mark[title="Tesla"] .org-mark-label')).toHaveCount(0);
  await expect(page.locator('.timeline .org-mark[title="Oracle"] .org-mark-label')).toHaveCount(0);
  await expect(page.locator('.timeline .org-mark[title="University of Florida"] .org-mark-label')).toHaveCount(0);
  await expect(page.locator('.timeline .org-mark[title="Standard Chartered"] .org-mark-label')).toHaveCount(0);
  await expect(page.locator('.timeline .org-mark[title="Manipal Institute of Technology"] .org-mark-label')).toHaveCount(1);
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

test("desktop header stays a single 64px bar with inline navigation", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop header check");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const header = page.locator(".site-header");
  const headerBox = await header.boundingBox();
  expect(headerBox.height).toBeGreaterThanOrEqual(64);
  expect(headerBox.height).toBeLessThanOrEqual(66);

  await expect(page.locator(".brand-mark")).toBeVisible();
  await expect(page.locator(".brand-name")).toHaveText("Arpan Nagar");
  await expect(page.locator("[data-menu-toggle]")).toBeHidden();
  await expect(page.locator("#mobile-nav")).toBeHidden();
  await expect(page.locator(".nav-divider")).toBeVisible();
  await expect(page.locator("[data-sound-toggle]")).toBeVisible();

  for (const name of ["Work", "Education", "Projects", "Research", "Writing", "About"]) {
    await expect(page.locator(".site-nav").getByRole("link", { name })).toBeVisible();
  }

  const navTops = await page.locator(".site-nav a").evaluateAll((links) => links.map((link) => Math.round(link.getBoundingClientRect().top)));
  expect(new Set(navTops).size).toBe(1);
});

test("mobile header is a single row and the menu drawer toggles cleanly", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "mobile header check");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const header = page.locator(".site-header");
  const headerInner = page.locator(".header-inner");
  const toggle = page.locator("[data-menu-toggle]");
  const drawer = page.locator("#mobile-nav");

  const closedHeader = await header.boundingBox();
  const closedInner = await headerInner.boundingBox();
  expect(closedHeader.height).toBeLessThanOrEqual(70);
  expect(closedInner.height).toBeLessThanOrEqual(70);

  await expect(page.locator(".brand-mark")).toBeVisible();
  await expect(page.locator(".brand-name")).toHaveText("Arpan Nagar");
  await expect(page.locator("[data-sound-toggle]")).toBeVisible();
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveAttribute("aria-controls", "mobile-nav");
  await expect(drawer).toBeHidden();
  await expect(page.locator(".site-nav")).toBeHidden();

  const wrappedNavRows = await page.locator(".site-header .site-nav a").evaluateAll((links) => {
    return links.filter((link) => {
      const style = window.getComputedStyle(link);
      return style.display !== "none" && style.visibility !== "hidden" && link.getClientRects().length > 0;
    }).length;
  });
  expect(wrappedNavRows).toBe(0);

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);

  const portrait = page.locator(".hero-portrait");
  const portraitBox = await portrait.boundingBox();
  expect(portraitBox.y - (closedHeader.y + closedHeader.height)).toBeGreaterThanOrEqual(27);

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(drawer).toBeVisible();

  const labels = ["Work", "Education", "Projects", "Research", "Writing", "About"];
  for (const name of labels) {
    const link = drawer.getByRole("link", { name });
    await expect(link).toBeVisible();
    await expect(link).toBeEnabled();
    const box = await link.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
  }

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(drawer).toBeHidden();

  await toggle.click();
  await drawer.getByRole("link", { name: "Work" }).click();
  await expect(page).toHaveURL(/#work$/);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(drawer).toBeHidden();
  const workHeading = page.getByRole("heading", { name: "Work", exact: true });
  await expect(workHeading).toBeVisible();
  const workBox = await workHeading.boundingBox();
  const headerAfterNav = await header.boundingBox();
  expect(workBox.y).toBeGreaterThanOrEqual(headerAfterNav.y + headerAfterNav.height);

  await toggle.click();
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(drawer).toBeHidden();

  await toggle.click();
  await page.locator(".hero-portrait").click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(drawer).toBeHidden();

  await toggle.click();
  await drawer.getByRole("link", { name: "Writing" }).click();
  await expect(page).toHaveURL(/\/blog\/$/);
});
