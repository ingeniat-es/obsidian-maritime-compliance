import esbuild from "esbuild";

const mode = process.argv[2] ?? "production";
const production = mode === "production";

await esbuild.build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  external: ["obsidian"],
  format: "cjs",
  platform: "browser",
  target: "es2022",
  outfile: "main.js",
  sourcemap: false,
  minify: production,
  logLevel: "info",
});
