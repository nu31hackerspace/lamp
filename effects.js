import { singleWhiteOutput } from "./wled.js";

export function supportsEffects(lamp) {
  return singleWhiteOutput(lamp) || !!(lamp.lc & 1);
}

// The same entries drive compatibility, artwork, selection and WLED commands.
export const effects = [
  { name: "Solid color", fx: 0, art: "solid" },
  { name: "Candle", fx: 88, art: "candle" },
  { name: "Fade", fx: 12, art: "fade" },
  { name: "Fire flicker", fx: 45, art: "fire" },
  { name: "Heartbeat", fx: 100, art: "heartbeat" },
  { name: "Juggles", fx: 130, art: "juggles" },
];

export function availableEffects(lamp, names, metadata) {
  if (!supportsEffects(lamp)) return [];
  const strip = lamp.count > 1;
  const choices = effects.filter(({ fx, name }) => {
    if (!fx) return true;
    if (!compatible(fx)) return false;
    if (!names?.length) return true;
    const label = names[fx];
    return typeof label === "string" &&
      label.replace(/^[^a-z]+/i, "").trim().toLowerCase() === name.toLowerCase();
  });

  function compatible(fx) {
    if (fx === 130 && !strip) return false;
    const data = metadata?.[fx];
    if (typeof data !== "string") return true;
    // WLED defaults omitted dimension flags to strip effects.
    const flags = data.split(";")[3] || "1";
    return !flags.includes("2") && flags.includes(strip ? "1" : "0");
  }

  if (names && (lamp.lc & 1)) {
    names.forEach((value, fx) => {
      const name = typeof value === "string" ? value.trim() : "";
      if (!name || /^(RSVD|-)$|^2D\b|\bmatrix\b|▦/i.test(name)) return;
      if (effects.some(effect => effect.fx === fx) || typeof metadata?.[fx] !== "string") return;
      if (!compatible(fx)) return;
      choices.push({ fx, name });
    });
  }
  return choices;
}

export function effectUpdate(effect, lamp) {
  const useColor = (lamp.lc & 1) && !lamp.white && lamp.color !== "#000000";
  if (!useColor && (lamp.lc & 3) === 1) return { on: true, fx: effect.fx, color: "#ffffff", white: false };
  return { on: true, fx: effect.fx, ...(useColor ? { color: lamp.color, white: false } : {}) };
}

export function effectControls(metadata) {
  const [params, slots = "", palette = ""] =
    (typeof metadata === "string" ? metadata : "").split(";");
  const keys = ["sx", "ix", "c1", "c2", "c3", "o1", "o2", "o3"];
  const labels = ["Speed", "Intensity", "Custom 1", "Custom 2", "Custom 3", "Option 1", "Option 2", "Option 3"];
  function fields(text, defaults) {
    return text.split(",").slice(0, defaults.length).flatMap((part, index) => {
      const label = part.split("=")[0].trim();
      return label ? [{ index, label: label === "!" ? defaults[index] : label }] : [];
    });
  }
  return {
    controls: fields(params, labels).map(({ index, label }) => ({
      key: keys[index], label, max: index >= 5 ? null : index === 4 ? 31 : 255,
    })),
    colors: fields(slots, ["Primary", "Background", "Third color"]),
    palette: palette.startsWith("!"),
  };
}
