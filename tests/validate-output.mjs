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
  "blog/index.html",
  "blog/2024/three-body-problem/index.html",
  "blog/2023/cali-dec-23/index.html",
  "404.html",
  "llms.txt",
  "llms-full.txt",
  "robots.txt",
  "sitemap.xml",
  "assets/Arpan_Nagar_Resume.pdf",
  "assets/og/og-image.jpg",
  "assets/img/prof_pic.jpeg",
  "assets/img/prof_pic.webp",
  "CNAME",
];

for (const rel of required) {
  if (!fs.existsSync(path.join(site, rel))) fail(`Missing built file: ${rel}`);
}

const pages = [
  "index.html",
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
    } catch (error) {
      fail(`${rel}: invalid JSON-LD (${error.message})`);
    }
  }
}

const home = read("index.html");
for (const needle of [
  "Software Engineer",
  "Tesla",
  "SKU configuration platform",
  "400+",
  "1,000 RPS",
  "getmyvaccine.in",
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
  "Research &amp; Public Work",
  "Technical note +",
  "SOX-compliant AI data layer",
  "flame graphs",
  "Debezium",
  "10,000+",
  "I build and own",
]) {
  if (!home.includes(needle)) fail(`homepage missing: ${needle}`);
}
if (/<ul[\s>]|<li[\s>]/.test(home)) fail("homepage still contains bullet lists");
if (home.includes("role=\"tablist\"") || home.includes("impact-strip") || home.includes("work-grid")) {
  fail("homepage still contains the retired chart or card layout");
}
if (home.includes('class="wordmark"')) fail("homepage should not include the top-left wordmark");
if (home.includes("Work measured by what it changed")) fail("homepage still has retired impact heading");
if (home.includes("Notes kept in a quieter register")) fail("homepage still has retired writing heading");
if (home.includes("Warm ivory paper")) fail("homepage still has the meta colophon");

const blog = read("blog/index.html");
if (!blog.includes('class="wordmark"')) fail("writing index missing home wordmark");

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
  "https://www.arpannagar.tech/blog/",
  "https://www.arpannagar.tech/blog/2024/three-body-problem/",
  "https://www.arpannagar.tech/blog/2023/cali-dec-23/",
  "https://www.arpannagar.tech/assets/Arpan_Nagar_Resume.pdf",
]) {
  if (!sitemap.includes(loc)) fail(`sitemap missing ${loc}`);
}
if (sitemap.includes("https://arpannagar.tech/") && !sitemap.includes("https://www.arpannagar.tech/")) {
  fail("sitemap uses apex host");
}

const llms = read("llms.txt");
if (!llms.startsWith("# Arpan Nagar")) fail("llms.txt missing title");
if (!llms.includes("https://www.arpannagar.tech/")) fail("llms.txt missing canonical site");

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
