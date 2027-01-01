import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { encode, request, singleWhiteOutput, hasDigitalMic } from "./wled.js";
const host = "http://wled.local";
const calls = [];
global.fetch = async (url, opts) => {
  assert.equal(url, host + (opts.method ? "/json/state" : "/json/si"));
  calls.push(opts);
  return Response.json({
    on: true,
    bri: 150,
    seg: [{ id: 0, col: [[17, 34, 51, 0]] }],
  });
};
assert.deepEqual(await request(host, {}), {
  audioSource: undefined,
  liveAudio: undefined,
  lc: undefined,
  count: undefined,
  segments: 1,
  fx: 0,
  settings: { col: [[17, 34, 51, 0]], sx: undefined, ix: undefined, c1: undefined, c2: undefined, c3: undefined, o1: undefined, o2: undefined, o3: undefined, pal: undefined },
  cct: 127,
  on: true,
  bri: 150,
  white: false,
  color: "#112233",
});
assert.equal(calls[0].body, undefined);
await request(host, encode({ on: true, color: "#112233", bri: 150 }));
assert.equal(calls[1].method, "POST");
assert.deepEqual(JSON.parse(calls[1].body), {
  on: true,
  bri: 150,
  tt: 0,
  v: true,
  seg: [{ id: 0, fx: 0, col: [[17, 34, 51, 0]] }],
});
assert.deepEqual(encode({ color: "#ffcf89", white: true }).seg[0].col, [
  [0, 0, 0, 255],
]);
assert.deepEqual(encode({ on: false }), { on: false });
const scope = "https://example.org/app/";
const self = { registration: { scope } },
  assets = new Map();
const cache = {
  addAll(files) {
    for (const f of files)
      assets.set(
        new URL(f, scope).href,
        readFileSync("dist/" + (f === "./" ? "index.html" : f)),
      );
  },
  match(req) {
    return assets.get(req.url ?? req);
  },
};
vm.runInNewContext(readFileSync("dist/sw.js", "utf8"), {
  self,
  URL,
  caches: { open: async () => cache },
});
let activated = false;
self.skipWaiting = () => { activated = true; };
let task;
self.oninstall({
  waitUntil(p) {
    task = p;
  },
});
await task;
assert.ok(activated);
self.onmessage({data:"version", ports:[{postMessage: version => assert.ok(readFileSync("dist/update.html","utf8").includes(version))}]});
const html = readFileSync("dist/index.html", "utf8");
const script = html.match(/src="(app\.[A-Z0-9]{8}\.js)"/)?.[1];
const stylesheet = html.match(/href="(app\.[A-Z0-9]{8}\.css)"/)?.[1];
assert.ok(script && stylesheet, "Expected hashed JS and CSS in index.html");
for (const file of [
  "./",
  script,
  stylesheet,
  "manifest.webmanifest",
  "192.png",
  "512.png",
]) {
  task = null;
  self.onfetch({
    request: new Request(scope + file),
    respondWith(p) {
      task = p;
    },
  });
  assert.ok((await task).length);
}
self.onfetch({
  request: new Request(host + "/json/si"),
  respondWith() {
    assert.fail();
  },
});
task = null;
self.onfetch({
  request: { method: "GET", mode: "navigate", url: scope + "?add_lamp=wled-42.local" },
  respondWith(p) { task = p; },
});
assert.equal((await task).toString(), html);
import { lampHostname } from "./devices.js";
assert.equal(lampHostname("WLED-42.local"), "wled-42.local");
assert.equal(lampHostname("lamp.class.example.org"), "lamp.class.example.org");
for (const value of [null, "", "a..local", "a.local/path", "user@a.local", "https://a.local", "-a.local"])
  assert.equal(lampHostname(value), null);
