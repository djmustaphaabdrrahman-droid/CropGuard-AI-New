import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import {
  configurePublicSeo,
  normalizeVerifiedOrigin,
} from "./configure-public-site-seo.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

describe("public website", () => {
  it("provides Arabic and English static routes with distinct localized metadata", async () => {
    const arabic = await readFile(
      path.join(root, "website/index.html"),
      "utf8",
    );
    const english = await readFile(
      path.join(root, "website/en/index.html"),
      "utf8",
    );

    assert.match(arabic, /<html lang="ar" dir="rtl">/);
    assert.match(english, /<html lang="en" dir="ltr">/);
    assert.match(arabic, /CropGuard AI \| أبحاث الزراعة الدقيقة/);
    assert.match(english, /CropGuard AI \| Precision Agriculture Research/);
    assert.match(arabic, /Triticum durum/);
    assert.match(arabic, /Triticum aestivum/);
    assert.match(arabic, /Hordeum vulgare/);
    assert.match(english, /No claimed field\s+results/);
  });

  it("does not commit a canonical production host or fake contact details", async () => {
    for (const file of ["website/index.html", "website/en/index.html"]) {
      const html = await readFile(path.join(root, file), "utf8");
      assert.match(html, /VERIFIED_DOMAIN_METADATA/);
      assert.doesNotMatch(html, /<link rel="canonical"/);
      assert.doesNotMatch(html, /@[a-z0-9.-]+\.[a-z]{2,}/i);
    }
  });

  it("keeps local section links connected to semantic page targets", async () => {
    for (const file of ["website/index.html", "website/en/index.html"]) {
      const html = await readFile(path.join(root, file), "utf8");
      const ids = new Set(
        [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]),
      );
      const localFragments = [...html.matchAll(/\bhref="#([^"]+)"/g)].map(
        (match) => match[1],
      );

      assert.ok(localFragments.length > 0);
      for (const fragment of localFragments) {
        assert.ok(ids.has(fragment), `${file} links to missing #${fragment}`);
      }
    }
  });

  it("accepts only HTTPS origins without sample, local, or path components", () => {
    assert.equal(
      normalizeVerifiedOrigin("https://cropguard.example.org"),
      "https://cropguard.example.org",
    );
    for (const origin of [
      "http://cropguard.example.org",
      "https://example.com",
      "https://localhost",
      "https://cropguard.example.org/path",
    ]) {
      assert.throws(() => normalizeVerifiedOrigin(origin));
    }
  });

  it("generates canonical, hreflang, robots, and sitemap only after an origin is supplied", async () => {
    const temporaryRoot = await mkdtemp(
      path.join(os.tmpdir(), "cropguard-site-seo-"),
    );
    try {
      await cp(path.join(root, "website"), temporaryRoot, {
        recursive: true,
      });
      await configurePublicSeo({
        root: temporaryRoot,
        origin: "https://cropguard.example.org",
      });

      const arabic = await readFile(
        path.join(temporaryRoot, "index.html"),
        "utf8",
      );
      const english = await readFile(
        path.join(temporaryRoot, "en/index.html"),
        "utf8",
      );
      const sitemap = await readFile(
        path.join(temporaryRoot, "sitemap.xml"),
        "utf8",
      );
      const robots = await readFile(
        path.join(temporaryRoot, "robots.txt"),
        "utf8",
      );

      assert.match(
        arabic,
        /rel="canonical" href="https:\/\/cropguard\.example\.org\/"/,
      );
      assert.match(
        english,
        /hreflang="ar" href="https:\/\/cropguard\.example\.org\/"/,
      );
      assert.match(
        english,
        /hreflang="en" href="https:\/\/cropguard\.example\.org\/en\/"/,
      );
      assert.match(sitemap, /<urlset/);
      assert.equal((sitemap.match(/<loc>/g) ?? []).length, 2);
      assert.match(
        robots,
        /Sitemap: https:\/\/cropguard\.example\.org\/sitemap\.xml/,
      );
    } finally {
      await rm(temporaryRoot, { recursive: true, force: true });
    }
  });
});
