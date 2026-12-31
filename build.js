import { iconData } from "./components/ui/icon-data.js";
import { build } from "esbuild";
import { basename } from "node:path";
import { unlinkSync, cpSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
const release = JSON.parse(readFileSync("package.json", "utf8")).version;
cpSync("public", "dist", { recursive: true });
const { metafile } = await build({
  entryPoints: ["app.jsx"],
  define: { __ICONS__: JSON.stringify(iconData), __APP_VERSION__: JSON.stringify(release) },
  bundle: true,
  minify: true,
  outdir: "dist",
  entryNames: "[name].[hash]",
  metafile: true,
});
const bundles = Object.keys(metafile.outputs).map(path => basename(path));
let html = readFileSync("public/index.html", "utf8");
for (const bundle of bundles) {
  html = html.replace(`app.${bundle.split(".").pop()}`, bundle);
}
writeFileSync("dist/index.html", html);
for (const file of readdirSync("dist")) {
  if (/^app(?:\.[A-Z0-9]{8})?\.(js|css)$/.test(file) && !bundles.includes(file))
    unlinkSync("dist/" + file);
}
const version = "lamp-" + release + "-" + Date.now();
writeFileSync(
  "dist/sw.js",
  `
const version='${version}'
const files=${JSON.stringify(["./", ...readdirSync("public"), ...bundles])}
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onmessage=e=>{if(e.data==="version")e.ports[0].postMessage(version)}
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('lamp-')||k.startsWith('luma-'))&&k!==version).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{
 if(e.request.method!=='GET') return
 const url=new URL(e.request.url)
 if(e.request.mode==='navigate' && url.searchParams.has('add_lamp')) url.search=''
 if(files.some(f=>new URL(f,self.registration.scope).href===url.href))
 e.respondWith(caches.open(version).then(c=>c.match(url.href)).then(r=>r||fetch(e.request)))
}
`,
);
// This page stays outside the offline cache so an older worker cannot serve it.
writeFileSync("dist/update.html", `<!doctype html>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LAMP_NU31 update</title>
<style>body{background:#111015;color:white;font:18px system-ui;padding:10vh 6vw}a{color:#d1bcff}</style>
<h1>LAMP_NU31</h1>
<p id="status">Updating…</p>
<a hidden href="./">Open LAMP_NU31</a>
<script>
const statusText = document.querySelector("#status");
const sw = navigator.serviceWorker;
let finished = false;
function failed() {
  if (!finished) statusText.textContent = "Update unconfirmed. Check your connection and reload this page.";
}
function verify() {
  const worker = sw.controller;
  if (!worker || finished) return;
  const channel = new MessageChannel();
  channel.port1.onmessage = event => {
    if (event.data !== "${version}" || worker !== sw.controller) return;
    finished = true;
    statusText.textContent = "Update complete. LAMP_NU31 v${release} is ready. Close any older lamp windows before reopening.";
    document.querySelector("a").hidden = false;
  };
  worker.postMessage("version", [channel.port2]);
}
setTimeout(failed, 20000);
sw.addEventListener("controllerchange", verify);
sw.register("./sw.js", {updateViaCache:"none"})
  .then(reg => reg.update())
  .then(verify, failed);
</script>`);
