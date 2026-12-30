function localHost(ip) {
  if (typeof ip !== "string" || !/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(ip))
    return;
  const parts = ip.split(".");
  if (parts.length === 4 && parts.every(p => /^(0|[1-9]\d{0,2})$/.test(p) && +p <= 255))
    return "http://" + ip;
}

export async function discover(devices, signal) {
  const saved = new Set(devices.map(d => d.host));
  const seeds = new Set([...saved, "http://wled.local"]);
  const peers = new Set();
  const found = new Map();
  let reachable = false;

  async function read(host, path) {
    const response = await fetch(host + "/json/" + path, {
      cache: "no-store", redirect: "error",
      signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]),
    });
    if (!response.ok) throw Error();
    return response.json();
  }

  async function check(host, seed) {
    try {
      const info = await read(host, "info");
      if (!info.leds || !info.ver || !(info.brand === "WLED" || info.repo === "wled/WLED")) return;
      reachable = true;
      const address = localHost(info.ip);
      if (saved.has(host) && address) saved.add(address);
      const target = host === "http://wled.local" && address ? address : host;
      found.set(target, {
        host: target,
        name: typeof info.name === "string" ? info.name.slice(0, 40) : "WLED",
        lc: info.leds.seglc?.[0] ?? info.leds.lc,
      });
      if (!seed) return;
      const { nodes } = await read(host, "nodes");
      for (const node of nodes) {
        const peer = localHost(node?.ip);
        if (peer && !seeds.has(peer) && peers.size < 32) peers.add(peer);
      }
    } catch {
      // A missing node list or offline lamp should not hide other results.
    }
  }

  await Promise.all([...seeds].map(host => check(host, true)));
  const queue = [...peers].filter(host => !saved.has(host) && !found.has(host));
  await Promise.all(Array.from({length: 6}, async () => {
    while (queue.length && !signal.aborted) await check(queue.shift(), false);
  }));
  return { reachable, results: [...found.values()].filter(d => !saved.has(d.host)) };
}
