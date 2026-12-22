import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [{
    name: "common-reach-offline",
    apply: "build",
    // Include public textures, fonts, lazy chunks and the simulation worker.
    // The build ID changes even if only an unversioned asset was updated.
    writeBundle({ dir }) {
      if (!dir) return;
      const worker = readFileSync("src/session/service-worker.js", "utf8");
      const files = readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter(item => item.isFile())
        .map(item => relative(dir, join(item.parentPath, item.name)).replaceAll("\\", "/"))
        .filter(path => path !== "sw.js")
        .sort();
      const manifest = files.map(path => {
        const digest = createHash("sha256").update(readFileSync(join(dir, path))).digest("base64");
        return [path, "sha256-" + digest];
      });
      const pack = "const files = " + JSON.stringify(manifest) + ";\n";
      const id = createHash("sha256").update(pack + worker).digest("hex").slice(0, 20);
      writeFileSync(join(dir, "sw.js"), `const build = "${id}";\n` + pack + worker);
    },
  }],
  build: {
    rollupOptions: {
      input: ["index.html", "survey.html"],
    },
  },
});
