import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, "../dist");

const BUDGETS = {
  entryJsGzipBytes: 100 * 1024, // 100 KB gzipped initial entry JS budget
  lazyChunkJsGzipBytes: 50 * 1024, // 50 KB gzipped per lazy-loaded place chunk
  cssGzipBytes: 20 * 1024, // 20 KB gzipped CSS budget
  totalShellGzipBytes: 200 * 1024, // 200 KB total precached app shell (incl. lazy chunks)
};

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await walk(full)));
    } else if (entry.isFile() && !entry.name.endsWith(".map")) {
      results.push(full);
    }
  }
  return results;
}

function kb(bytes) {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

async function main() {
  const files = await walk(DIST_DIR);
  const indexHtml = await readFile(path.join(DIST_DIR, "index.html"), "utf8");
  const entryAssets = new Set(
    [...indexHtml.matchAll(/src="\/([^"]+\.js)"/g)].map((m) => m[1]),
  );
  entryAssets.add("sw.js");

  let entryJsGzip = 0;
  let totalJsGzip = 0;
  const lazyJsChunks = [];
  let cssGzip = 0;
  let totalGzip = 0;

  for (const file of files) {
    const data = await readFile(file);
    const gz = gzipSync(data).byteLength;
    const rel = path.relative(DIST_DIR, file).split(path.sep).join("/");
    totalGzip += gz;
    if (file.endsWith(".js")) {
      totalJsGzip += gz;
      if (entryAssets.has(rel)) {
        entryJsGzip += gz;
      } else {
        lazyJsChunks.push({ rel, gz });
      }
    } else if (file.endsWith(".css")) {
      cssGzip += gz;
    }
    console.log(`  ${rel.padEnd(40)} raw=${kb(data.byteLength).padStart(9)}  gzip=${kb(gz).padStart(9)}`);
  }

  console.log("\nBundle budget summary:");
  console.log(`  Entry JS gzip: ${kb(entryJsGzip)} / ${kb(BUDGETS.entryJsGzipBytes)}`);
  for (const chunk of lazyJsChunks) {
    console.log(`  Lazy JS gzip:  ${kb(chunk.gz)} / ${kb(BUDGETS.lazyChunkJsGzipBytes)} (${chunk.rel})`);
  }
  console.log(`  Total JS gzip: ${kb(totalJsGzip)}`);
  console.log(`  CSS gzip:      ${kb(cssGzip)} / ${kb(BUDGETS.cssGzipBytes)}`);
  console.log(`  Total gzip:    ${kb(totalGzip)} / ${kb(BUDGETS.totalShellGzipBytes)}`);

  const failures = [];
  if (entryJsGzip > BUDGETS.entryJsGzipBytes) {
    failures.push(`Entry JS gzip (${kb(entryJsGzip)}) exceeds budget (${kb(BUDGETS.entryJsGzipBytes)})`);
  }
  for (const chunk of lazyJsChunks) {
    if (chunk.gz > BUDGETS.lazyChunkJsGzipBytes) {
      failures.push(`Lazy chunk ${chunk.rel} (${kb(chunk.gz)}) exceeds budget (${kb(BUDGETS.lazyChunkJsGzipBytes)})`);
    }
  }
  if (cssGzip > BUDGETS.cssGzipBytes) {
    failures.push(`CSS gzip (${kb(cssGzip)}) exceeds budget (${kb(BUDGETS.cssGzipBytes)})`);
  }
  if (totalGzip > BUDGETS.totalShellGzipBytes) {
    failures.push(`Total shell gzip (${kb(totalGzip)}) exceeds budget (${kb(BUDGETS.totalShellGzipBytes)})`);
  }

  if (failures.length > 0) {
    console.error("\nBundle budget check FAILED:");
    for (const f of failures) {
      console.error(`  - ${f}`);
    }
    process.exit(1);
  }

  console.log("\nBundle budget check PASSED.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
