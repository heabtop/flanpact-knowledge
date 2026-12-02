import { readFile, mkdir, writeFile, rename } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { compileSnapshot } from "./render.mjs";

const project = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const inputIndex = args.indexOf("--input");
const input = resolve(
  inputIndex < 0 ? "work/content.json" : args[inputIndex + 1],
);
try {
  const data = compileSnapshot(JSON.parse(await readFile(input, "utf8")));
  const source = (name) => readFile(resolve(project, "src", name), "utf8");
  const [template, style, ...scripts] = await Promise.all([
    source("index.template.html"),
    source("style.css"),
    source("icons.js"),
    source("app.js"),
    source("folder-art.js"),
    source("views.js"),
    source("controls.js"),
    source("behavior.js"),
    source("keyboard.js"),
  ]);
  const json = JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  const html = template
    .replace("/* FLANPACT_STYLE */", () => style)
    .replace("/* FLANPACT_DATA */", () => json)
    .replace("/* FLANPACT_APP */", () => scripts.join("\n"));
  const directory = resolve(project, "dist");
  await mkdir(directory, { recursive: true });
  await writeFile(resolve(directory, "index.html.tmp"), html);
  await rename(
    resolve(directory, "index.html.tmp"),
    resolve(directory, "index.html"),
  );
  await writeFile(resolve(directory, ".nojekyll"), "");
  console.log(
    `Собрано статей: ${data.docs.length}, папок: ${data.folders.length - 1}. dist/index.html готов.`,
  );
} catch (error) {
  console.error("Сборка остановлена. " + error.message);
  process.exitCode = 1;
}
