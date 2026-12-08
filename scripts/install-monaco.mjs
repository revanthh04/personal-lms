// Stage the AMD build from a locally installed monaco-editor package.
import { access, cp, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
const source = path.resolve(process.argv[2] || "node_modules/monaco-editor");
const metadata = JSON.parse(await readFile(path.join(source,"package.json"),"utf8"));
if (metadata.name!=="monaco-editor") throw Error("Choose the monaco-editor package directory.");
const distribution = path.join(source,"min/vs");
await access(path.join(distribution,"loader.js"));
await access(path.join(distribution,"editor/editor.main.js"));
const destination = path.resolve("public/vendor/monaco");
await mkdir(destination, {recursive:true});
await cp(distribution,path.join(destination,"vs"),{recursive:true});
await cp(path.join(source,"LICENSE"),path.join(destination,"LICENSE"));
console.log("Monaco editor assets staged from version "+metadata.version);
