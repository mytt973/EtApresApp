import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Le questionnaire est compilé en un bundle autonome (IIFE) déposé à la racine,
// à côté de index.html / style.css. Aucun serveur Node n'est nécessaire en production.
export default defineConfig({
  plugins: [react()],
  define: {
    // Bundle navigateur : on force la version production de React.
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  build: {
    outDir: ".",
    emptyOutDir: false,
    cssCodeSplit: false,
    lib: {
      entry: "src/main.jsx",
      name: "EtApresQuestionnaire",
      formats: ["iife"],
      fileName: () => "questionnaire.js",
      cssFileName: "questionnaire",
    },
  },
});
