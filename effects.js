import { singleWhiteOutput } from "./wled.js";

export function supportsEffects(lamp) {
  return singleWhiteOutput(lamp) || (lamp.lc & 3) === 3;
}

const supportsColor = lamp => Boolean(lamp.lc & 1);

// The same entries drive compatibility, artwork, selection and WLED commands.
export const effects = [
  { name: "Solid color", fx: 0, art: "solid", supports: supportsEffects },
  { name: "Candle", fx: 88, art: "candle", supports: supportsEffects },
  { name: "Fade", fx: 12, art: "fade", supports: supportsEffects },
  { name: "Fire flicker", fx: 45, art: "fire", supports: supportsEffects },
  { name: "Heartbeat", fx: 100, art: "heartbeat", supports: supportsEffects },
  { name: "Juggles", fx: 130, art: "juggles", supports: supportsEffects },
  { name: "Sunset", color: "#ff7747", brightness: 70, art: "sunset", sky: ["#743777", "#ffa35c", "#542443"], supports: supportsColor },
  { name: "Ocean", color: "#37baff", brightness: 80, art: "ocean", sky: ["#10408e", "#68ebed", "#07436b"], supports: supportsColor },
  { name: "Forest", color: "#55dd92", brightness: 55, art: "forest", sky: ["#105553", "#98dd9e", "#113e38"], supports: supportsColor },
  { name: "Moonlight", color: "#a578ff", brightness: 30, art: "moon", sky: ["#37206f", "#c38bfd", "#312057"], supports: supportsColor },
];

export function availableEffects(lamp, names) {
  return effects.filter(effect => {
    if (!effect.supports(lamp)) return false;
    if (!effect.fx || !names) return true;
    const name = names[effect.fx];
    return typeof name === "string" &&
      name.replace(/^[^a-z]+/i, "").trim().toLowerCase() === effect.name.toLowerCase();
  });
}

export function selectedEffect(lamp, choices) {
  if (lamp.fx === 0 && !lamp.white) {
    const scene = choices.find(e => e.color && e.color === lamp.color &&
      Math.round(e.brightness * 2.55) === lamp.bri);
    if (scene) return scene;
  }
  return choices.find(e => e.fx === lamp.fx);
}

export function effectUpdate(effect, lamp) {
  if (effect.color) {
    return { on: true, color: effect.color, white: false, bri: Math.round(effect.brightness * 2.55) };
  }
  const useColor = (lamp.lc & 1) && !lamp.white && lamp.color !== "#000000";
  return { on: true, fx: effect.fx, ...(useColor ? { color: lamp.color, white: false } : {}) };
}
