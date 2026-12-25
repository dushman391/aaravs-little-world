import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, "../dist");

const BUDGETS = {
  jsGzipBytes: 100 * 1024, // 100 KB gzipped JS budget
  cssGzipBytes: 20 * 1024, // 20 KB gzipped CSS budget
  totalShellGzipBytes: 200 * 1024, // 200 KB total precached app shell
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
  let jsGzip = 0;
  let cssGzip = 0;
  let totalGzip = 0;

  for (const file of files) {
    const data = await readFile(file);
    const gz = gzipSync(data).byteLength;
    const rel = path.relative(DIST_DIR, file);
    totalGzip += gz;
    if (file.endsWith(".js")) {
      jsGzip += gz;
    } else if (file.endsWith(".css")) {
      cssGzip += gz;
    }
    console.log(`  ${rel.padEnd(40)} raw=${kb(data.byteLength).padStart(9)}  gzip=${kb(gz).padStart(9)}`);
  }

  console.log("\nBundle budget summary:");
  console.log(`  JS gzip:    ${kb(jsGzip)} / ${kb(BUDGETS.jsGzipBytes)}`);
  console.log(`  CSS gzip:   ${kb(cssGzip)} / ${kb(BUDGETS.cssGzipBytes)}`);
  console.log(`  Total gzip: ${kb(totalGzip)} / ${kb(BUDGETS.totalShellGzipBytes)}`);

  const failures = [];
  if (jsGzip > BUDGETS.jsGzipBytes) {
    failures.push(`JS gzip (${kb(jsGzip)}) exceeds budget (${kb(BUDGETS.jsGzipBytes)})`);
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
