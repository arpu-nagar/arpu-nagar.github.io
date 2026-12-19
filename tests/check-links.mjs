import fs from "node:fs";
import path from "node:path";

const site = path.resolve("_site");
const failures = [];
const botWalled = [
  "linkedin.com",
  "tesla.com",
  "scholar.google.com",
  "philarchive.org",
  "philpapers.org",
  "reddit.com",
  "doi.org",
  "linkinghub.elsevier.com",
  "elsevier.com",
];

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

const urls = new Set();
for (const file of walk(site)) {
  if (!/\.(html|txt|md|xml)$/.test(file)) continue;
  const text = fs.readFileSync(file, "utf8");
  for (const match of text.matchAll(/https?:\/\/[^\s"'<>)]+/g)) {
    urls.add(match[0].replace(/[.,;]+$/, ""));
  }
}

async function check(url) {
  const host = hostOf(url);
  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "follow",
      headers: { "user-agent": "Mozilla/5.0 arpannagar-link-check" },
    });
    const code = response.status;
    if (code >= 200 && code < 400) return;
    if ((code === 401 || code === 403 || code === 429 || code === 999) && botWalled.some((item) => host.endsWith(item))) {
      return;
    }
    failures.push(`${code} ${url}`);
  } catch (error) {
    failures.push(`ERR ${url} (${error.message})`);
  }
}

const external = [...urls].filter((url) => {
  return (
    !url.startsWith("https://www.arpannagar.tech") &&
    !url.includes("fonts.googleapis.com") &&
    !url.includes("fonts.gstatic.com") &&
    !url.includes("googletagmanager.com") &&
    !url.includes("schema.org") &&
    !url.includes("sitemaps.org") &&
    !url.includes("w3.org")
  );
});

for (const url of external) {
  await check(url);
}

if (failures.length) {
  console.error(`Link check failed (${failures.length}):`);
  for (const item of failures) console.error(`- ${item}`);
  process.exit(1);
}

console.log(`Link check passed for ${external.length} external URLs.`);
