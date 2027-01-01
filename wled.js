export function hasDigitalMic(config) {
  const audio = config?.um?.AudioReactive;
  return audio?.digitalmic?.type > 0 && audio.sync?.mode === 0;
}

export function encode(update) {
  const { color, white, cct, fx, settings, liveAudio, ...patch } = update;
  if (liveAudio !== undefined) patch.AudioReactive = { enabled: liveAudio };
  if (color)
    patch.seg = [
      {
        id: 0,
        fx: 0,
        col: [
          white
            ? [0, 0, 0, 255]
            : [
                ...color
                  .slice(1)
                  .match(/../g)
                  .map((x) => parseInt(x, 16)),
                0,
              ],
        ],
      },
    ];
  if (fx !== undefined) {
    const primary = patch.seg?.[0].col[0] ?? [0, 0, 0, 255];
    patch.seg = [{ id: 0, fx, pal: 0, col: [primary, [0, 0, 0, 0]] }];
  }
  if (settings) patch.seg = [{ id: 0, ...patch.seg?.[0], ...settings }];
  if (patch.seg) patch.tt = 0;
  if (cct !== undefined) {
    if (!patch.seg) patch.seg = [{ id: 0 }];
    patch.seg[0].cct = cct;
  }
  return patch;
}
export async function request(host, patch, warm, previous, previousCount) {
  const writing = Object.keys(patch).length > 0;
  const r = await fetch(host + (writing ? "/json/state" : "/json/si"), {
    cache: "no-store",
    signal: AbortSignal.timeout(4000),
    ...(writing
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...patch, v: true }),
        }
      : {}),
  });
  if (!r.ok) throw Error();
  const data = await r.json();
  const s = data.state ?? data;
  const seg = s.seg.find((x) => x.id === 0);
  const { col, sx, ix, c1, c2, c3, o1, o2, o3, pal } = seg;
  const rgb = col[0];
  const leds = data.info?.leds;
  const length = seg.len ?? (seg.stop - seg.start);
  const lc =
    seg.lc ??
    leds?.seglc?.[0] ??
    (s.seg.length === 1 ? leds?.lc : undefined) ??
    previous;
  return {
    lc,
    count: length || (s.seg.length === 1 ? leds?.count ?? previousCount : undefined),
    segments: s.seg.length,
    fx: seg.fx ?? 0,
    audioSource: data.info?.u?.["Audio Source"]?.[0],
    liveAudio: s.AudioReactive?.on ?? s.AudioReactive?.enabled,
    settings: { col, sx, ix, c1, c2, c3, o1, o2, o3, pal },
    cct: seg.cct ?? 127,
    on: s.on,
    bri: s.bri,
    white: !!rgb[3],
    color: rgb[3]
      ? warm
      : "#" +
        rgb
          .slice(0, 3)
          .map((x) => x.toString(16).padStart(2, "0"))
          .join(""),
  };
}

export function capabilityName(lc) {
  if (!Number.isInteger(lc)) return "Capabilities unknown";
  return [
    "Brightness only",
    "RGB",
    "White",
    "RGBW",
    "Tunable white",
    "RGB + CCT",
    "Tunable white",
    "RGBW + CCT",
  ][lc & 7];
}

export function singleWhiteOutput({ count, segments, lc }) {
  return count === 1 && segments === 1 && !(lc & 1) && !!(lc & 4);
}
