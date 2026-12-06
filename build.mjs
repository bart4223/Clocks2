import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const result = await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  write: false,
  format: "iife",
  target: "es2022",
  minify: false,
  loader: { ".txt": "text" },
});
const js = result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const page = readFileSync("src/page.html", "utf8");
if (!page.includes("<!--APP-->")) throw new Error("Marker <!--APP--> fehlt in page.html");
mkdirSync("dist", { recursive: true });
writeFileSync("dist/Clocks.html", page.replace("<!--APP-->", () => `<script>\n${js}</script>`));
console.log("dist/Clocks.html gebaut");
