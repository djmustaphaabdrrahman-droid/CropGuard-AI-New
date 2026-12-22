import { cp, mkdir, readFile, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { configurePublicSeo } from "./configure-public-site-seo.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const destination = path.join(root, "dist", "website");
const source = path.join(root, "website");
const publicAssets = path.join(root, "public");

await rm(destination, { recursive: true, force: true });
await mkdir(path.join(destination, "assets"), { recursive: true });
await cp(source, destination, { recursive: true });
await cp(
  path.join(publicAssets, "cropguard-logo.webp"),
  path.join(destination, "assets", "cropguard-logo.webp"),
);
await cp(
  path.join(publicAssets, "cropguard-emblem.png"),
  path.join(destination, "assets", "cropguard-emblem.png"),
);

const sitePages = ["index.html", "en/index.html"];
for (const page of sitePages) {
  const file = path.join(destination, page);
  const contents = await readFile(file, "utf8");
  if (!contents.includes("VERIFIED_DOMAIN_METADATA")) {
    throw new Error(`SEO injection marker is missing from ${page}`);
  }
}

const origin = process.env.VERIFIED_PUBLIC_SITE_ORIGIN;
if (origin) {
  await configurePublicSeo({ root: destination, origin });
}

const assets = await readdir(path.join(destination, "assets"));
console.log(`Built public website at ${destination}`);
console.log(`Site routes: / and /en/; copied ${assets.length} public assets.`);
console.log(
  origin
    ? "Canonical, hreflang, and sitemap generated for the supplied verified origin."
    : "Production canonical URLs and sitemap omitted until a verified domain is supplied.",
);
