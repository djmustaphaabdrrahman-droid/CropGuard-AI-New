import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export function normalizeVerifiedOrigin(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Provide a valid HTTPS production origin.");
  }

  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    ["localhost", "127.0.0.1", "example.com", "example.test"].includes(
      url.hostname.toLowerCase(),
    )
  ) {
    throw new Error(
      "Origin must be a verified HTTPS production domain without path, query, or fragment.",
    );
  }

  return url.origin;
}

export async function configurePublicSeo({ root, origin }) {
  const normalizedOrigin = normalizeVerifiedOrigin(origin);
  const variants = [
    { path: "/", file: "index.html", language: "ar" },
    { path: "/en/", file: "en/index.html", language: "en" },
  ];

  for (const variant of variants) {
    const file = path.join(root, variant.file);
    const contents = await readFile(file, "utf8");
    const canonicalUrl = `${normalizedOrigin}${variant.path}`;
    const alternateTags = variants
      .map(
        (alternate) =>
          `<link rel="alternate" hreflang="${alternate.language}" href="${normalizedOrigin}${alternate.path}" />`,
      )
      .join("\n    ");
    const metadata = [
      `<link rel="canonical" href="${canonicalUrl}" />`,
      alternateTags,
      `<link rel="alternate" hreflang="x-default" href="${normalizedOrigin}/" />`,
      `<meta property="og:url" content="${canonicalUrl}" />`,
      `<meta property="og:image" content="${normalizedOrigin}/assets/cropguard-logo.webp" />`,
      `<meta name="twitter:image" content="${normalizedOrigin}/assets/cropguard-logo.webp" />`,
    ].join("\n    ");

    if (!contents.includes("<!-- VERIFIED_DOMAIN_METADATA -->")) {
      throw new Error(`SEO injection marker not found in ${variant.file}`);
    }

    await writeFile(
      file,
      contents.replace("<!-- VERIFIED_DOMAIN_METADATA -->", metadata),
      "utf8",
    );
  }

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${variants
    .map((variant) => {
      const alternates = variants
        .map(
          (alternate) =>
            `    <xhtml:link rel="alternate" hreflang="${alternate.language}" href="${normalizedOrigin}${alternate.path}" />`,
        )
        .join("\n");
      return `  <url>\n    <loc>${normalizedOrigin}${variant.path}</loc>\n${alternates}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${normalizedOrigin}/" />\n  </url>`;
    })
    .join("\n")}\n</urlset>\n`;
  await writeFile(path.join(root, "sitemap.xml"), sitemap, "utf8");
  await writeFile(
    path.join(root, "robots.txt"),
    `User-agent: *\nAllow: /\nSitemap: ${normalizedOrigin}/sitemap.xml\n`,
    "utf8",
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const origin = process.env.VERIFIED_PUBLIC_SITE_ORIGIN;
  if (!origin) {
    console.error(
      "Set VERIFIED_PUBLIC_SITE_ORIGIN to the verified HTTPS domain before generating canonical metadata and sitemap.xml.",
    );
    process.exitCode = 1;
  } else {
    const root = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      "../dist/website",
    );
    configurePublicSeo({ root, origin }).then(
      () => console.log(`Generated verified-domain SEO metadata in ${root}`),
      (error) => {
        console.error(error instanceof Error ? error.message : error);
        process.exitCode = 1;
      },
    );
  }
}
