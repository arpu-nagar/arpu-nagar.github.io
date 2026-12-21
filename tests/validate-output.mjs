import fs from "node:fs";
import path from "node:path";

const site = path.resolve("_site");
const failures = [];

function fail(message) {
  failures.push(message);
}

function read(rel) {
  const file = path.join(site, rel);
  if (!fs.existsSync(file)) {
    fail(`Missing built file: ${rel}`);
    return "";
  }
  return fs.readFileSync(file, "utf8");
}

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

const required = [
  "index.html",
  "about/index.html",
  "blog/index.html",
  "blog/2024/three-body-problem/index.html",
  "blog/2023/cali-dec-23/index.html",
  "404.html",
  "llms.txt",
  "llms-full.txt",
  "index.md",
  "about.md",
  "robots.txt",
  "sitemap.xml",
  "assets/Arpan_Nagar_Resume.pdf",
  "assets/og/og-image.jpg",
  "assets/img/prof_pic.jpeg",
  "assets/img/prof_pic.webp",
  "assets/js/site.js",
  "CNAME",
];

for (const rel of required) {
  if (!fs.existsSync(path.join(site, rel))) fail(`Missing built file: ${rel}`);
}

const pages = [
  "index.html",
  "about/index.html",
  "blog/index.html",
  "blog/2024/three-body-problem/index.html",
  "blog/2023/cali-dec-23/index.html",
  "404.html",
];

for (const rel of pages) {
  const html = read(rel);
  if (!html) continue;
  if (!/<html[^>]*lang="en"/.test(html)) fail(`${rel}: missing lang=en`);
  if (!html.includes("<title>")) fail(`${rel}: missing title`);
  if (!html.includes('name="description"')) fail(`${rel}: missing meta description`);
  if (!html.includes('rel="canonical"')) fail(`${rel}: missing canonical`);
  if (!html.includes("https://www.arpannagar.tech")) fail(`${rel}: canonical host is not www.arpannagar.tech`);
  if (html.includes("http://arpu-nagar.github.com")) fail(`${rel}: stale canonical host`);
  if (html.includes("https://arpannagar.tech/") && !html.includes("https://www.arpannagar.tech/")) {
    fail(`${rel}: apex host used without www`);
  }
  if (!html.includes('property="og:title"')) fail(`${rel}: missing Open Graph title`);
  if (!html.includes('name="twitter:card"')) fail(`${rel}: missing Twitter card`);
  if (!html.includes("G-JJRHEFD3HS")) fail(`${rel}: missing Google Analytics ID`);
  if (!html.includes('google-site-verification" content="-K7YT2FEoS0TjnACMLW72hk1vFkrY0IWkOy-SruxJWM"')) {
    fail(`${rel}: missing Google Search Console verification`);
  }
  const h1s = html.match(/<h1[\s>]/g) || [];
  if (h1s.length !== 1) fail(`${rel}: expected one h1, found ${h1s.length}`);
  if (html.includes("352-709-6863") || html.includes("3527096863")) fail(`${rel}: phone number published`);

  const jsonBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (jsonBlocks.length === 0) fail(`${rel}: missing JSON-LD`);
  for (const block of jsonBlocks) {
    try {
      const data = JSON.parse(block[1]);
      const text = JSON.stringify(data);
      if (!text.includes("https://www.arpannagar.tech")) fail(`${rel}: JSON-LD missing canonical URL`);
      if (!text.includes("https://www.arpannagar.tech/#person")) fail(`${rel}: JSON-LD missing Person @id`);
    } catch (error) {
      fail(`${rel}: invalid JSON-LD (${error.message})`);
    }
  }
}

const forbidden = [
  "4.0 GPA",
  "GPA 4.0",
  "GPA: 4.0",
  "4.0/4.0",
  "GPA 3.66",
  "3.66 GPA",
  "3.66/4.0",
  "10,000+",
  "10000+",
  "getmyvaccine.in",
  "enact.rc.ufl.edu",
  "arpannagar@ufl.edu",
  "x.com/arpunagar",
  "@arpunagar",
  "97741686",
  "codechef.com",
  "CodeChef",
  "Jun 2024 – Present",
  "Jun 2024 - Present",
  "Aug 2024 – present",
  "August 2024 – present",
  "Progressive-Rock-music-classification",
];

