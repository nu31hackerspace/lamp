import { singleWhiteOutput } from "./wled.js";

const keys = ["sx", "ix", "c1", "c2", "c3", "o1", "o2", "o3"];
const labels = ["Speed", "Intensity", "Custom 1", "Custom 2", "Custom 3", "Option 1", "Option 2", "Option 3"];
const slots = ["Primary", "Background", "Third color"];

// Fixed WLED FX.cpp metadata. Empty fields preserve the segment parameter indices.
// Flags: 0 single output, 1 strip, v volume, f frequency. Omitted dimensions mean strip.
const catalog = {
  0: "Solid color@;;;01",
  128: "Pixels@Fade rate,# of pixels;!,!;!;1v;m12=0,si=0",
  129: "Pixelwave@!,Sensitivity;!,!;!;1v;ix=64,m12=2,si=0",
  130: "Juggles@!,# of balls;!,!;!;01v;m12=0,si=0",
  131: "Matripix@!,Brightness;!,!;!;1v;ix=64,m12=2,si=1",
  132: "Gravimeter@Rate of fall,Sensitivity;!,!;!;1v;ix=128,m12=2,si=0",
  133: "Plasmoid@Phase,# of pixels;!,!;!;01v;sx=128,ix=128,m12=0,si=0",
  134: "Puddles@Fade rate,Puddle size;!,!;!;1v;m12=0,si=0",
  135: "Midnoise@Fade rate,Max. length;!,!;!;1v;ix=128,m12=1,si=0",
  136: "Noisemeter@Fade rate,Width;!,!;!;1v;ix=128,m12=2,si=0",
  137: "Freqwave@Speed,Sound effect,Low bin,High bin,Pre-amp;;;01f;m12=2,si=0,c1=0,c2=255,c3=16",
  138: "Freqmatrix@Speed,Sound effect,Low bin,High bin,Sensitivity;;;01f;m12=3,si=0,c1=0,c2=255,c3=16",
  140: "Waterfall@!,Adjust color,Select bin,Volume (min);!,!;!;01f;c2=0,m12=2,si=0",
  141: "Freqpixels@Fade rate,Starting color and # of pixels;!,!,;!;1f;m12=0,si=0",
  143: "Noisefire@!,!;;;01v;m12=2,si=0",
  144: "Puddlepeak@Fade rate,Puddle size,Select bin,Volume (min);!,!;!;1v;c2=0,m12=0,si=0",
  145: "Noisemove@Move speed,Fade rate;!,!;!;01f;m12=0,si=0",
  148: "Ripple Peak@Fade rate,Max # of ripples,Select bin,Volume (min);!,!;!;1v;c2=0,m12=0,si=0",
  155: "Freqmap@Fade rate,Starting color;!,!;!;1f;m12=0,si=0",
  156: "Gravcenter@Rate of fall,Sensitivity;!,!;!;1v;ix=128,m12=2,si=0",
  157: "Gravcentric@Rate of fall,Sensitivity;!,!;!;1v;ix=128,m12=3,si=0",
  158: "Gravfreq@Rate of fall,Sensitivity;!,!;!;1f;ix=128,m12=0,si=0",
  159: "DJ Light@Speed;;;01f;m12=2,si=0",
  163: "Blurz@Fade rate,Blur;!,Color mix;!;1f;m12=0,si=0",
  185: "Rocktaves@;!,!;!;01f;m12=1,si=0",
  212: "PS GEQ 1D@Speed,!,Size,Blur,,,,;,!;!;1f;pal=0,sx=50,ix=200,c1=0,c2=0,c3=0,o1=1,o2=1",
  214: "PS Sonic Stream@!,!,Color,Blur,Bin,Mod,Filter,Push;,!;!;1f;c3=0,o2=1",
  215: "PS Sonic Boom@!,!,Color,Position,Bin,Mod,Filter,Blur;,!;!;1f;c2=63,c3=0,o2=1",
  216: "PS Springy@Stiffness,Damping,Density,Hue,Mode,Smear,XL,AR;,!;!;1f;pal=54,c2=0,c3=23,o3=1",
};

function fields(text, names) {
  return text.split(",").slice(0, names.length).flatMap((label, index) =>
    label ? [{ index, label: label === "!" ? names[index] : label }] : []);
}

function parseEffect(fx, name, metadata) {
  const [params, colors = "", palette, flags = "", values = ""] = metadata.split(";");
  const audio = /[vf]/.test(flags);
  const defaults = audio ? { pal: 0, si: 0 } : { pal: 0 };
  for (const item of values.split(",")) {
    const [key, value] = item.split("=");
    if (!keys.includes(key) && key !== "pal" && key !== "si") continue;
    const max = key.startsWith("o") ? 1 : key === "c3" ? 31 : key === "si" ? 3 : 255;
    if (/^\d+$/.test(value) && Number(value) <= max)
      defaults[key] = key.startsWith("o") ? value === "1" : Number(value);
  }
  const controls = fields(params, labels).map(({ index, label }) => {
    const key = keys[index];
    const max = index >= 5 ? null : key === "c3" ? 31 : 255;
    defaults[key] ??= max === null ? false : max === 31 ? 16 : 128;
    return { key, label, max };
  });
  return {
    fx, name, audio, single: flags.includes("0"),
    controls, colors: fields(colors, slots), palette: palette === "!", defaults,
  };
}

const effects = Object.entries(catalog).map(([id, entry]) => {
  const [name, metadata] = entry.split("@");
  return parseEffect(Number(id), name, metadata);
});

export function otherEffects(names, metadata, strip) {
  if (!names || !metadata) return [];
  return names.flatMap((value, fx) => {
    if (fx in catalog || typeof value !== "string") return [];
    const name = value.trim();
    if (!name || /^(RSVD|-|2D\b.*)$/i.test(name) || name.includes("▦")) return [];
    const data = metadata[fx] ?? "";
    if (typeof data !== "string") return [];
    const flags = data.split(";")[3] || "1";
    if (!flags.includes(strip ? "1" : "0")) return [];
    return [parseEffect(fx, name, data)];
  });
}

export function availableEffects(lamp) {
  if (!(lamp.lc & 1) && !singleWhiteOutput(lamp)) return [];
  return effects.filter(effect => (effect.fx !== 0 || !(lamp.lc & 1)) &&
    (lamp.count > 1 || effect.single));
}

export function effectUpdate(effect, lamp) {
  const update = { on: true, fx: effect.fx, settings: effect.defaults };
  if ((lamp.lc & 1) && !lamp.white && lamp.color !== "#000000")
    return { ...update, color: lamp.color, white: false };
  if ((lamp.lc & 3) === 1) return { ...update, color: "#ffffff", white: false };
  return update;
}
