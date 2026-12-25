import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { transformWithEsbuild, type Plugin } from "vite";
import { defineConfig } from "vitest/config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function collectFiles(dir: string, rootDir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(fullPath, rootDir)));
    } else if (entry.isFile()) {
      const rel = path.relative(rootDir, fullPath).split(path.sep).join("/");
      if (rel === "sw.js" || rel === "_headers" || rel.endsWith(".map")) {
        continue;
      }
      files.push(rel);
    }
  }

  return files.sort();
}

function alwServiceWorkerPlugin(appVersion: string): Plugin {
  let outDir = path.resolve(__dirname, "dist");

  return {
    name: "alw-service-worker",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const files = await collectFiles(outDir, outDir);
      const hash = createHash("sha256");
      hash.update(appVersion);

      for (const relPath of files) {
        const bytes = await readFile(path.join(outDir, relPath));
        hash.update(relPath);
        hash.update(bytes);
      }

      const cacheVersion = `${appVersion}-${hash.digest("hex").slice(0, 12)}`;
      const precacheUrls = ["/", ...files.map((f) => `/${f}`)];

      const swSourcePath = path.resolve(__dirname, "src/sw.ts");
      const swSource = await readFile(swSourcePath, "utf8");

      const compiled = await transformWithEsbuild(swSource, swSourcePath, {
        loader: "ts",
        target: "es2022",
        minify: true,
        define: {
          __ALW_CACHE_VERSION__: JSON.stringify(cacheVersion),
          __ALW_PRECACHE_URLS__: JSON.stringify(precacheUrls),
        },
      });

      await writeFile(path.join(outDir, "sw.js"), compiled.code, "utf8");
    },
  };
}

export default defineConfig(() => {
  const appVersion = process.env.VITE_APP_VERSION || "0.1.0";

  return {
    plugins: [react(), alwServiceWorkerPlugin(appVersion)],
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
    },
    server: {
      port: 5173,
      proxy: {
        "/api": {
          target: "http://127.0.0.1:8787",
          changeOrigin: true,
        },
      },
    },
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: ["./src/test/setup.ts"],
      exclude: ["e2e/**", "node_modules/**"],
    },
  };
});