const scanned = [
  "index.html",
  "about/index.html",
  "llms.txt",
  "llms-full.txt",
  "index.md",
  "about.md",
  "blog/index.html",
  "blog/2024/three-body-problem/index.html",
  "blog/2023/cali-dec-23/index.html",
];

for (const rel of scanned) {
  const text = read(rel);
  for (const needle of forbidden) {
    if (text.includes(needle)) fail(`${rel} still contains forbidden text: ${needle}`);
  }
}

const home = read("index.html");
for (const needle of [
  "Software Engineer",
  "Tesla",
  "SKU configuration platform",
  "400+",
  "1,000 RPS",
  "University of Florida",
  "Manipal Institute of Technology",
  "worksFor",
  "alumniOf",
  "ProfilePage",
  "assets/Arpan_Nagar_Resume.pdf",
  "fetchpriority=\"high\"",
  "Portrait of Arpan Nagar",
  "Architecting global product platforms and applied AI at Tesla.",
  "Global Platforms &amp; Applied AI",
  "Modernization &amp; Real-Time Data",
  ">Work</h2>",
  ">Education</h2>",
  ">Projects</h2>",
  ">Research</h2>",
  ">Highlights</h2>",
  "Technical note +",
  "SOX-compliant AI data layer",
  "flame graphs",
  "Debezium",
  "I build and own the SKU configuration platform",
  "I rebuilt a legacy Java servlet",
  "Intern · Aug 2024 – Jan 2025",
  "Engineer · Jun 2025 – Present",
  "Intern · Jan 2022 – Jul 2022",
  "May 2021",
  "CoWIN APIs",
  "arXiv:2504.10821",
  "https://arxiv.org/abs/2504.10821",
  "PhilArchive NAGAIA-4",
  "https://philarchive.org/rec/NAGAIA-4",
  "preprint",
  "manuscript",
  "85.87%",
  "talk-around-town-native",
  "talk-around-town-backend",
  "arpu.nagar@gmail.com",
  "https://www.arpannagar.tech/#person",
  'jobTitle": "Software Engineer"',
  "text/markdown",
  "/index.md",
  "data-sound-toggle",
  "Mute click sound",
  'data-org="tesla"',
]) {
  if (needle === 'data-org="tesla"') continue;
  if (!home.includes(needle)) fail(`homepage missing: ${needle}`);
}
if (!home.includes('alt="Tesla"') || !home.includes("/assets/logos/tesla.svg")) {
  fail("homepage missing Tesla company logo");
}
if (!home.includes("/assets/logos/oracle.svg") || !home.includes("/assets/logos/uf.svg")) {
  fail("homepage missing Oracle or University of Florida logo");
}
if (!home.includes("/assets/logos/tech/go.svg") || !home.includes("/assets/logos/tech/aws.svg")) {
  fail("homepage missing full-color tech logos");
}
if (!home.includes("org-mark") || !home.includes("badge")) fail("homepage missing logo marks");
if (/<ul[\s>]|<li[\s>]/.test(home)) fail("homepage still contains bullet lists");
if (home.includes("role=\"tablist\"") || home.includes("impact-strip") || home.includes("work-grid")) {
  fail("homepage still contains the retired chart or card layout");
}
if (!home.includes('class="brand wordmark"')) fail("homepage missing the brand mark");
if (home.includes("Cormorant") || home.includes("F8F5F0") || home.includes("f8f5f0")) {
  fail("homepage still references the retired editorial palette or serif");
}
if (home.includes("logo-lockup")) fail("homepage still contains the logo strip");
if (home.includes("Software Engineer · Tesla · Fremont")) fail("homepage still contains the hero kicker");
if (home.includes("I own the SKU configuration platform")) fail("homepage still contains the extra hero intro");
if (home.includes("I interned at Tesla from August 2024")) fail("Tesla chapter still opens with internship framing");
if (home.includes("At Oracle India I was a Software Developer Intern")) fail("Oracle chapter still opens with internship framing");

const about = read("about/index.html");
for (const needle of [
  "About Arpan Nagar",
  "Standard Chartered",
  "May 2021 – Jul 2021",
  "Copy short bio",
  "Copy long bio",
  "bio-short",
  "bio-long",
  "Jun 2025 – Present",
  "Aug 2024 – Jan 2025",
  "Jan 2022 – Jul 2022",
  "Aug 2022 – Jul 2023",
  "arpu.nagar@gmail.com",
  "/about.md",
  "wordmark",
]) {
  if (!about.includes(needle)) fail(`about page missing: ${needle}`);
}

