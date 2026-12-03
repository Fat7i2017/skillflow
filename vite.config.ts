import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import type { IncomingMessage, ServerResponse } from "node:http";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

const graphFile = join(
  fileURLToPath(new URL(".", import.meta.url)),
  "data",
  "skillflow.json",
);
const skillPackagesDir = join(dirname(graphFile), "skills");

// Browsers must use the API from the same origin; CLI clients have no Origin.
function allowApiRequest(req: IncomingMessage, res: ServerResponse): boolean {
  const origin = req.headers.origin;
  const crossSite = req.headers["sec-fetch-site"] === "cross-site";
  let sameOrigin = !origin;
  try { if (origin) sameOrigin = new URL(origin).host === req.headers.host; } catch { sameOrigin = false; }
  if (crossSite || !sameOrigin) {
    res.statusCode = 403;
    res.end(JSON.stringify({ error: "Use the editor on the same origin" }));
    return false;
  }
  if (["POST", "PUT"].includes(req.method ?? "") &&
      req.headers["content-type"]?.split(";")[0].trim() !== "application/json") {
    res.statusCode = 415;
    res.end(JSON.stringify({ error: "Use application/json" }));
    return false;
  }
  return true;
}

function validPackagePath(path: string): boolean {
  if (["SKILL.md", "skillflow.graph.json", "agents/openai.yaml"].includes(path)) return true;
  const parts = path.split("/");
  return parts.length === 2 && ["scripts", "references", "assets"].includes(parts[0]) &&
    !!parts[1] && !parts[1].startsWith(".") && !/[\\/\0]/.test(parts[1]);
}

function packageStore(): Plugin {
  return {
    name: "skillflow-package-store",
    configureServer(server) {
      server.middlewares.use("/api/package", async (req, res) => {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        if (!allowApiRequest(req, res)) return;
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: "Use POST" }));
          return;
        }
        let revisionDir = "";
        try {
          const chunks: Buffer[] = [];
          let size = 0;
          for await (const chunk of req) {
            const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
            size += bytes.length;
            if (size > 4_000_000) throw new Error("Package is too large");
            chunks.push(bytes);
          }
          const input = JSON.parse(Buffer.concat(chunks).toString("utf8")) as { name?: unknown; entries?: unknown };
          if (typeof input.name !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.name) ||
            !Array.isArray(input.entries) || input.entries.length < 2 || input.entries.length > 64)
            throw new Error("Invalid package name or file list");
          const entries = input.entries as Array<{ path?: unknown; base64?: unknown }>;
          const paths = new Set<string>();
          let decodedSize = 0;
          for (const entry of entries) {
            if (typeof entry.path !== "string" || !validPackagePath(entry.path) ||
              typeof entry.base64 !== "string" || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(entry.base64) ||
              paths.has(entry.path)) throw new Error("Invalid or duplicate package file");
            paths.add(entry.path);
            decodedSize += Buffer.byteLength(entry.base64, "base64");
            if (decodedSize > 2_500_000) throw new Error("Package files are too large");
          }
          if (!paths.has("SKILL.md") || !paths.has("skillflow.graph.json"))
            throw new Error("Package needs SKILL.md and skillflow.graph.json");
          const revision = `${new Date().toISOString().replace(/[:.]/g, "-")}-${randomUUID().slice(0, 8)}`;
          revisionDir = join(skillPackagesDir, input.name, revision);
          for (const entry of entries) {
            const path = join(revisionDir, entry.path as string);
            await mkdir(dirname(path), { recursive: true });
            await writeFile(path, Buffer.from(entry.base64 as string, "base64"));
          }
          res.end(JSON.stringify({ saved: true, path: revisionDir }));
        } catch (error) {
          if (revisionDir) await rm(revisionDir, { recursive: true, force: true });
          res.statusCode = 400;
          res.end(JSON.stringify({ error: error instanceof Error ? error.message : "Could not save package" }));
        }
      });
    },
  };
}

function graphStore(): Plugin {
  return {
    name: "skillflow-graph-store",
    configureServer(server) {
      server.middlewares.use("/api/graph", async (req, res) => {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        if (!allowApiRequest(req, res)) return;
        if (req.method === "GET") {
          try {
            res.end(await readFile(graphFile, "utf8"));
          } catch (error) {
            const code = (error as NodeJS.ErrnoException).code;
            res.statusCode = code === "ENOENT" ? 404 : 500;
            res.end(
              JSON.stringify({
                error:
                  code === "ENOENT"
                    ? "No saved graph yet"
                    : "Could not read graph",
              }),
            );
          }
          return;
        }
        if (req.method !== "PUT") {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: "Use GET or PUT" }));
          return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        for await (const chunk of req) {
          const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          size += bytes.length;
          if (size > 2_000_000) {
            res.statusCode = 413;
            res.end(JSON.stringify({ error: "Graph is too large" }));
            return;
          }
          chunks.push(bytes);
        }
        try {
          const graph: unknown = JSON.parse(
            Buffer.concat(chunks).toString("utf8"),
          );
          if (
            !graph ||
            typeof graph !== "object" ||
            ![1, 2].includes((graph as { version?: number }).version ?? -1) ||
            !Array.isArray((graph as { nodes?: unknown }).nodes) ||
            !Array.isArray((graph as { edges?: unknown }).edges)
          )
            throw new Error("Invalid graph");
          await mkdir(dirname(graphFile), { recursive: true });
          const temp = `${graphFile}.${randomUUID()}.tmp`;
          await writeFile(temp, JSON.stringify(graph, null, 2) + "\n", "utf8");
          await rename(temp, graphFile);
          res.end(JSON.stringify({ saved: true }));
        } catch {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: "Invalid or unwritable graph" }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: mode === "pages" ? "/skillflow/" : "/",
  plugins: [react(), graphStore(), packageStore()],
  server: { watch: { ignored: ["**/data/**"] } },
}));
