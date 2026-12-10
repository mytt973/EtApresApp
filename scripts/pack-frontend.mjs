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
  "emailLanding",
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
// API_BASE / API_URL sont acceptés comme alias pour éviter les erreurs de nom.
const rawApiBase =
  process.env.ETAPRES_API_BASE ||
  process.env.API_BASE ||
  process.env.API_URL ||
  "";
const apiBase = String(rawApiBase).trim().replace(/\/$/, "");

if (!apiBase) {
  console.warn(
    "ATTENTION : ETAPRES_API_BASE est vide. Le front appellera /api sur Netlify et recevra des 404. " +
    "Renseigne l'URL publique du backend Render dans les variables d'environnement Netlify, puis relance un déploiement."
  );
}

await writeFile(
  path.join(out, "config.js"),
  `// Généré au build Netlify.\nwindow.ETAPRES_API_BASE = ${JSON.stringify(apiBase)};\n`,
  "utf8"
);

console.log(`Front prêt dans ${out}`);
