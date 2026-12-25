import type { HealthResponse } from "@alw/shared";
import { Hono } from "hono";

export const app = new Hono<{ Bindings: Env }>();

function hasOptionalBinding(env: Env, key: string): boolean {
  return Boolean(Reflect.get(env, key));
}

app.get("/api/health", (c) => {
  const payload: HealthResponse = {
    status: "ok",
    service: "aaravs-little-world",
    version: c.env.APP_VERSION ?? "0.1.0",
    timestamp: new Date().toISOString(),
    bindings: {
      db: Boolean(c.env.DB),
      contentBucket: hasOptionalBinding(c.env, "CONTENT_BUCKET"),
      configKv: Boolean(c.env.CONFIG_KV),
    },
  };

  console.log(
    JSON.stringify({
      event: "health_check",
      status: payload.status,
      version: payload.version,
    }),
  );

  c.header("Cache-Control", "no-store");
  return c.json(payload, 200);
});

app.all("/api/*", (c) => {
  console.log(
    JSON.stringify({
      event: "api_not_found",
      method: c.req.method,
      path: c.req.path,
    }),
  );
  c.header("Cache-Control", "no-store");
  return c.json({ error: "Not Found" }, 404);
});

app.all("*", (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.json({ error: "Not Found" }, 404);
});

app.onError((err, c) => {
  console.error(
    JSON.stringify({
      event: "unhandled_error",
      path: c.req.path,
      error: err instanceof Error ? err.message : String(err),
    }),
  );
  return c.json({ error: "Internal Server Error" }, 500);
});

export default {
  fetch(request, env, ctx) {
    return app.fetch(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