const blog = read("blog/index.html");
if (!blog.includes("wordmark")) fail("writing index missing home wordmark");

const post = read("blog/2024/three-body-problem/index.html");
if (!post.includes("BlogPosting") && !post.includes("Article")) {
  fail("writing page missing Article/BlogPosting JSON-LD");
}

const robots = read("robots.txt");
for (const bot of ["Googlebot", "Bingbot", "GPTBot", "ChatGPT-User", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Anthropic-AI"]) {
  if (!robots.includes(bot)) fail(`robots.txt missing ${bot}`);
}
if (!robots.includes("Sitemap: https://www.arpannagar.tech/sitemap.xml")) {
  fail("robots.txt missing canonical sitemap");
}
if (/Disallow:\s*\//.test(robots)) fail("robots.txt still disallows crawling");

const sitemap = read("sitemap.xml");
for (const loc of [
  "https://www.arpannagar.tech/",
  "https://www.arpannagar.tech/about/",
  "https://www.arpannagar.tech/blog/",
  "https://www.arpannagar.tech/blog/2024/three-body-problem/",
  "https://www.arpannagar.tech/blog/2023/cali-dec-23/",
  "https://www.arpannagar.tech/assets/Arpan_Nagar_Resume.pdf",
  "https://www.arpannagar.tech/index.md",
  "https://www.arpannagar.tech/about.md",
]) {
  if (!sitemap.includes(loc)) fail(`sitemap missing ${loc}`);
}

const llms = read("llms.txt");
if (!llms.startsWith("# Arpan Nagar")) fail("llms.txt missing title");
for (const needle of [
  "https://www.arpannagar.tech/",
  "https://www.arpannagar.tech/index.md",
  "https://www.arpannagar.tech/about.md",
  "arpu.nagar@gmail.com",
  "August 2024 – January 2025",
  "June 2025 – Present",
  "January 2022 – July 2022",
  "August 2022 – July 2023",
  "May 2021 – July 2021",
  "May 2025",
  "arXiv:2504.10821",
  "NAGAIA-4",
]) {
  if (!llms.includes(needle)) fail(`llms.txt missing: ${needle}`);
}

const person = JSON.parse([...home.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)][0][1]);
const graph = person["@graph"] || [];
const personNode = graph.find((node) => node["@type"] === "Person");
if (!personNode) fail("homepage JSON-LD missing Person");
else {
  if (personNode["@id"] !== "https://www.arpannagar.tech/#person") fail("Person @id is not stable");
  if (personNode.jobTitle !== "Software Engineer") fail("Person jobTitle mismatch");
  const sameAs = personNode.sameAs || [];
  for (const url of [
    "https://www.linkedin.com/in/arpan-nagar-231815152",
    "https://github.com/arpu-nagar",
    "https://arxiv.org/abs/2504.10821",
    "https://philarchive.org/rec/NAGAIA-4",
  ]) {
    if (!sameAs.includes(url)) fail(`Person sameAs missing ${url}`);
  }
}

const htmlFiles = walk(site).filter((file) => file.endsWith(".html"));
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  const hrefs = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  for (const href of hrefs) {
    if (!href.startsWith("/") || href.startsWith("//")) continue;
    const clean = href.split("#")[0].split("?")[0];
    if (!clean || clean === "/") continue;
    const target = path.join(site, clean);
    const asIndex = path.join(site, clean, "index.html");
    if (!fs.existsSync(target) && !fs.existsSync(asIndex)) {
      fail(`${path.relative(site, file)}: broken internal link ${href}`);
    }
  }

  const images = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  for (const img of images) {
    if (!/\salt="[^"]+"/.test(img)) fail(`${path.relative(site, file)}: image missing alt text`);
    if (!/\swidth="\d+"/.test(img) || !/\sheight="\d+"/.test(img)) {
      fail(`${path.relative(site, file)}: image missing width/height`);
    }
  }
}

if (failures.length) {
  console.error(`Output validation failed (${failures.length}):`);
  for (const item of failures) console.error(`- ${item}`);
  process.exit(1);
}

console.log(`Output validation passed for ${htmlFiles.length} HTML files.`);
