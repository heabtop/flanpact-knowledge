import { cp, readFile, mkdir, writeFile, rename } from "node:fs/promises";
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
  const config = { client:process.env.YANDEX_CLIENT_ID||"693203a4fbee4f96a3b7950da1769862", crm:process.env.CRM_URL||"", plan:process.env.PLAN_URL||"" };
  const assets=resolve(project,"assets");
  const runtime = [
   await readFile(resolve(project,"node_modules/marked/lib/marked.umd.js"),"utf8"),
   ";(async()=>{const config="+JSON.stringify(config).replaceAll("<","\\u003c")+";",
   await source("products-config.js"),await source("product-switch.js"),scripts[0],await source("data.js"),"const library=await boot(); if(!library)return;",
   ...scripts.slice(1), "})();"
  ].join("\n");
  const extra=await readFile(resolve(assets,"tokens.css"),"utf8")+await source("data.css")+await source("product-switch.css");
  const html = template
    .replace("/* FLANPACT_STYLE */", () => style+extra)
    .replace("/* FLANPACT_DATA */", () => json)
    .replace("/* FLANPACT_APP */", () => runtime.replace(/<\/script/gi,"<\\/script"));
  const directory = resolve(project, "dist");
  await mkdir(directory, { recursive: true });
  await cp(assets,resolve(directory,"assets"),{recursive:true});
  await cp(resolve(project,"node_modules/marked/LICENSE.md"),resolve(directory,"marked-LICENSE.md"));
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
