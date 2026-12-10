/**
 * Prépare le dossier dist/ pour Netlify : uniquement le front statique.
 * Le backend (backend/), la base, les sources et les scripts restent exclus.
 */
import { cp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const out = path.join(root, "dist");

const EXCLUDED_DIRS = new Set([
  "backend",
  "data",
  "dist",
  "node_modules",
  "scripts",
  "src",
  ".git",
  ".vscode",
]);

const EXCLUDED_FILES = new Set([
  "netlify.toml",
  "package-lock.json",
  "package.json",
  "README.md",
  "server.js",
  "vite.config.js",
]);

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

const entries = await readdir(root, { withFileTypes: true });

for (const entry of entries) {
  if (entry.name.startsWith(".")) continue;

  if (entry.isDirectory()) {
    if (EXCLUDED_DIRS.has(entry.name)) continue;
    await cp(path.join(root, entry.name), path.join(out, entry.name), { recursive: true });
  } else {
    if (EXCLUDED_FILES.has(entry.name)) continue;
    await cp(path.join(root, entry.name), path.join(out, entry.name));
  }
}

// config.js est généré depuis la variable d'environnement Netlify
// ETAPRES_API_BASE (URL publique du backend Render). Vide en local.
const apiBase = String(process.env.ETAPRES_API_BASE || "").replace(/\/$/, "");
await writeFile(
  path.join(out, "config.js"),
  `// Généré au build Netlify.\nwindow.ETAPRES_API_BASE = ${JSON.stringify(apiBase)};\n`,
  "utf8"
);

console.log(`Front prêt dans ${out}`);