console.log("Mock WLED and offline cache checks passed");
import { loadDevices, saveDevice } from "./devices.js";
assert.deepEqual(loadDevices({}), []);
const old = loadDevices({ host });
assert.deepEqual(old, [{ name: "My lamp", host }]);
const list = saveDevice(old, null, "Desk", "192.168.1.3");
assert.equal(list[1].host, "http://192.168.1.3");
assert.throws(() => saveDevice(list, null, "Duplicate", "WLED.local/"));
assert.throws(() => saveDevice(list, null, "Invalid", "ftp://lamp"));
const edited = saveDevice(list, host, "Bedroom", "bed.local");
assert.equal(edited[0].name, "Bedroom");
assert.equal(edited[0].host, "http://bed.local");
assert.deepEqual(
  loadDevices({ devices: JSON.stringify(edited), host }),
  edited,
);
const manifest = JSON.parse(readFileSync("dist/manifest.webmanifest"));
assert.equal(manifest.name, "LAMP_NU31");
assert.equal(manifest.short_name, manifest.name);
console.log("Device migration, add, edit, validation and naming checks passed");
import { capabilityName } from "./wled.js";
for (const [lc, label] of [
  [1, "RGB"],
  [2, "White"],
  [3, "RGBW"],
  [6, "Tunable white"],
  [7, "RGBW + CCT"],
]) {
  for (const modern of [true, false]) {
    const seg = { id: 0, col: [[0, 0, 0, 255]], cct: 84 };
    if (modern) seg.lc = lc;
    global.fetch = async () =>
      Response.json({
        state: { on: true, bri: 100, seg: [seg] },
        info: { leds: { lc: 7, seglc: [modern ? 7 : lc] } },
      });
    const result = await request(host, {}, "#ffcf89");
    assert.equal(capabilityName(result.lc), label);
    assert.equal(result.cct, 84);
  }
}
assert.deepEqual(encode({ on: true, cct: 0 }), {
  on: true,
  seg: [{ id: 0, cct: 0 }],
});
assert.equal(encode({ cct: 4300 }).seg[0].cct, 4300);
console.log("Segment capabilities and white temperature checks passed");
import { rememberCapabilities } from "./devices.js";
const ip = "http://192.168.50.50";
const lamps = saveDevice(old, null, "Strip", ip);
assert.equal(lamps[1].lc, undefined);
const refreshed = rememberCapabilities(lamps, ip, 7);
const restored = loadDevices({ devices: JSON.stringify(refreshed) });
assert.equal(restored[1].lc, 7);
assert.equal(restored[0].lc, undefined);
assert.equal(rememberCapabilities(restored, ip, undefined), restored);
assert.equal(saveDevice(restored, ip, "New name", ip)[1].lc, 7);
assert.equal(saveDevice(restored, ip, "New lamp", "other.local")[1].lc, undefined);
global.fetch = async () => Response.json({seg: [{id: 0, col: [[0,0,0,255]]}]});
assert.equal((await request(ip, {}, "#ffffff", 6)).lc, 6);
console.log("Offline capabilities and address change checks passed");

import { discover } from "./discovery.js";
const requests = [];
global.fetch = async url => {
  requests.push(url);
  if (url.endsWith("/nodes")) return Response.json({ nodes: [
    {ip: "192.168.50.51"}, {ip: "192.168.50.51"}, {ip: "192.168.50.52"},
    {ip: "192.168.50.53"}, {ip: "10.1.2.3@example.org"}, {ip: "8.8.8.8"},
  ]});
  if (url.includes(".52/")) throw Error("offline");
  if (url.includes(".53/")) return Response.json({brand: "Other"});
  const peer = url.includes(".51/");
  return Response.json({brand: "WLED", ver: "16.0.1", name: "Desk",
    ip: peer ? "192.168.50.51" : "192.168.50.50", leds: {lc: peer ? 7 : 6}});
};
const scan = await discover([{host: ip}], new AbortController().signal);
assert.deepEqual(scan.results, [{host: "http://192.168.50.51", name: "Desk", lc: 7}]);
assert.equal(requests.filter(url => url.includes(".51/")).length, 1);
assert.ok(requests.every(url => /^http:\/\/(wled\.local|192\.168\.50\.5[0-3])\//.test(url)));
requests.length = 0;
assert.equal((await discover([], new AbortController().signal)).results.length, 2);
assert.ok(!requests.includes(ip + "/json/info"));
requests.length = 0;
global.fetch = async url => { requests.push(url); throw Error("offline"); };
assert.deepEqual(await discover([], new AbortController().signal), {reachable:false, results:[]});
assert.deepEqual(requests, ["http://wled.local/json/info"]);
console.log("WLED discovery, deduplication and offline checks passed");

import { watchUpdates } from "./updates.js";
const listeners = {};
const events = { addEventListener(name, cb) { listeners[name] = cb; } };
let checks = 0, reloads = 0;
const worker = {
  ...events,
  controller: null,
  async register() {
    if (++checks === 1) throw Error("offline");
    return { active: true, async update() { worker.controller = {}; listeners.controllerchange(); } };
  },
};
const page = { ...events, hidden: false };
const win = { ...events, setInterval(cb) { listeners.interval = cb; } };
await watchUpdates(worker, page, win, () => reloads++);
await listeners.online();
assert.equal(reloads, 0);
page.hidden = true;
await listeners.interval();
assert.equal(checks, 2);
page.hidden = false;
await listeners.visibilitychange();
assert.equal(reloads, 1);
console.log("Automatic update retry and activation checks passed");

const single = { count: 1, segments: 1, lc: 6 };
assert.ok(singleWhiteOutput(single));
assert.ok(singleWhiteOutput({ ...single, lc: 4 }));
for (const other of [{count: 2}, {count: undefined}, {segments: 2}, {lc: 7}, {lc: 2}])
  assert.ok(!singleWhiteOutput({ ...single, ...other }));
import { availableEffects, otherEffects, effectUpdate } from "./effects.js";
const rgbwLamp = { lc: 3, count: 30, segments: 1, color: "#112233", white: false };
const whiteChoices = availableEffects(single);
const rgbwChoices = availableEffects(rgbwLamp);
assert.deepEqual(whiteChoices.filter(e => e.audio).map(e => e.fx), [130, 133, 137, 138, 140, 143, 145, 159, 185]);
assert.deepEqual(availableEffects({ ...rgbwLamp, count: undefined }), whiteChoices.filter(e => e.fx !== 0));
assert.deepEqual(availableEffects({ ...rgbwLamp, lc: 2 }), []);
assert.equal(rgbwChoices.length, 28);
assert.equal(whiteChoices[0].fx, 0);
assert.ok(!rgbwChoices.some(e => e.fx === 0));
assert.deepEqual(encode({ color: "#112233", on: true, liveAudio: false }), {
  on: true, AudioReactive: { enabled: false }, tt: 0,
  seg: [{ id: 0, fx: 0, col: [[17, 34, 51, 0]] }],
});
assert.equal(whiteChoices.length, 10);
const firmware = ["Solid", "Blink", "RSVD", "Wipe", "-", "Matrix", "New audio", " ", null, "Dual"];
const metadata = ["", "!,Duty;!,!;!;01", "", "!,!;!,!;!", "", ";;;2f",
  "Rate,,,,Bin,Filter;!;!;1v;sx=16,c3=99,o1=1,fx=80", "", "", ";;;12"];
firmware[88] = "Candle";
metadata[88] = "!,!;!,!;!;01;sx=96,ix=224,pal=0";
firmware[130] = "Juggles";
metadata[130] = "!,!;!,!;!;01v";
const extra = otherEffects(firmware, metadata, true);
assert.deepEqual(extra.map(e => e.fx), [1, 3, 6, 9, 88]);
assert.deepEqual(otherEffects(firmware, metadata, false).map(e => e.fx), [1, 88]);
assert.deepEqual(otherEffects([], metadata, true), []);
assert.deepEqual(extra.at(-1).defaults, { pal: 0, sx: 96, ix: 224 });
assert.deepEqual(extra[2].defaults, { pal: 0, si: 0, sx: 16, c3: 16, o1: true });
assert.equal(encode(effectUpdate(extra[2], rgbwLamp)).seg[0].fx, 6);
assert.deepEqual(rgbwChoices.filter(e => e.audio).map(e => e.fx), [
  128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 140, 141, 143,
  144, 145, 148, 155, 156, 157, 158, 159, 163, 185, 212, 214, 215, 216,
]);
for (const effect of rgbwChoices) {
  const patch = encode(effectUpdate(effect, rgbwLamp));
  assert.deepEqual(patch.seg[0], {
    id: 0, fx: effect.fx, ...effect.defaults, col: [[17,34,51,0], [0,0,0,0]],
  });
  if (effect.audio) {
    assert.equal(effect.defaults.si, effect.fx === 131 ? 1 : 0);
    assert.equal(effect.defaults.pal, effect.fx === 216 ? 54 : 0);
  }
  for (const { key, max } of effect.controls) {
    const value = effect.defaults[key];
    if (max === null) assert.equal(typeof value, "boolean");
    else assert.ok(Number.isInteger(value) && value >= 0 && value <= max);
  }
}
for (const effect of whiteChoices) {
  const patch = encode({ ...effectUpdate(effect, single), cct: 63 });
  assert.deepEqual(patch, { on: true, tt: 0, seg: [
    { id: 0, fx: effect.fx, cct: 63, ...effect.defaults, col: [[0,0,0,255],[0,0,0,0]] }
  ]});
  global.fetch = async () => Response.json({on: true, bri: 120, seg: patch.seg});
  const result = await request(host, patch, "#ffffff", 6, 1);
  assert.ok(singleWhiteOutput(result));
  assert.equal(result.fx, effect.fx);
}
global.fetch = async () => Response.json({
  info: { leds: { count: 100 } },
  state: { seg: [{ id: 0, start: 8, stop: 9, lc: 1, col: [[1, 2, 3]] }] },
});
assert.deepEqual(availableEffects(await request(host, {})), whiteChoices.slice(1));
const settings = { col: [[1,2,3,0], [4,5,6,0]], sx: 0, o1: false };
assert.deepEqual(encode({ settings }), { seg: [{ id: 0, ...settings }], tt: 0 });
console.log("RGBW and CCT effect catalogs and defaults passed");

const mic = { enabled: false, digitalmic: { type: 1 }, sync: { mode: 0 } };
assert.ok(hasDigitalMic({ um: { AudioReactive: mic } }));
assert.ok(!hasDigitalMic({ um: { AudioReactive: { ...mic, sync: { mode: 2 } } } }));
assert.ok(!hasDigitalMic({}));

for (const source of ["I2S digital", "UDP sound sync"]) {
  global.fetch = async () => Response.json({
    info: { u: { "Audio Source": [source, " - quiet"] } },
    state: { AudioReactive: { on: true }, seg: [{ id: 0, col: [[1, 2, 3]] }] },
  });
  assert.equal((await request(host, {})).audioSource, source);
}

for (const enabled of [false, true]) {
  global.fetch = async (url, opts) => {
    assert.deepEqual(JSON.parse(opts.body), { AudioReactive: { enabled }, v: true });
    return Response.json({ state: {
      AudioReactive: { on: enabled }, seg: [{ id: 0, fx: 130, col: [[1,2,3]] }],
    } });
  };
  const result = await request(host, encode({ liveAudio: enabled }));
  assert.equal(result.liveAudio, enabled);
  assert.equal(result.fx, 130);
}
console.log("Live audio switch passed");
